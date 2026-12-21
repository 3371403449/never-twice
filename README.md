# Never Twice — Second Shift

A night-shift payment webhook fix becomes the day shift’s starting point. Three agents search, resolve, and audit a shared support datapack.

Repository: https://github.com/3371403449/never-twice

## Run

Open `index.html` directly with `file://` for the offline guided demo. No external resources or network calls are used. Run `node test.mjs` for local acceptance checks. `node meko-smoke.mjs` safely skips until a key is configured.

Live setup: set `MEKO_API_KEY` (from portal Settings > API Keys), optionally `MEKO_MCP_URL`, `MEKO_DATAPACK_ID`, and `MEKO_AGENT_ID`, then run the smoke script. No key is stored here. Current status: free account registered; API key pending; adapter mapped to documented MCP tools; live call not yet verified.

## Judging map

| Criterion | Weight | Evidence |
|---|---:|---|
| Use of Meko | 30% | `meko-adapter.mjs` maps nine operations to documented MCP tools; integration guide, smoke script, local five-zone simulation. Live use remains unverified. |
| Impact | 25% | Two-shift incident reuse and clearly labeled illustrative repeat, time, and word-estimated token comparisons. |
| Technical | 20% | Offline module architecture, retrieval, promotion, hash-chain replay, defensive adapter, acceptance assertions. |
| Innovation | 15% | Auditor promotes private learning into shared knowledge that a later shift retrieves. |
| Presentation | 10% | Guided flow, agent desk, zone counts, token chart, impact panel, replay controls. |

## Judging walkthrough

At night, Intake receives a duplicate payment webhook report and searches the datapack. With no prior matching runbook, Resolver drafts an idempotency fix around the provider's `event_id`, and Auditor promotes the private memory into shared knowledge while recording the decision chain and artifact version.

During the day shift, the same incident is searched again. The shared runbook is retrieved and adapted, so the second response starts with the prior learning instead of reconstructing it. The demo shows the retrieved slice, the local datapack zones, and the trace chain that links the search, resolution, and promotion. Repeat rate, resolution time, and token savings are illustrative values computed from this two-shift scenario; they are not production measurements.

## Architecture and limits

`index.html` is a dependency-free browser presentation that drives the two-shift story against the local datapack simulation. `engine.mjs` owns retrieval, private-to-shared promotion, feedback, artifact versioning, token word estimates, and an FNV-1a trace chain. `meko-adapter.mjs` keeps the same operation names for the engine while mapping calls to documented MCP tools, injecting configured datapack/agent/conversation identifiers, and filtering each tool's arguments to its documented fields. Remote failures surface to the caller. The browser demo remains local; the adapter's live response shapes have not been verified because the API key is pending.

The five local zones are conversations, private/shared memory, knowledge, artifacts, and traces. The adapter maps conversation capture to `conversation_add_message`, memory writes/searches to `memory_add` and `memory_search`, promotion to `memory_promote`, context lookup to `context_search`, and artifacts to `artifact_put`. Some item fields and exact MCP response wrappers remain TBD until a first live call. The impact values and token counts are scenario estimates, not production measurements. See [MEKO-INTEGRATION.md](MEKO-INTEGRATION.md) for field mapping, quotas, and the go-live checklist.
