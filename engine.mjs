// FNV-1a 64-bit hash (pure JS so the engine runs in browsers and Node alike)
function hash64(text){let h=0xcbf29ce484222325n;for(let i=0;i<text.length;i++){h^=BigInt(text.charCodeAt(i));h=(h*0x100000001b3n)&0xffffffffffffffffn}return h.toString(16).padStart(16,'0')}

const terms = value => new Set(String(value).toLowerCase().match(/[a-z0-9]+/g) || []);

export class Datapack {
  constructor(seed = true) {
    this.conversations = [];
    this.memory = [];
    this.knowledge = [];
    this.artifacts = [];
    this.traces = [];
    this.feedback = new Map();
    if (seed) this.conversations.push({
      id: 'conv-night-1', title: 'Night shift: duplicate payment webhook',
      text: 'Customer reports duplicate charges after webhook retry. Payment provider event IDs are idempotency keys; retries were accepted without checking event_id.',
      createdAt: Date.now() - 86400000,
    });
  }

  addMemory(item) {
    const value = { id: item.id || `mem-${this.memory.length + 1}`, visibility: 'private', createdAt: Date.now(), ...item };
    this.memory.push(value);
    return value;
  }

  promote(id, by = 'Auditor') {
    const memory = this.memory.find(item => item.id === id);
    if (!memory) throw new Error(`Memory not found: ${id}`);
    memory.visibility = 'shared';
    memory.promotedBy = by;
    memory.promotedAt = Date.now();
    if (!this.knowledge.some(item => item.id === `knowledge-${id}`)) {
      this.knowledge.push({ ...memory, id: `knowledge-${id}` });
    }
    return memory;
  }

  search(query, limit = 5) {
    const queryTerms = terms(query);
    const now = Date.now();
    return [...this.knowledge, ...this.memory.filter(item => item.visibility === 'private')]
      .map(item => {
        const words = terms(`${item.title || ''} ${item.text || ''} ${item.tags || ''}`);
        const matchedTerms = [...queryTerms].filter(word => words.has(word));
        const lexical = queryTerms.size ? matchedTerms.length / queryTerms.size : 0;
        const age = Math.max(0, 1 - (now - (item.createdAt || now)) / (30 * 86400000));
        const learned = this.feedback.get(item.id.replace(/^knowledge-/, '')) || 0;
        const score = Math.min(1, lexical * 0.7 + age * 0.1 + (item.visibility === 'shared' ? 0.15 : 0) + learned);
        return { ...item, score: Number(score.toFixed(3)), matchedTerms };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  recordFeedback(id, value = 0.08) {
    const knowledge = this.knowledge.find(item => item.id === id);
    const memoryId = knowledge ? knowledge.id.replace(/^knowledge-/, '') : id;
    if (!knowledge && !this.memory.some(item => item.id === id)) {
      throw new Error(`Memory not found: ${id}`);
    }
    this.feedback.set(memoryId, Math.min(0.2, (this.feedback.get(memoryId) || 0) + value));
    return this.feedback.get(memoryId);
  }

  missingContext(query, results = this.search(query)) {
    if (!results.length) return `No saved context matches “${query}”. Capture the provider, event ID, and retry timeline to build a useful runbook.`;
    const queryTerms = terms(query);
    const matched = new Set(results.flatMap(item => item.matchedTerms || []));
    const missing = [...queryTerms].filter(word => !matched.has(word));
    return missing.length
      ? `Saved context does not cover: ${missing.join(', ')}. Confirm provider behavior and the affected event IDs.`
      : 'No critical query terms are missing from the retrieved context.';
  }

  addTrace(event) {
    const previous = this.traces.at(-1);
    const body = { sequence: this.traces.length + 1, at: Date.now(), previousHash: previous?.hash || 'GENESIS', ...event };
    body.hash = hash64(JSON.stringify(body));
    this.traces.push(body);
    return body;
  }

  verifyTrace() {
    return this.traces.every((trace, index) => {
      const { hash, ...body } = trace;
      return trace.previousHash === (index ? this.traces[index - 1].hash : 'GENESIS') && hash === hash64(JSON.stringify(body));
    });
  }

  estimateTokens(text) { return Math.ceil(String(text).trim().split(/\s+/).filter(Boolean).length * 1.33); }

  tokenComparison(query, results = this.search(query)) {
    const baseline = [...this.conversations, ...this.memory, ...this.knowledge, ...this.artifacts].map(item => `${item.title || ''} ${item.text || ''}`).join(' ');
    const slice = results.map(item => `${item.title || ''} ${item.text || ''}`).join(' ');
    const baselineTokens = this.estimateTokens(baseline);
    const sliceTokens = this.estimateTokens(slice);
    return { baseline: baselineTokens, slice: sliceTokens, savingsPercent: baselineTokens ? Math.round((1 - sliceTokens / baselineTokens) * 100) : 0 };
  }
}

export class SupportEngine {
  constructor(datapack = new Datapack()) { this.data = datapack; this.agents = { Intake: 'idle', Resolver: 'idle', Auditor: 'idle' }; }

  async handle(issue, { shift = 'Night', adapter = null } = {}) {
    const data = this.data;
    this.agents.Intake = 'working';
    data.conversations.push({ id: `conv-${Date.now()}`, title: `${shift} shift: ${issue}`, text: issue, createdAt: Date.now() });
    const found = adapter ? await adapter.contextSearch(issue) : data.search(issue);
    this.agents.Intake = 'done';
    this.agents.Resolver = 'working';
    const hit = found[0];
    const missingContext = data.missingContext(issue, found);
    const solution = hit
      ? `Applied ${hit.visibility === 'shared' ? 'shared runbook' : 'saved memory'}: ${hit.text}`
      : 'Use provider event_id as an idempotency key: persist processed IDs, reject repeats, and replay the webhook safely.';
    data.addTrace({ agent: 'Intake', action: 'context_search', query: issue, results: found.map(item => ({ id: item.id, score: item.score, matchedTerms: item.matchedTerms })), missingContext });
    const memory = adapter ? await adapter.writeMemory({ title: 'Duplicate webhook idempotency', text: solution, issue, agent: 'Resolver' }) : data.addMemory({ title: 'Duplicate webhook idempotency', text: solution, issue, agent: 'Resolver' });
    if (hit && !adapter) data.recordFeedback(hit.id);
    data.addTrace({ agent: 'Resolver', action: hit ? 'adapt_shared_knowledge' : 'create_solution', memoryId: memory.id, solution, missingContext });
    this.agents.Resolver = 'done';
    this.agents.Auditor = 'working';
    const promoted = adapter ? await adapter.promote(memory.id, 'Auditor') : data.promote(memory.id, 'Auditor');
    const version = data.artifacts.length + 1;
    const artifact = { id: `runbook-${version}`, title: 'Webhook idempotency runbook', version, text: solution, createdAt: Date.now() };
    data.artifacts.push(artifact);
    data.addTrace({ agent: 'Auditor', action: 'promote_and_version', memoryId: promoted.id, artifactVersion: version });
    this.agents.Auditor = 'done';
    return { found, solution, memory, artifact, missingContext };
  }
}
