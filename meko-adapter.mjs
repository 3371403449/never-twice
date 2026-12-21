import { Datapack } from './engine.mjs';

export const MEKO_TOOL_MAP = Object.freeze({
  contextSearch: { tool: 'context_search', fields: ['query', 'conversation_id', 'agent_id', 'datapack_id', 'limit', 'force_source'] },
  writeMemory: { tool: 'memory_add', fields: ['text', 'conversation_id', 'agent_id', 'run_id', 'metadata', 'messages', 'datapack_id'] },
  promote: { tool: 'memory_promote', fields: ['conversation_id', 'memory_ids', 'agent_id', 'datapack_id'] },
  recordTrace: { tool: 'conversation_add_message', fields: ['conversation_id', 'input', 'output', 'agent_id', 'reasoning', 'plan', 'metadata', 'seed', 'datapack_id'] },
  datapackList: { tool: 'datapack_list', fields: ['datapack_id'] },
  artifactPut: { tool: 'artifact_put', fields: ['filename', 'content_base64', 'content_type', 'conversation_id', 'datapack_id', 'agent_id'] },
  knowledgeSearch: { tool: 'knowledgebase_search', fields: ['query', 'conversation_id', 'datapack_id', 'agent_id', 'limit'] },
  memorySearch: { tool: 'memory_search', fields: ['query', 'conversation_id', 'agent_id', 'limit', 'datapack_id', 'run_id'] },
  selflearningStatus: { tool: 'selflearning_status', fields: ['datapack_id'] },
});

export function normalizeContextResult(result) {
  // Exact response JSON shapes are TBD-verify-on-first-live-call; accept common MCP wrappers defensively.
  let value = result;
  if (Array.isArray(value?.content)) {
    const text = value.content.find(part => part.type === 'text')?.text;
    if (text) { try { value = JSON.parse(text); } catch { return { memory: [], knowledge_base: [], conversation: [], match_quality: null, agent_hint: null, raw: result }; } }
  }
  const buckets = { memory: asArray(value?.memory), knowledge_base: asArray(value?.knowledge_base), conversation: asArray(value?.conversation) };
  const hits = Object.entries(buckets).flatMap(([source, items]) => items.map(item => ({
    ...item,
    text: item?.text ?? item?.content ?? item?.snippet ?? item?.title ?? '',
    score: finite(item?.score ?? item?.similarity_score ?? item?.raw_similarity_score ?? item?.relevance_score),
    source,
  })));
  // Bucket item fields and score names are TBD-verify-on-first-live-call.
  hits.buckets = buckets;
  hits.match_quality = value?.match_quality ?? null;
  hits.agent_hint = value?.agent_hint ?? null;
  hits.raw = result;
  return hits;
}

const asArray = value => Array.isArray(value) ? value : [];
const finite = value => Number.isFinite(Number(value)) ? Number(value) : 0;

export class MekoAdapter {
  constructor({ url=process.env.MEKO_MCP_URL, key=process.env.MEKO_API_KEY, datapackId=process.env.MEKO_DATAPACK_ID, agentId=process.env.MEKO_AGENT_ID, conversationId, fetchImpl=globalThis.fetch, local=new Datapack() }={}) {
    this.key=key; this.url=url || (key ? 'https://mcp.mekodata.ai/mcp' : undefined); this.datapackId=datapackId; this.agentId=agentId; this.conversationId=conversationId; this.fetch=fetchImpl; this.local=local; this.remote=Boolean(key); this.id=0;
  }
  async rpc(method, params={}) {
    if (!this.remote) throw new Error('Remote Meko is not configured');
    const response=await this.fetch(this.url,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${this.key}`},body:JSON.stringify({jsonrpc:'2.0',id:++this.id,method,params})});
    if (!response.ok) throw new Error(`Meko MCP HTTP ${response.status}`);
    const payload=await response.json(); if(payload.error) throw new Error(payload.error.message||'Meko MCP error'); return payload.result;
  }
  args(input={}) { return Object.fromEntries(Object.entries({ ...input, ...(this.datapackId ? {datapack_id:this.datapackId}:{}), ...(this.agentId ? {agent_id:this.agentId}:{}), ...(this.conversationId ? {conversation_id:this.conversationId}:{}) }).filter(([key])=>key!=='scope')); }
  async call(name,input={}) { const allowed = MEKO_TOOL_MAP[name].fields; const filtered = Object.fromEntries(Object.entries(input).filter(([key]) => allowed.includes(key))); return this.rpc('tools/call',{name:MEKO_TOOL_MAP[name].tool,arguments:this.args(filtered)}); }
  async contextSearch(query, options={}) { if(!this.remote)return this.local.search(query); return normalizeContextResult(await this.call('contextSearch',{query,...options})); }
  async writeMemory(input) { if(!this.remote)return this.local.addMemory(input); const {title,text,issue,agent,...rest}=input; return this.call('writeMemory',{...rest,text:[title,text].filter(Boolean).join('\n\n'),metadata:{...(rest.metadata||{}),...(issue!==undefined?{issue}:{}),...(agent!==undefined?{agent}:{})}}); }
  async promote(id, by) { if(!this.remote)return this.local.promote(id,by); return this.call('promote',{memory_ids:[id],...(by && !this.agentId ? {agent_id:by}:{})}); }
  async recordTrace(event) {
    if(!this.remote)return this.local.addTrace(event);
    // Trace capture uses a conversation turn. Exact live response shape is TBD-verify-on-first-live-call.
    const result=await this.call('recordTrace',{input:event.input||event.query||event.action||'trace event',output:event.output||JSON.stringify(event),reasoning:event.reasoning,plan:event.plan,metadata:event,seed:event.seed});
    if (event.input_tokens != null || event.output_tokens != null) await this.rpc('tools/call',{name:'track_token_usage',arguments:this.args({input_tokens:event.input_tokens||0,output_tokens:event.output_tokens||0,total_tokens:(event.input_tokens||0)+(event.output_tokens||0),model:event.model,message_id:event.message_id})});
    return result;
  }
  datapackList(input={}) { return this.remote ? this.call('datapackList',input) : Promise.resolve([]); }
  artifactPut(input) { if(this.remote)return this.call('artifactPut',input); this.local.artifacts.push(input); return Promise.resolve(input); }
  knowledgeSearch(query,options={}) { return this.remote ? this.call('knowledgeSearch',{query,...options}) : Promise.resolve(this.local.search(query).filter(x=>x.visibility==='shared')); }
  memorySearch(query,options={}) { return this.remote ? this.call('memorySearch',{query,...options}) : Promise.resolve(this.local.search(query)); }
  selflearningStatus(input={}) { return this.remote ? this.call('selflearningStatus',input) : Promise.resolve({local:true}); }
}
export const createAdapter = options => new MekoAdapter(options);
