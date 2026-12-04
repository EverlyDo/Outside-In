# Decision log

This log separates proposals from settled implementation facts. The seven decisions below come from the interface design's open-decision section; where the project board gives a proposal, that proposal is recorded. Revisit these as research and implementation progress. None of the proposals below should be mistaken for a clinical or safety approval.

## Settled with the spec v2 rewrite (2026-12-03)

- **Dynamic multi-agent conversation replaces staged rounds.** A director chooses the next speaker, target, and action. Each emotion speaks with its own prompt (`src/shared/agents.ts`, `PROMPT_VERSION` 2.0.0). Fixed rounds, the round limit, manual Next, and personal voice samples are gone.
- **No up-front personalization.** All five emotions are always present. Personalization happens during the conversation, through endorsed and rejected interpretations and the user's added context.
- **Conversation rules live in the engine, not only in prompts.** First question, consecutive-speaker limit, repetition handling, discarding unseen lines, and the Reflect offer are applied to every decision, so they hold for any provider.
- **Offline fallback.** When the model director fails, the rule-based mock director decides that line. The web demo uses the mock only.
- **Research consent per session.** Nothing is written to disk without the participant's checkbox. Logs export as JSON Lines from the researcher panel.
- **Artwork.** The cover and room use the project's own pixel art in a peach, pink, and lavender palette. No film characters or imagery are used (see decision 2).

Decisions 3 (neutral scene cards), 4 (automatic advance) and 7 (user name in prompts) below are no longer relevant: the scene calibration step and the display name were removed, and the conversation always advances on its own, with Pause available.

## Open decisions

### 1. Joy and Disgust evidence gaps

**Proposal:** Leave unsupported appraisal fields empty, proceed with a prototype, then decide whether further literature is useful. Do not invent appraisals or fill the gaps from personal voice samples.

**Status:** Open. The v1.2.0 module represents the gaps as `null` and documents them in `evidenceGaps`.

### 2. Avatar artwork

**Proposal:** Use original pixel-style artwork that borrows color and emotion role only. Do not use the copyrighted film characters; treating that as a future option would require a separate decision.

**Status:** Open as a product/design choice; the repository contains five avatar SVGs. The artwork should remain original.

### 3. Neutral scene cards

**Proposal:** Draft three neutral everyday scenes and check their wording with the intended participant group before using them in a study.

**Status:** Open. A scene ID exists in the state/condition model; the final copy and validation are not recorded here.

### 4. Automatic advance

**Proposal:** Manual advance is the default; automatic advance may be offered as an optional setting. Manual pacing supports the design goal of slowing reactions down.

**Status:** Open. `DEFAULT_CONDITIONS.autoAdvance` is `false`; the design calls for the same screen structure across conditions.

### 5. Language-model provider

**Proposal:** Keep a provider abstraction, use OpenAI as the hosted model provider, and leave room for a swappable local model.

**Status:** Open. The code has a provider interface, OpenAI and mock implementations, and selection logic. OpenAI is selected when `OPENAI_API_KEY` is available; otherwise the mock runs. The local option currently falls back to mock. OpenAI API use requires separate API billing and sends request text to OpenAI; this is not covered by a ChatGPT subscription.

### 6. Crisis detection and support content

**Proposal:** Build the safety hook and priority overlay now, using a clearly identified stub until the detection method and support content are chosen. Do not imply the stub is a real detector.

**Status:** Open and safety-critical. Current main-process IPC returns `crisis: false` unconditionally. A separate test-marker function is not wired into it. Select and validate the detection method and support resources before relying on safety behavior.

### 7. User name in prompts

**Proposal:** Keep the chosen name for display only; do not use it to address the user in model prompts. Store the participant ID separately.

**Status:** Open. The engine draft keeps `userName` in session display state, assigns a separate `participantId`, and does not include the display name in the session-start log payload.

## Related implementation choices to revisit

The design also notes that movement-profile values are prototype choices to tune by eye and that a terminal-style researcher log using xterm.js/node-pty was only a proposal. Neither is counted among the seven open decisions above. Movement profiles currently live separately from the definition module; the researcher panel is a stub and no terminal implementation is present.
