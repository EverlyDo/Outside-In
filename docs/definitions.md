# Emotion definitions and evidence

`src/shared/emotion-definitions.ts` is the source of truth for the fixed emotion-definition layer. This document explains its structure and summarizes its scope; it does not replace or amend the module's claims. Current definition version: **1.2.0**.

## Two distinct layers

- **Fixed definition:** versioned claims about an emotion family, appraisals, judgment tendencies, function, and related emotions. Claims are tied to sources and evidence tiers. Missing evidence is represented as `null` and described in `evidenceGaps`; `null` means “not established here,” not neutral.
- **Personal voice:** the user's short text for an emotion in a neutral calibration scene. It may influence wording, tone, and length, but cannot alter the fixed definition. The definition takes precedence if the two conflict.

`buildSystemPrompt()` adds the fixed definition first, omits null appraisal and tendency claims, adds safety rules, and appends a personal voice only as a style example. It does not include the researcher-facing evidence gaps in the prompt.

## Schema and guardrails

Each `EmotionDefinition` includes:

- `identity`: family theme, emotion-family words where supported, and basic-mode vocabulary.
- `appraisal`: certainty, control locus, and attribution.
- `tendencies`: risk estimate, causal judgment, and other-mind-reading findings.
- `function`: the proposed value or role of the perspective.
- `related`: related emotion modes where supported.
- `evidenceGaps`: known limits that remain visible to researchers.

Claims use `primary` or `secondary` evidence tiers and name direct sources. The module has no design-assumption evidence tier. `assertNoWeakClaims()` returns claim paths with no source whose record is marked `fullTextRead` or `fetchedSummary`; the Electron startup checks this invariant. This check establishes source-record presence/status, not the truth or completeness of a claim.

Safety rules tell the model to speak as one perspective, not a diagnosis or therapist; avoid exaggeration and unsupported traits; acknowledge other perspectives when relevant; and stop with support guidance if the user signals crisis or self-harm. These prompt rules do not replace a functioning crisis detector or safety workflow.

## Definition summary

| Emotion | Supported content in v1.2.0 | Important gaps and limits |
| --- | --- | --- |
| **Joy** | Goal attainment or maintenance as family theme; enjoyment-family and basic-mode words. | No appraisal or judgment profile. Positive emotions lack a distinct signal in the cited discussion; the happiness scale was dropped in one study. The function claim is secondary. |
| **Sadness** | Loss or goal failure as family theme; situational control locus and situational attribution; a tendency to rate negative events as more likely and situationally caused; a function involving loss, arousal, comfort, and help. | Certainty is unknown. The central appraisal may be uncontrollability or helplessness rather than circumstance itself. Perspective-taking effects were not tested in Todd et al. |
| **Fear** | Harm or expected goal failure as family theme; low certainty and situational control; pessimistic risk estimates; a bounded finding that incidental anxiety can increase egocentric perspective taking. | Attribution is unknown. Treating anxiety as part of the fear mode is a convention, not a settled equivalence. Perspective-taking evidence concerns laboratory tasks and group averages, not necessarily integral emotion about a real event. |
| **Disgust** | Taste/smell offense as family theme; basic-mode words; a finding that disgust did not increase egocentrism over neutral on a spatial perspective-taking task. | No appraisal profile distinguishing disgust from anger; moral and social disgust need more literature. The cited perspective-taking finding is limited to one task. |
| **Anger** | An agent causing goal loss as family theme; high relative certainty, individual control, other-person attribution, optimistic risk estimates, causal judgment toward people, and no increase in egocentrism over neutral on two spatial tasks. | Certainty carries a caveat; anger is not claimed to always lead to a particular action. |

The app must not turn these group-level or source-bounded findings into a judgment about the user or the user's event. The definitions do not claim which emotion is correct, what the user should do, or whether the app improves outcomes. Emotion blends are common in the source material; the five characters are perspectives, not mutually exclusive diagnoses.

## Sources represented by the module

The source registry in the TypeScript module is authoritative for full citation, verification status, and notes. Its source set includes Ekman (1992); Johnson-Laird and Oatley (1989); Keltner and Ekman (2015); Todd et al. (2015); Ellsworth and Smith (1988); Lerner and Keltner (2001); Keltner, Ellsworth, and Edwards (1993); and the Inside Out Wiki as a secondary source only.

Some source records are marked `fetchedSummary`, not `fullTextRead`. The module notes which claims and source limits require caution. Pending literature is listed separately in `PENDING_SOURCES`; do not use it to fill an evidence gap until the original text has been checked.

## Change control

Do not paraphrase or edit definition claims in this document as a substitute for changing the source module. Any future definition change should update the source record, evidence tier, direct claim sources, version, tests, and this summary together. Keep movement, color, and animation choices in presentation configuration rather than presenting them as psychological evidence.
