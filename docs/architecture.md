# Architecture and implementation status

Outside In is an Electron desktop app (TypeScript, React, Pixi.js) with a browser build of the same app for demos. The user describes an experience. Five emotion agents (Joy, Sadness, Anger, Disgust, Fear) talk about it with each other in a shared inner world. The user watches, steps in, answers the emotions' questions, and accepts or rejects their readings, then writes a reflection in their own words. The app helps a person see how emotions may shape their interpretation of an event. It does not diagnose, score, treat, or advise.

This document follows the System Specification (v2, "Outside In — System Specification") and records where the code stands.

## Design principles

- **Externalization**: inner reactions become a conversation you can watch.
- **Exploration**: the user can question, correct, or reject any emotion's reading.
- **Self-distancing**: the user watches from outside the conversation.
- **Personalization**: readings adapt during the conversation. There is no up-front voice setup.
- **Relevance is not intensity.** Where an emotion stands shows how relevant it is to the conversation, never how strongly the user feels it.

## Process boundaries

| Layer | Responsibility |
| --- | --- |
| Main (`src/main/`) | Owns provider keys, model calls, the orchestrator, conditions, the safety check, and research logs. |
| Preload (`src/preload/`) | Exposes the typed `OutsideInApi` (`src/shared/ipc.ts`) as `window.outsideIn`. Context isolation is on and Node integration is off. |
| Shared (`src/shared/`) | Agent prompts (`agents.ts`), state types (`state.ts`), the IPC contract, and the evidence-backed definition records. |
| Renderer (`src/renderer/`) | Screens, the conversation loop, and the Pixi canvas. It has no access to keys, models, or files. |
| Web (`src/web/`) | Runs the same orchestrator in the browser with the offline mock, behind the same API. |

## User flow

1. **Cover**: title screen.
2. **Enter the inner world**: choose an avatar, meet the five emotions, and give optional research consent. All five emotions are always present, and the user does not pick emotions or write voice samples.
3. **Describe an event**: one free-text box, "What's on your mind?"
4. **Simulation → Exploration**: 1 to 3 relevant emotions start talking. Others observe and join when the conversation gives them a cue.
5. **Interaction** (any time):
   - **Wait!** pauses the dialogue and adds context. Generated lines the user has not seen yet are discarded.
   - **Ask an Emotion** works for any emotion, including observers. Click a character or a roster card.
   - **Reply / Skip / Continue listening** answers an emotion's question.
   - **Pause / Resume**.
   - **Reaction feedback** on any line: *That's how I feel / Not quite / I hadn't thought of that / That's not how I feel*.
6. **Reflect**: shows the original event and, on request, the conversation. Three questions are answered in the user's own words, and no AI interpretation is shown first. The screen offers Back to Conversation, Save Reflection, and End Session.
7. **End**: shows a summary, optionally downloads the log, and can start a new session.

## Conversation orchestration (`src/main/orchestrator.ts`)

Each line takes two model calls:

1. **Director** (`directorSystemPrompt()` in `agents.ts`) returns `{ activeEmotions, speaker, target, action, intent, awaitUserResponse, endorsed, rejected, openQuestions, resolvedQuestions, suggestReflection, reason }`. `action` is one of `share | respond | ask | pause`.
2. **Speaker**: the chosen emotion writes the line with `SHARED_PROMPT` plus its individual prompt (spec §7), given the rendered `SharedContext` and the director's one-sentence intent.

The engine then applies the §6.3 rules to every decision, whether it came from an LLM or the mock (`enforce()`):

| Rule | Implementation |
| --- | --- |
| Session start: 1 to 3 active emotions | `maxInitialActive` (default 3); `maxActive` later (default 4) |
| First question after 2 to 3 lines | `firstQuestionAfter` (default 3) forces `action: ask` |
| Long run without the user | `maxAgentTurnsWithoutUser` (default 6) forces a question |
| No emotion more than N lines in a row | `maxConsecutiveTurns` (default 3) |
| User steps in | the epoch is bumped, so a line still being generated is dropped; unseen lines after `lastShownId` are removed (`turns_discarded`) |
| User rejects a reading | the reading is added to `rejectedInterpretations`; that emotion acknowledges it and steps back |
| Similar line repeated | the line is regenerated as a question, or as a pause if a question is not allowed (`similarity() ≥ 0.6`) |
| Enough exploration | Reflect is offered once (`suggestReflectionAfter`, default 10, and at least one user input) |
| Director call fails | the rule-based mock director takes over for that line (`director_error` is logged) |

The shared context (spec §6.1) is `originalEvent`, `conversationHistory`, `userProvidedContext`, `endorsedInterpretations`, `rejectedInterpretations`, `unresolvedQuestions`, `activeEmotions`, and `sessionPhase`.

### Providers (`src/main/llm/`)

- `openai.ts` uses strict JSON-schema responses for both calls. The model is `gpt-4o-mini` unless `OUTSIDE_IN_MODEL` is set.
- `mock.ts` is a deterministic offline director and line banks in English and Korean. Cue words decide relevance, and endorsements and rejections are read only from the user's own sentences. The lines are tuned so the spec §11 demo scenario plays out offline.
- `index.ts` selects OpenAI when `OPENAI_API_KEY` is set, and the mock otherwise.

## Renderer loop (`src/renderer/src/App.tsx`)

The renderer shows one line at a time for a reading time based on its length (`readingMs`), and generates the next line meanwhile. When the user steps in, it bumps a token so a late result is ignored and clears the prefetched line. The orchestrator discards that line on its side as well. The canvas state of each emotion (spec §4.2) comes from what is on stage (`agentStates`):

Each emotion keeps its own lane in an upper band of the room (cover order: Anger, Disgust, Joy, Fear, Sadness) and roams slowly around it, so nobody crosses the room. State shows as depth:

| State | Position |
| --- | --- |
| observing | back of its lane, dimmed |
| listening | a little ahead, leaning toward the speaker |
| speaking | front of the band, a step toward the centre, with a bubble |
| asking / responding | comes down to stand beside the user |

All emotions are the same size; the user's avatar is 1.25× larger. Pacing: each line stays up for 5 to 14 seconds depending on length (slower per character in Korean), with a 1.6-second pause between lines. The conversation starts only after the user presses *Start listening* on the guide card, and the guide can be reopened with *? Guide*.

Positions are given in background-image pixels (`roomGeometry`), so emotions stay on the room's floor at any window size.

## Research data (spec §9)

With the participant's consent (a checkbox on the welcome screen), every event is written to `<userData>/logs/session-<id>.jsonl` (or `OUTSIDE_IN_LOG_DIR`). The log records `session_start` (conditions, prompt version, provider), `event`, `agent_turn` (message, full director decision, constraints, active emotions, system-prompt hash), `activation_change`, `user_intervention`, `user_answer`, `question_skipped`, `ask_emotion`, `feedback`, `turns_discarded`, `repetition_detected`, `pause`/`resume`, `reflection_suggested`, `reflection_opened`/`closed`, `reflection`, `session_end`, `crisis_detected`, and `safety_closed`. Without consent nothing is written. The researcher panel exports the log as a `.jsonl` download.

## Safety

`src/main/safety.ts` checks text at every entry and exit point (event, intervention, answer, ask, reflection, agent line). **It recognizes only the test marker `#crisis-test`; it is not a real crisis detector.** A signal stops the conversation and shows the support overlay. Closing the overlay leaves the conversation paused.

## Repository map

- `src/shared/agents.ts`: agent profiles, shared and individual prompts, director prompt, contextual questions, and `PROMPT_VERSION`
- `src/shared/state.ts`: `Message`, `SharedContext`, `Session`, `Conditions`, `Reflection`, and `AgentState`
- `src/shared/ipc.ts`: the `OutsideInApi` contract
- `src/shared/emotion-definitions.ts`: evidence-backed definition records (research reference)
- `src/main/orchestrator.ts`: conversation engine and rules
- `src/main/llm/`: provider seam, OpenAI provider, and mock
- `src/main/conditions.ts`: researcher conditions file, validated strictly
- `src/main/smoke.ts`: end-to-end check of the real window (`npm run smoke`); `OUTSIDE_IN_SCREENSHOTS=<dir>` saves a PNG per screen
- `src/renderer/src/components/`: Cover, Welcome, Event, InnerSpaceCanvas, Conversation (roster, question card, composer, history, reaction menu), Reflection, End, Safety, and Researcher
- `src/renderer/src/styles.css`: app styles (cover palette, game-style labels)
