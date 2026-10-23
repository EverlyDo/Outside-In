# Decision log

This log separates proposals from settled implementation facts. The seven decisions below come from the interface design's open-decision section; where the project board gives a proposal, that proposal is recorded. Revisit these as research and implementation progress. None of the proposals below should be mistaken for a clinical or safety approval.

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

**Proposal:** Keep a provider abstraction, use the latest Claude model as the default, and leave room for a swappable local model. This remains flagged, not blocking.

**Status:** Open. The code has a provider interface, Claude and mock implementations, and selection logic. Claude is selected when an API key is available; otherwise the mock runs. The local option currently falls back to mock. This proposal concerns the provider direction, not a final privacy decision.

### 6. Crisis detection and support content

**Proposal:** Build the safety hook and priority overlay now, using a clearly identified stub until the detection method and support content are chosen. Do not imply the stub is a real detector.

**Status:** Open and safety-critical. Current main-process IPC returns `crisis: false` unconditionally. A separate test-marker function is not wired into it. Select and validate the detection method and support resources before relying on safety behavior.

### 7. User name in prompts

**Proposal:** Keep the chosen name for display only; do not use it to address the user in model prompts. Store the participant ID separately.

**Status:** Open. The engine draft keeps `userName` in session display state, assigns a separate `participantId`, and does not include the display name in the session-start log payload.

## Related implementation choices to revisit

The design also notes that movement-profile values are prototype choices to tune by eye and that a terminal-style researcher log using xterm.js/node-pty was only a proposal. Neither is counted among the seven open decisions above. Movement profiles currently live separately from the definition module; the researcher panel is a stub and no terminal implementation is present.
