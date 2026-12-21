import { Datapack } from './engine.mjs';

/** MCP JSON-RPC HTTP seam. Field names should be checked against the registered Meko tool schema. */
export class MekoAdapter {
  constructor({url=process.env.MEKO_MCP_URL,key=process.env.MEKO_API_KEY,fetchImpl=globalThis.fetch,local=new Datapack()}={}) {
    this.url=url; this.key=key; this.fetch=fetchImpl; this.local=local; this.remote=Boolean(url&&key); this.id=0;
  }
  async rpc(method,params={}) {
    if(!this.remote) throw new Error('Remote Meko is not configured');
    const response=await this.fetch(this.url,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${this.key}`},body:JSON.stringify({jsonrpc:'2.0',id:++this.id,method,params})});
    if(!response.ok) throw new Error(`Meko MCP HTTP ${response.status}`);
    const payload=await response.json(); if(payload.error) throw new Error(payload.error.message||'Meko MCP error'); return payload.result;
  }
  async contextSearch(query) { if(!this.remote) return this.local.search(query); const r=await this.rpc('tools/call',{name:'context_search',arguments:{query}}); return r?.content??r?.results??[]; }
  async writeMemory(input) { if(!this.remote) return this.local.addMemory(input); const r=await this.rpc('tools/call',{name:'memory_write',arguments:input}); return r?.memory??r; }
  async promote(id,by='Auditor') { if(!this.remote) return this.local.promote(id,by); const r=await this.rpc('tools/call',{name:'knowledge_promote',arguments:{memory_id:id,by}}); return r?.memory??r; }
  async recordTrace(event) { if(!this.remote) return this.local.addTrace(event); return this.rpc('tools/call',{name:'trace_record',arguments:event}); }
}
export const createAdapter = options => new MekoAdapter(options);
