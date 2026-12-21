import { MekoAdapter } from './meko-adapter.mjs';

export function hasKey(env=process.env) { return Boolean(env.MEKO_API_KEY); }
if (!hasKey()) {
  console.log('SKIPPED: set MEKO_API_KEY (and optionally MEKO_MCP_URL, MEKO_DATAPACK_ID, MEKO_AGENT_ID) to run live Meko smoke checks.');
} else {
  const adapter = new MekoAdapter();
  const check = async (name, fn) => { try { await fn(); console.log(`PASS ${name}`); } catch (error) { console.error(`FAIL ${name}: ${error.message}`); throw error; } };
  try {
    await check('datapack_list', () => adapter.datapackList());
    await check('context_search before memory_add', () => adapter.contextSearch('never-twice smoke check'));
    let memory;
    await check('memory_add', async () => { memory = await adapter.writeMemory({text:'Never Twice smoke check memory',metadata:{source:'meko-smoke'}}); });
    const id = memory?.memory_id ?? memory?.id;
    if (!id) throw new Error('memory_add response ID field is TBD-verify-on-first-live-call; cannot safely promote');
    await check('memory_promote', () => adapter.promote(id));
    await check('context_search after promotion', () => adapter.contextSearch('Never Twice smoke check memory'));
  } catch { process.exitCode = 1; }
}
