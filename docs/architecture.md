# Architecture and implementation status

This document tracks the intended product architecture and what the current scaffold actually does. The interface design is a product specification, not proof that a feature is implemented. Update the status notes as integration work lands.

## Product shape

Outside In is an Electron desktop app built with TypeScript and React, with Pixi.js intended for the shared inner-space canvas. The user selects at least two emotion perspectives, writes a recent event, watches staged reactions, may intervene, and completes a short distancing reflection. Its purpose is to help a person see an interpretation as one perspective among several; it does not diagnose, score, treat, or prescribe.

Six principles govern the design:

1. Present perspectives, not diagnoses or advice.
2. Keep the evidence-based definition fixed; personalization may change voice only.
3. Slow reactions into user-paced moments; manual advance is the default.
4. Make each reaction traceable to a definition item and version in researcher mode.
5. Keep screen structure identical across research conditions.
6. Give a crisis signal priority over all other activity.

## Process boundaries

| Layer | Responsibility | Current implementation |
| --- | --- | --- |
| Electron main (`src/main/`) | Own provider credentials, model calls, conditions, safety checks, and research files. | `index.ts` checks the definition invariant, loads conditions, selects a provider, constructs the engine/logger, and registers the session, reaction, safety, and research-condition IPC handlers. |
| Preload (`src/preload/`) | Expose a narrow typed bridge; do not expose Node.js to the renderer. | Context isolation is on and Node integration is off. The bridge exposes the typed API in `src/shared/ipc.ts`. |
| Shared (`src/shared/`) | Types and logic shared across processes. | Contains authoritative definitions, state transitions, IPC types, and movement configuration. |
| Renderer (`src/renderer/`) | Draw screens and collect user input; no direct key, model, or file access. | React screens, store, avatar references, and visual assets call the main-process API. Onboarding and researcher panel remain explicitly stubbed; other components provide the initial interface rather than a finished product. |

The main process should remain the only layer that handles provider keys and local research files. Keep UI components on the typed preload bridge rather than importing Node or provider modules.

## User flow

1. **Character and emotions:** choose a display name and avatar, then select at least two emotions. All five are selected by default in the design.
2. **Personal voice:** write an optional short voice sample for each selected emotion against a neutral scene; preview and edit it. Empty samples use the default voice.
3. **Event input:** write what happened, rather than an interpretation.
4. **Reaction:** selected emotions respond in staged moments in the shared space and dialogue log.
5. **Intervention:** ask one emotion, speak to all, or pause and review.
6. **Distancing reflection:** review a viewpoint summary, rewrite the event in the third person, and optionally save a line to keep.

The first two steps are onboarding; event, reaction, intervention, and reflection repeat for each round. The design sets a default limit of three rounds.

## State model

`src/shared/state.ts` is authoritative for the application model. A `Session` holds conditions, participant identity, character display fields, selected emotions, voice samples, and rounds. A `Round` holds an event, utterances, interventions, and reflection. An `Utterance` holds its speaker and text, plus optional definition provenance, timestamp, model, prompt hash, and reply link. An `Intervention` records asking one emotion, speaking to all, pausing, or resuming.

The five states are `waiting`, `reacting`, `paused`, `reflection`, and `safety`. Crisis detection can enter `safety` from any state. Closing safety returns to the previous state except that a reaction is restored as `paused`, requiring the user to resume deliberately. Unknown transitions leave the state unchanged.

## Reaction and provider path

The engine in `src/main/engine.ts` is intended to:

- Validate session conditions and text before use.
- Build each reaction prompt with `buildSystemPrompt` from the fixed definition and, when enabled, a personal voice sample.
- Ask the selected provider for a short response and its most relevant definition-item path.
- Stage reactions in moments (up to three emotions per moment), stagger bubble timing, and optionally link a reaction to an earlier line.
- Track whether each selected emotion has spoken at least once; a round is complete when all have.
- Record model, definition version, prompt hash, reaction, intervention, reflection, errors, and safety events through the JSON Lines logger.

`src/main/llm/` defines a provider seam, a Claude implementation, and a deterministic offline mock. Provider selection currently chooses Claude only when `ANTHROPIC_API_KEY` is available; otherwise it uses the mock. A requested local provider currently falls back to the mock. The engine, provider, and logger are wired through the main-process IPC API and called by the renderer; the screen experience remains incomplete.

## Safety and privacy

The design requires a safety check at every user-text entry and model-text exit, immediate stop on a signal, and a high-priority support overlay. The safety method and support content remain open decisions.

**Current limitation:** `src/main/safety.ts` recognizes only a literal test marker (`#crisis-test`). It is wired into the main-process check and can exercise the safety path, but it is not a real crisis detector. Do not describe or use the current build as providing crisis detection.

The engine writes session events to per-session JSON Lines files in the local user-data folder by default, and stores participant IDs separately from display names. The design calls for a confirmation before export and event text excluded from research exports unless separately selected. Export and those privacy controls are not yet integrated. The current engine logs event text locally, so an export opt-in must not be confused with whether event text is in the local session log.

## Repository map

- `src/main/index.ts` — Electron startup, window configuration, startup definition invariant, and currently registered IPC handlers.
- `src/main/engine.ts` — reaction/session orchestration draft.
- `src/main/llm/` — provider interface, Claude provider, mock provider, and provider selection.
- `src/main/safety.ts` — test-only marker detector draft.
- `src/main/conditions.ts` — researcher-condition defaults and validation.
- `src/main/logger.ts` — append-only, per-session JSON Lines logger.
- `src/preload/index.ts` — currently exposed renderer bridge.
- `src/shared/state.ts` — authoritative state types, defaults, and pure transition function.
- `src/shared/ipc.ts` — typed IPC and API contract.
- `src/shared/emotion-definitions.ts` — fixed emotion-definition source of truth.
- `src/shared/movement-profiles.ts` — presentation-only movement settings.
- `src/renderer/src/components/` — onboarding, canvas, composer, dialogue, interventions, reflection, safety, and researcher UI.
- `design/` — flow specification, component map, mockup, and design tokens.
- `assets/` — original emotion avatar artwork.

## Design and implementation sources

The interface and research requirements come from the Outside In Interface Design specification. `design/flow-spec.md` and `design/component-map.md` are useful implementation aids but do not supersede `src/shared/state.ts` for runtime types and transitions. See [decisions.md](decisions.md) for open choices and [definitions.md](definitions.md) for the fixed emotion layer.
