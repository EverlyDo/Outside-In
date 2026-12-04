# Outside In

Outside In is a multi-agent system for self-distanced emotional reflection. You describe an experience, and five personified emotions (Joy, Sadness, Anger, Disgust, and Fear) talk about it with each other in a shared inner world. You can listen, step in with **Wait!**, answer their questions, ask any emotion directly, and accept or reject their readings. Then you reflect in your own words.

It is a reflection aid. It does not diagnose, score, treat, or give advice.

## Run locally

Requires Node.js and npm.

```sh
npm install
npm run dev          # Electron app
npm run web:dev      # same app in the browser (offline mock only)
```

Checks:

```sh
npm test             # unit tests, including the spec §11 demo scenario
npm run typecheck
npm run build
npm run smoke        # drives the real window end to end
```

`OUTSIDE_IN_SCREENSHOTS=<dir> npm run smoke` also saves a PNG of each screen.

## Models

- **OpenAI**: set `OPENAI_API_KEY` in the main-process environment. The default model is `gpt-4o-mini`; `OUTSIDE_IN_MODEL` overrides it. API use is billed separately from a ChatGPT subscription, and request text is sent to OpenAI.
- **Mock**: used when no key is set (or with `OUTSIDE_IN_PROVIDER=mock`). It is deterministic and offline, in English and Korean, and plays the demo scenario. The web build always uses it.

Keys stay in the main process. Never put them in renderer code or commit them.

## How it works

Each line is one director decision (who speaks, to whom, whether it shares, responds, asks, or pauses, and which emotions are relevant) followed by one line from that emotion, written with its own system prompt. The engine applies the conversation rules to every decision: 1 to 3 emotions at the start, a first question after three lines, no emotion more than three lines in a row, repetition turned into a question, unseen lines discarded when the user steps in, rejected readings withdrawn, and Reflect offered once the event has been explored. See [docs/architecture.md](docs/architecture.md).

| Where | What |
| --- | --- |
| `src/shared/agents.ts` | Agent prompts (shared and individual), director prompt, `PROMPT_VERSION` |
| `src/main/orchestrator.ts` | Conversation engine and rules |
| `src/main/llm/` | OpenAI provider, offline mock, provider selection |
| `src/renderer/src/` | Screens, conversation loop, Pixi canvas |
| `src/web/` | In-browser backend for the web demo |

## Research use

- Logs: JSON Lines, one file per session, in `<userData>/logs` (or `OUTSIDE_IN_LOG_DIR`). A log is written **only** when the participant ticks the consent box. The researcher panel exports it.
- Conditions: `<userData>/conditions.json` (or `OUTSIDE_IN_CONDITIONS`), created with defaults. The fields are `allowedEmotions`, `maxInitialActive`, `maxActive`, `firstQuestionAfter`, `maxAgentTurnsWithoutUser`, `suggestReflectionAfter`, and `maxConsecutiveTurns`. Unknown or invalid fields stop the app.
- Safety: the crisis check is a **stub** that only reacts to the test marker `#crisis-test`. It is not a real detector.

## Documentation

- [Architecture](docs/architecture.md)
- [Decision log](docs/decisions.md)
- [Emotion definitions and evidence](docs/definitions.md)
- `design/flow-spec.md`, `design/component-map.md`
