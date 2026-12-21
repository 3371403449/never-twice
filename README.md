# Never Twice — Second Shift

Never Twice is an offline support prototype built around one repeatable event: the night shift solves a duplicate payment webhook incident, and the day shift retrieves that fix as shared knowledge. Intake, Resolver, and Auditor leave a decision trail while the interface shows context relevance, estimated token savings, promotion, and runbook versions.

## Run the demo

The browser demo uses only local files and can be opened directly as `index.html` with `file://`. There are no external resources, installs, accounts, or network calls in this path. Choose **Play both shifts** for the complete guided story, **Next step** for manual playback, or edit the issue and choose **Resolve ticket**.

Run the engine checks with Node.js:

```sh
node test.mjs
```

## Architecture

`index.html` contains the complete English interface, styling, scenario script, and browser wiring. It imports the adjacent `engine.mjs` as a local ES module. The two-act sequence first creates a private resolution and promotes it, then searches that shared knowledge in the day shift, applies positive relevance feedback, and evolves the runbook from v1 to v2.

`engine.mjs` owns the datapack and support workflow. Its five zones are conversations, private memory, shared knowledge, versioned artifacts, and traces. Search combines query term overlap, recency, a shared knowledge boost, and accumulated positive relevance feedback. `missingContext()` names uncovered query terms or explains when there is no saved context. Token counts use a simple word-based estimate; they are useful for comparing slices inside the demo, not provider billing or tokenizer measurements. Trace records form a verifiable hash chain.

`meko-adapter.mjs` is a prepared MCP JSON-RPC adapter seam. It maps context search, memory writes, knowledge promotion, and trace recording. Its local fallback implements the same basic operations when credentials are absent. The browser demo currently uses the in-process datapack directly; a live Meko connection has not been configured or verified.

## Meko integration status

No key or endpoint is stored in this repository. For a future Node integration, the adapter reads `MEKO_MCP_URL` and `MEKO_API_KEY` from the process environment. After obtaining an authorized Meko account and endpoint, verify the current MCP URL, authentication header, tool names, argument names, and response shapes against that account’s schema before enabling remote calls. Local memory is in-process and resets on reload.

## Judging map

| Stated criterion | What the prototype demonstrates |
| --- | --- |
| Use of Meko · 30% | Datapack concepts for conversations, memory, knowledge, artifacts, and decision traces; the adapter seam is documented as unverified. |
| Impact · 25% | A support team can reuse a duplicate-payment fix across shifts and avoid solving the same incident from scratch. |
| Technical execution · 20% | A readable offline UI, modular engine, relevance feedback, trace verification, and Node assertions. |
| Innovation · 15% | Private incident learning becomes promoted shared knowledge available to another agent and shift. |
| Presentation · 10% | Guided two-act playback, manual stepping, live agent status, retrieval scores, token comparison, and trace replay. |

The prototype targets theme 02, Agentic support, and also addresses theme 07, Auditability. These are design goals, not claims about judging results. Token savings and relevance scores are simulated estimates, not measured production outcomes.

## Judging walkthrough

1. Play the night shift. Intake receives the ticket, Resolver creates the event ID idempotency fix, and Auditor promotes it and publishes runbook v1.
2. Watch the datapack move the fix from private memory to shared knowledge. The audit timeline exposes search results and the missing-context explanation.
3. Continue into the day shift. The second ticket retrieves the shared fix, the positive feedback raises its later score, and the artifact panel shows runbook v2.
4. Compare the full-history token baseline with the retrieved slice and replay any trace event to inspect its details.

## Submission follow-up

The contest submission described in the supplied spec calls for a demo video under five minutes and a public GitHub repository with setup instructions. Live Meko access and externally measured relevance or token results remain follow-up work. No registration or account setup is performed by this prototype.
