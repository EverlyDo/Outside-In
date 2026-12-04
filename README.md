<div align="center">

<img src="docs/screenshots/cover.png" alt="Outside In cover screen: a pixel-art head with the five emotions inside" width="900">

# Outside In

**A multi-agent system for self-distanced emotional reflection**

Write about something that happened and watch five personified emotions talk it over in a shared inner world. Meet your inner characters: Joy, Sadness, Anger, Disgust, and Fear. Listen to their perspectives, step in when they misunderstand you, and reflect on the experience in your own words.

![version](https://img.shields.io/badge/version-0.1.0-f27657) ![platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-8e6bbf) ![stack](https://img.shields.io/badge/Electron%20·%20React%20·%20Pixi.js%20·%20TypeScript-555)

<img src="docs/screenshots/after-ask.png" alt="Joy, Sadness, Anger, Disgust and Fear talking in the inner world, with the conversation log on the right" width="900">

<sub>IST 597 final project · Haeseon (Everly) Do · College of Information Sciences and Technology, The Pennsylvania State University</sub>

</div>

> [!IMPORTANT]
> Outside In is a reflection aid and a research prototype. It does not diagnose, score, treat, or give advice, and its crisis check is a placeholder (see [Limitations](#limitations)).

## What it is

When one emotion takes over, it is hard to notice the others that are also there, or to see how that one emotion is shaping the story you tell yourself about an event. Outside In makes that inner conversation something you can watch from the outside.

- **Five emotion agents.** Joy, Sadness, Anger, Disgust, and Fear each read your event through their own appraisal focus, grounded in appraisal theory.
- **A conversation director.** Every turn, the director decides which emotions are relevant, who speaks next, who they address, and whether they share, respond, ask you something, or pause.
- **You stay in control.** Stop them with **Wait!**, ask any emotion directly, answer or skip their questions, and say whether a reading fits.
- **Your words, last.** The session ends with a reflection you write yourself. No AI summary is shown before you write.

The research question behind it: *How do users explore the relationship between their emotions and their interpretations of personal experiences through interactions with personified emotion agents?*

## What's in the box

<table>
<tr>
<td width="50%"><img src="docs/screenshots/welcome.png" alt="Welcome screen"></td>
<td width="50%"><img src="docs/screenshots/event.png" alt="Event screen"></td>
</tr>
<tr>
<td><b>Enter the inner world.</b> Choose an avatar and read what each of the five emotions pays attention to. Research logging stays off unless you tick the consent box.</td>
<td><b>Event input.</b> You describe a recent experience in one text box. You don't set anything up or pick emotions first.</td>
</tr>
<tr>
<td><img src="docs/screenshots/question.png" alt="Fear asks the user a question"></td>
<td><img src="docs/screenshots/wait.png" alt="Wait! pauses the conversation"></td>
</tr>
<tr>
<td><b>Questions from the emotions.</b> The emotions talk to each other and sometimes ask you something. You can reply, skip, or keep listening.</td>
<td><b>Wait!</b> This pauses the conversation so you can add something the emotions are missing. Lines generated in the background but not yet shown are discarded, so the next lines take your context into account.</td>
</tr>
<tr>
<td><img src="docs/screenshots/after-wait.png" alt="Joy reacts to the added context"></td>
<td><img src="docs/screenshots/ask.png" alt="Ask an Emotion composer"></td>
</tr>
<tr>
<td><b>After you add context.</b> Here Joy reacts to what the user added. An emotion's position in the room shows how relevant it is to the conversation at that moment (observing, listening, speaking, or asking). It does not show how strongly you feel that emotion.</td>
<td><b>Ask an Emotion.</b> You can ask any emotion a question directly, including ones that haven't spoken yet.</td>
</tr>
<tr>
<td><img src="docs/screenshots/reflection.png" alt="Reflection screen"></td>
<td><img src="docs/screenshots/end.png" alt="End screen"></td>
</tr>
<tr>
<td><b>Reflection.</b> You answer three questions in your own words. Your original event is shown alongside, and you can open the full conversation if you want it.</td>
<td><b>End screen.</b> Shows a summary of what you wrote. If you gave consent, you can download the session log as a JSON Lines file.</td>
</tr>
</table>

Also included:

- **Reaction feedback.** Mark any line as *That's how I feel*, *Not quite*, *I hadn't thought of that*, or *That's not how I feel*. A rejected reading is withdrawn, and that emotion steps back.
- **Pause / Resume** and a **Guide** card that explains every control.
- **Researcher tools.** A conditions file sets how many emotions may be active and when questions and the Reflect offer appear. A researcher panel exports the consented log.
- **Offline mode.** A deterministic mock (English and Korean) plays the demo scenario with no API key. The web build runs entirely in the browser.

## How it works

```
 you ──▶ event ──▶ Shared context ──▶ Conversation Director ──▶ Emotion agent ──▶ line on stage
          ▲          (event, history,      decides: relevant emotions,   writes one line with
          │           added context,       speaker, target, action        its own system prompt
          │           endorsed / rejected  (share · respond · ask · pause)
          │           readings, open
          │           questions)                     ▲
          │                                          │ engine rules applied to every decision
          └──── Wait! · Ask an Emotion · Reply / Skip · Reaction feedback ◀── you, at any time
```

Each line on screen costs **two model calls**: one to the director, which returns a structured decision, and one to the chosen emotion, which writes the line from its own prompt and the director's one-sentence intent.

The conversation rules live **in the engine, not only in the prompts**, so they hold whether the decision came from an LLM or the offline mock:

| Rule | Default |
| --- | --- |
| Emotions active at the start | 1 to 3 |
| First question to the user | after 3 lines |
| Longest run without the user | 6 lines, then a question is forced |
| Same emotion in a row | at most 3 lines |
| Repeated line (similarity ≥ 0.6) | turned into a question, or a pause |
| User steps in | unseen and in-flight lines are discarded |
| User rejects a reading | it is recorded, and that emotion acknowledges it and steps back |
| Reflect offered | once, after 10 lines and at least one user input |
| Director call fails | the rule-based director decides that line |

### The five agents

Each agent's prompt is built from four parts: **identity · appraisal · activation · personalization**.

| Agent | Appraisal focus | Potential triggers |
| --- | --- | --- |
| Joy | Goal attainment and progress | Achievement, satisfaction, meaningful progress |
| Sadness | Loss and unmet expectations | Disappointment, separation, unfulfilled hopes |
| Anger | Accountability and perceived offense | Unfairness, disrespect, goal obstruction |
| Disgust | Aversion and rejection | Repulsion, desire to distance oneself |
| Fear | Threat and uncertainty | Anticipated harm, uncertainty, vulnerability |

### Theory

- **Appraisal theory**: emotions arise from how people evaluate a situation against their goals and concerns (Lazarus, 1993; Ellsworth & Smith, 1988).
- **Appraisal Tendency Framework**: an emotion can carry over into later judgments and interpretations (Lerner & Keltner, 2001).
- **Self-distancing**: viewing your experience from an observer's perspective can support reflection (Ayduk & Kross, 2010; Kross et al., 2014).

These map to three design goals: **externalize** (make different emotional interpretations observable), **explore** (let users question, reject, and refine them), and **reflect** (help users see how emotions shape interpretations).

### Stack

Electron 33 · React 18 · Pixi.js 8 (pixel-art inner world) · TypeScript · Vite / electron-vite · Vitest · OpenAI API (`gpt-4o-mini`, strict JSON-schema outputs)

| Where | What |
| --- | --- |
| `src/shared/agents.ts` | Agent and director prompts, `PROMPT_VERSION` |
| `src/main/orchestrator.ts` | Conversation engine and rules |
| `src/main/llm/` | OpenAI provider, offline mock, provider selection |
| `src/main/safety.ts` | Safety check (placeholder) |
| `src/renderer/src/` | Screens, conversation loop, Pixi canvas |
| `src/web/` | In-browser backend for the web demo |

The main process owns API keys, model calls, the orchestrator, and logs. The renderer has no access to keys or files (context isolation on, Node integration off).

## Run it

Requires Node.js and npm.

```sh
git clone https://github.com/EverlyDo/Outside-In.git
cd outside-in
npm install
npm run dev          # Electron app
npm run web:dev      # same app in the browser (offline mock only)
```

**Models.** Set `OPENAI_API_KEY` in your environment to use OpenAI (`OUTSIDE_IN_MODEL` overrides the default `gpt-4o-mini`). API use is billed separately from a ChatGPT subscription, and what you type is sent to OpenAI. If an API key is not provided, the app runs in offline demo mode.

**Checks.**

```sh
npm test             # 39 unit tests, including the demo scenario
npm run typecheck
npm run smoke        # drives the real window end to end
```

`OUTSIDE_IN_SCREENSHOTS=<dir> npm run smoke` saves a PNG of each screen. That is how the screenshots above were made.

**Research use.** Logs are written only when the participant ticks the consent box: one JSON Lines file per session in `<userData>/logs` (or `OUTSIDE_IN_LOG_DIR`). Conditions live in `<userData>/conditions.json` (or `OUTSIDE_IN_CONDITIONS`), and the app refuses to start if the file has unknown or invalid fields.

## What I learned

<!-- Draft from the project history. Rewrite in your own voice. -->

- **Rules belong in code, not only in prompts.** Early on I described the conversation rules (ask the user early, don't let one emotion dominate, don't repeat yourself) in the prompts and hoped the model would follow them. It mostly did, but not reliably. Moving them into an engine that checks every director decision made the behavior predictable, testable, and the same across providers.
- **Splitting "who speaks" from "what they say" helped a lot.** One model playing all five emotions blurred them together. A director that only decides the next move, plus five agents with their own prompts, kept the voices distinct and made each decision visible in the logs.
- **Interruptions are a design problem and an engineering problem.** "Wait!" only feels respectful if the emotions react to what you just said. That meant discarding lines generated in the background and ignoring late responses, on both the renderer side and the engine side.
- **An offline mock is worth building early.** The deterministic mock let me demo, test, and debug the whole flow without API calls or nondeterminism, and it doubles as the fallback when the director call fails.
- **Small wording choices carry the theory.** "Relevance is not intensity" changed how characters move on screen. Letting users reject a reading, and having the emotion step back, is what keeps the system from telling people how they feel.
- **Be honest about what is not done.** The safety check is a stub, and the README, the docs, and the UI all say so instead of implying it works.
- **Research ethics shapes the architecture.** Consent per session, no logging without it, and keys kept in the main process were easier to build in from the start than to add later.

## Limitations

| Limitation | Future direction |
| --- | --- |
| **Individual differences.** Five predefined emotions may oversimplify emotional experience. | Explore flexible, personalized emotion representations. |
| **Agent orchestration.** The director may misjudge which perspectives are relevant. | Evaluate and refine agent selection and participation. |
| **AI influence.** Generated interpretations may shape how users understand their own emotions. | Examine how users accept, reject, or adopt interpretations. |
| **Identification vs. distance.** It is unclear when identifying with a character helps or hurts reflective distance. | Explore when identification supports or hinders distance. |
| **Gamification.** The game-like style must stay engaging without getting in the way of reflection. | Get feedback from classmates and experienced game players. |
| **Limited evaluation.** No user study has been run yet, so there are no claims about effectiveness. | Run an exploratory qualitative study (interaction logs, written reflections, retrospective interviews). |

Technical limitations:

- **Safety.** The crisis check only reacts to the test marker `#crisis-test`. It is **not** a real detector, and the support content has not been chosen or validated.
- **Evidence gaps.** Some appraisal fields for Joy and Disgust are left empty on purpose rather than invented (see [docs/definitions.md](docs/definitions.md)).
- **Variability.** With a real model, agent lines vary from run to run. The offline mock is scripted around one demo scenario, so it is not a stand-in for real use.
- **Latency and cost.** Two model calls per line make the pace depend on the API.
- **Privacy.** With OpenAI enabled, what users type leaves the device. A local-model option is planned but currently falls back to the mock.
- **Prototype UI.** The researcher panel and onboarding have not been tested with intended users.

## Documentation

- [Architecture](docs/architecture.md)
- [Decision log](docs/decisions.md)
- [Emotion definitions and evidence](docs/definitions.md)

## References

- Ayduk, Ö., & Kross, E. (2010). From a distance: Implications of spontaneous self-distancing for adaptive self-reflection. *Journal of Personality and Social Psychology, 98*(5), 809–829. https://doi.org/10.1037/a0019205
- Ellsworth, P. C., & Smith, C. A. (1988). From appraisal to emotion: Differences among unpleasant feelings. *Motivation and Emotion, 12*(3), 271–302. https://doi.org/10.1007/BF00993115
- Kross, E., Bruehlman-Senecal, E., Park, J., Burson, A., Dougherty, A., Shablack, H., Bremner, R., Moser, J., & Ayduk, O. (2014). Self-talk as a regulatory mechanism: How you do it matters. *Journal of Personality and Social Psychology, 106*(2), 304–324. https://doi.org/10.1037/a0035173
- Lazarus, R. S. (1993). From psychological stress to the emotions: A history of changing outlooks. *Annual Review of Psychology, 44*, 1–21. https://doi.org/10.1146/annurev.ps.44.020193.000245
- Lerner, J. S., & Keltner, D. (2001). Fear, anger, and risk. *Journal of Personality and Social Psychology, 81*(1), 146–159. https://doi.org/10.1037/0022-3514.81.1.146

## Acknowledgments

Inspired by Pixar's *Inside Out* (Docter, 2015). All artwork in this repository is original pixel art. No film characters or imagery are used.

## License

<!-- No LICENSE file yet. Add one (for example MIT) and update this section. -->
Not yet licensed.
