# Meko integration

The Node adapter is mapped to the documented MCP tool names. Live use is not verified: the account is registered and API key generation is pending.

| Local concept | Meko tool | Arguments | Notes |
|---|---|---|---|
| Context retrieval | `context_search` | `query`, optional `conversation_id`, `agent_id`, `datapack_id`, `limit`, `force_source` | Buckets are memory, knowledge_base, conversation. |
| Private memory write | `memory_add` | `text`, optional conversation/agent/run/metadata/messages/datapack | Async memory extraction may follow saved turns. |
| Promote reviewed memory | `memory_promote` | `memory_ids: [id]`, optional conversation/agent/datapack | One-way promotion; owner/maintainer access required. |
| Trace capture | `conversation_add_message` | conversation, input/output, agent, reasoning/plan/metadata/seed/datapack | Optional `track_token_usage` when token counts exist. |
| Datapack listing | `datapack_list` | datapack selection as supported by tool | Exact response TBD. |
| Artifact storage | `artifact_put` | filename, content_base64, content_type, conversation, datapack, agent | Content addressed and idempotent. |
| Knowledge search | `knowledgebase_search` | query, conversation, datapack, agent, limit | Hybrid semantic and keyword search. |
| Memory search | `memory_search` | query, conversation, agent, limit, datapack, run | Raw similarity is cosine. |
| Self-learning status | `selflearning_status` | datapack selection as supported by tool | Cloud self-learning status. |

## Configuration

```sh
export MEKO_API_KEY='mko_tkn_REPLACE_WITH_PORTAL_KEY'
export MEKO_MCP_URL='https://mcp.mekodata.ai/mcp'
export MEKO_DATAPACK_ID='REPLACE_WITH_DATAPACK_ID'
export MEKO_AGENT_ID='REPLACE_WITH_AGENT_ID'
node meko-smoke.mjs
```

The API key is generated in portal **Settings > API Keys**, shown once, and sent as a Bearer token. The key is never included in this repository or smoke output. Remote calls activate only when `MEKO_API_KEY` is set. Remote errors surface to the caller.

## 30-minute go-live checklist

1. Generate an API key in Settings > API Keys and store it in the environment.
2. Set the environment values above, including the intended datapack and agent IDs.
3. Run `node meko-smoke.mjs`; record each pass/failure and do not claim success if a step fails.
4. Verify response shapes listed below against the first live responses.
5. Update README status only after the smoke run succeeds.
6. Re-record the demo segment only if the live integration works and is visible in the recording.

## Demo quota budget

The smoke script makes two `context_search` calls, plus one datapack list, one memory add, and one promotion. The guided two-shift UI currently runs local simulation and makes zero cloud calls. If connected through an equivalent workflow, plan for at least two context searches per incident (night and day); the Free tier has 1,000 context searches, 1,000 memory searches, 1,000 knowledgebase searches, 10,000 memory adds, 1,000 conversation turns, 2,000 searchable turns, and 10M workbench tokens. Counts beyond the explicit smoke sequence depend on how the app captures each turn and are TBD.

## TBD: verify on first live call

- MCP initialize/session handshake and whether requests use SSE or plain JSON-RPC.
- Exact response JSON shapes, bucket item fields, and memory_add returned ID field.
- `datapack_list` selection/response details and ID requirements for the chosen account.
- Whether the configured conversation ID is required for turn capture and token tracking.

Verified references: [MCP server](https://docs.mekodata.ai/reference/mcp-server/) and [Datapacks](https://docs.mekodata.ai/concepts/datapacks/).
