<div align="center">

<img src="docs/screenshots/cover.png" alt="Outside In cover screen: a pixel-art head with the five emotions inside" width="900">

# Outside In

**A multi-agent system for self-distanced emotional reflection**

Write about something that happened and watch five personified emotions talk it over in a shared inner world. Meet Joy, Sadness, Anger, Disgust, and Fear. Listen to their perspectives, step in when they misunderstand you, and reflect on the experience in your own words.

![version](https://img.shields.io/badge/version-0.1.0-f27657) ![platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-8e6bbf) ![stack](https://img.shields.io/badge/Electron%20·%20React%20·%20Pixi.js%20·%20TypeScript-555)

<img src="docs/screenshots/after-ask.png" alt="Joy, Sadness, Anger, Disgust and Fear talking in the inner world, with the conversation log on the right" width="900">

<sub>IST 597 final project · Haeseon (Everly) Do · College of Information Sciences and Technology, The Pennsylvania State University</sub>

</div>

> [!IMPORTANT]
> Outside In is a research prototype designed for emotional self-reflection. It is not intended for clinical assessment, diagnosis, treatment, or crisis support. The current crisis detection feature is a placeholder (see [Limitations](#limitations-and-future-work)).

## Motivation

The idea for Outside In came from my own experience. When I feel overwhelmed by a particular emotion, especially fear, I often find it difficult to recognize what else I am feeling or how that emotion is influencing my interpretation of a situation.

Watching Pixar's _Inside Out_ made me wonder what it would be like to observe my own emotions talking to one another. Could seeing them as separate characters help me recognize feelings I had overlooked and understand how they shaped my interpretation of an experience?

I developed Outside In to explore this question.

## How it works

- **Five emotion agents.** Joy, Sadness, Anger, Disgust, and Fear interpret the same experience from different emotional perspectives informed by appraisal theory.
- **Conversation director.** At each turn, the director determines which emotions are relevant, who speaks next, and whether to respond to another emotion, ask the user a question, or pause.
- **User interaction.** Users can interrupt the conversation with _Wait!_, ask individual emotions questions, respond to or skip questions, and indicate whether an interpretation fits their experience.
- **Final reflection.** Users revisit their original experience and write their own reflection without seeing an AI-generated summary beforehand.

## Research question

> How do users explore the relationship between their emotions and their interpretations of personal experiences through interactions with personified emotion agents?

## Walkthrough

<table>
<tr>
<td width="50%"><img src="docs/screenshots/welcome.png" alt="Welcome screen"></td>
<td width="50%"><img src="docs/screenshots/event.png" alt="Event screen"></td>
</tr>
<tr>
<td><b>Welcome screen.</b> Choose an avatar and learn what each emotion focuses on. Research logging is disabled by default and requires consent.</td>
<td><b>Event input.</b> Describe a recent experience you would like to reflect on in your own words.</td>
</tr>
<tr>
<td><img src="docs/screenshots/question.png" alt="Fear asks the user a question"></td>
<td><img src="docs/screenshots/wait.png" alt="Wait! pauses the conversation"></td>
</tr>
<tr>
<td><b>Agent questions.</b> The emotions talk to one another and occasionally ask you questions. You can reply, skip, or continue listening.</td>
<td><b>Wait!</b> Pause the conversation to add context or correct a misunderstanding. The system discards any responses that have already been generated but have yet to appear on screen.</td>
</tr>
<tr>
<td><img src="docs/screenshots/after-wait.png" alt="Joy reacts to the added context"></td>
<td><img src="docs/screenshots/ask.png" alt="Ask an Emotion composer"></td>
</tr>
<tr>
<td><b>Dynamic participation.</b> Joy responds to the additional context provided by the user. Each emotion's position reflects its current role in the conversation. Users decide for themselves how strongly they feel each emotion.</td>
<td><b>Ask an Emotion.</b> Direct a question to any emotion, including those that have yet to participate.</td>
</tr>
<tr>
<td><img src="docs/screenshots/reflection.png" alt="Reflection screen"></td>
<td><img src="docs/screenshots/end.png" alt="End screen"></td>
</tr>
<tr>
<td><b>Reflection.</b> Revisit your original experience and conversation, then respond to three reflection questions in your own words.</td>
<td><b>End screen.</b> Review your reflection and download the session log if you opted into research logging.</td>
</tr>
</table>

### Additional features

- **Reaction feedback.** Mark any line as _That's how I feel_, _Not quite_, _I hadn't thought of that_, or _That's not how I feel_. A rejected interpretation is withdrawn, and that emotion steps back.
- **Pause / Resume** and a **Guide** card that explains every control.
- **Researcher tools.** A conditions file sets how many emotions may be active and when questions and the Reflect offer appear. Researchers can export session logs from participants who have provided consent.
- **Offline mode.** A deterministic mock (English and Korean) plays the demo scenario with no API key. The web build runs entirely in the browser.

## System architecture

```
 you ──▶ event ──▶ Shared context ──▶ Conversation Director ──▶ Emotion agent ──▶ line on stage
          ▲          (event, history,      decides: relevant emotions,   writes one line with
          │           added context,       speaker, target, action        its own system prompt
          │           endorsed / rejected  (share · respond · ask · pause)
          │           interpretations,
          │           open questions)                ▲
          │                                          │ engine rules applied to every decision
          └──── Wait! · Ask an Emotion · Reply / Skip · Reaction feedback ◀── you, at any time
```

In OpenAI mode, generating an agent response typically requires two model calls. The conversation director first determines the next speaker, recipient, and action. The selected emotion agent then generates a response using its own system prompt and the director's instructions.

The conversation engine enforces the following rules across both the LLM and offline modes.

| Rule                                 | Default                                                               |
| ------------------------------------ | --------------------------------------------------------------------- |
| Emotions active at the start         | 1 to 3                                                                |
| First question to the user           | after 2 lines                                                         |
| Maximum turns without user input     | 4 lines, then a question is forced                                    |
| Consecutive turns per emotion        | at most 3 lines                                                       |
| Repeated response (similarity ≥ 0.6) | turned into a question, or a pause                                    |
| User intervention                    | unseen and in-flight lines are discarded                              |
| Rejected interpretation              | it is recorded, and that emotion acknowledges it and steps back       |
| Reflection prompt                    | offered once, after 10 lines and at least one user input              |
| Director fallback                    | if the director call fails, the rule-based director decides that line |

## Emotion agents and theoretical foundations

Each emotion agent represents a possible interpretation of the user's experience. Its system prompt specifies four components: identity, appraisal, activation conditions, and personalization.

| Agent   | Appraisal focus                      | Potential triggers                             |
| ------- | ------------------------------------ | ---------------------------------------------- |
| Joy     | Goal attainment and progress         | Achievement, satisfaction, meaningful progress |
| Sadness | Loss and unmet expectations          | Disappointment, separation, unfulfilled hopes  |
| Anger   | Accountability and perceived offense | Unfairness, disrespect, goal obstruction       |
| Disgust | Aversion and rejection               | Repulsion, desire to distance oneself          |
| Fear    | Threat and uncertainty               | Anticipated harm, uncertainty, vulnerability   |

- **Appraisal theory.** Emotions arise from how individuals evaluate events in relation to their goals and concerns (Ellsworth & Smith, 1988a, 1988b; Lazarus, 1993). The distinction between Disgust and Anger also draws on Molho et al. (2017).
- **Appraisal Tendency Framework.** Specific emotions can influence subsequent judgments and interpretations (Lerner & Keltner, 2001).
- **Self-distancing.** Reflecting on an experience from an observer's perspective can help individuals reconsider its meaning (Ayduk & Kross, 2010; Kross et al., 2014).

These theories informed the design of the emotion agents and the interaction between users and agents. Outside In allows users to observe different interpretations of the same experience, question or revise those interpretations, and reflect on how their emotions may have shaped their judgments.

### Related work

- **Moodialogue** turns a user's emotions into personified conversational agents that the user talks with (Jang et al., 2026).
- **InnerPond** uses dialogue among multiple AI agents that represent internal perspectives to support introspection (Jeon et al., 2026).

## Tech stack

Electron 33 · React 18 · Pixi.js 8 (pixel-art inner world) · TypeScript · Vite / electron-vite · Vitest · OpenAI API (`gpt-4o-mini`, strict JSON-schema outputs)

| File                       | Description                                       |
| -------------------------- | ------------------------------------------------- |
| `src/shared/agents.ts`     | Agent and director prompts, `PROMPT_VERSION`      |
| `src/main/orchestrator.ts` | Conversation engine and rules                     |
| `src/main/llm/`            | OpenAI provider, offline mock, provider selection |
| `src/main/safety.ts`       | Safety check (placeholder)                        |
| `src/renderer/src/`        | Screens, conversation loop, Pixi canvas           |
| `src/web/`                 | In-browser backend for the web demo               |

The main process owns API keys, model calls, the orchestrator, and logs. The renderer has no access to keys or files (context isolation on, Node integration off).

## Getting started

Requires Node.js and npm.

```sh
git clone https://github.com/EverlyDo/Outside-In.git
cd Outside-In
npm install
npm run dev          # Electron app
npm run web:dev      # same app in the browser (offline mock only)
```

### Model configuration

Set `OPENAI_API_KEY` in your environment to enable OpenAI-powered conversations. The default model is `gpt-4o-mini`, which can be changed using `OUTSIDE_IN_MODEL`.

If an API key is not provided, the app runs in offline demo mode.

OpenAI API usage is billed separately from ChatGPT subscriptions. When using the API, user input is sent to OpenAI.

### Testing

```sh
npm test             # 39 unit tests, including the demo scenario
npm run typecheck
npm run smoke        # drives the real window end to end
```

`OUTSIDE_IN_SCREENSHOTS=<dir> npm run smoke` saves a PNG of each screen. That is how the screenshots above were made.

### Research configuration

Logs are written only when the participant gives consent at the start of a session: one JSON Lines file per session in `<userData>/logs` (or `OUTSIDE_IN_LOG_DIR`). Without consent, nothing is written to disk. Conditions live in `<userData>/conditions.json` (or `OUTSIDE_IN_CONDITIONS`), and the app refuses to start if the file has unknown or invalid fields.

## What I learned

**Managing the conversation**

Initially, I included most of the conversation rules in the system prompts. For example, I instructed the agents to ask users questions early in the conversation, avoid repeating themselves, and give other emotions opportunities to speak. However, the model did not consistently follow these instructions. I eventually moved these rules into the conversation engine, where I could test and adjust them directly.

**Differentiating emotional perspectives**

When I used a single model call to generate dialogue for all five emotions, the characters often sounded similar. Introducing a conversation director and separate prompts for each emotion helped distinguish their perspectives. It also made it easier to trace why a particular emotion was selected to speak.

**Handling user interventions**

One challenge was making the conversation respond immediately when users pressed _Wait!_. Some responses had already been generated in the background, so I had to discard pending responses and handle late API responses to prevent the conversation from continuing with outdated information.

**Representing emotions**

I spent a lot of time thinking about what the characters' positions should represent. Having an emotion move toward the center could imply that the user was feeling that emotion more strongly. I decided to use position to represent relevance to the conversation and let users decide whether an interpretation fits their experience.

**Designing for engagement**

I don't play many games, so figuring out how to make the interaction engaging while keeping the focus on self-reflection was particularly challenging. I'd like to explore this further with feedback from classmates who enjoy gaming and people with experience in game design.

## Limitations and future work

| Limitation                                                                                                                      | Future direction                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Individual differences.** Five predefined emotions may oversimplify emotional experience.                                     | Explore flexible, personalized emotion representations.                                                 |
| **Agent orchestration.** The director may misjudge which perspectives are relevant.                                             | Evaluate and refine agent selection and participation.                                                  |
| **AI influence.** Generated interpretations may shape how users understand their own emotions.                                  | Examine how users accept, reject, or adopt interpretations.                                             |
| **Identification and self-distancing.** It is unclear when identifying with a character facilitates or hinders self-distancing. | Examine how users experience identification and psychological distance during interactions.             |
| **Gamification.** It remains unclear which game elements support or distract from reflection.                                   | Get feedback from classmates and experienced game players.                                              |
| **Limited evaluation.** The prototype has yet to be evaluated with users.                                                       | Run an exploratory qualitative study (interaction logs, written reflections, retrospective interviews). |

Technical limitations:

- **Safety.** The crisis check only reacts to the test marker `#crisis-test`. It is **not** a real detector, and the support content has not been chosen or validated.
- **Evidence gaps.** Some appraisal dimensions for Joy and Disgust remain unspecified. See [docs/definitions.md](docs/definitions.md) for the theoretical rationale and current limitations of each emotion profile.
- **Variability.** Responses generated by the language model may vary across sessions. The offline demo uses a predefined scenario with scripted responses.
- **Latency and cost.** Generating each response typically requires two model calls, which adds latency and API costs.
- **Privacy.** With OpenAI enabled, user input is transmitted to OpenAI. A local-model option is planned but currently falls back to the mock.
- **Prototype UI.** The researcher panel and onboarding have not been tested with intended users.

## Documentation

- [Architecture](docs/architecture.md)
- [Decision log](docs/decisions.md)
- [Emotion definitions and evidence](docs/definitions.md)

## References

- Ayduk, Ö., & Kross, E. (2010). From a distance: Implications of spontaneous self-distancing for adaptive self-reflection. _Journal of Personality and Social Psychology, 98_(5), 809–829. https://doi.org/10.1037/a0019205
- Ellsworth, P. C., & Smith, C. A. (1988a). From appraisal to emotion: Differences among unpleasant feelings. _Motivation and Emotion, 12_(3), 271–302. https://doi.org/10.1007/BF00993115
- Ellsworth, P. C., & Smith, C. A. (1988b). Shades of joy: Patterns of appraisal differentiating pleasant emotions. _Cognition and Emotion, 2_(4), 301–331. https://doi.org/10.1080/02699938808412702
- Jang, S., Kim, S., Bae, G., & Hong, H. (2026). Moodialogue: Transforming emotions into personified, conversational agents. In _Proceedings of the 2026 CHI Conference on Human Factors in Computing Systems_ (pp. 1–16). ACM. https://doi.org/10.1145/3772318.3790807
- Jeon, H., Ahn, D., Pang, S., Choi, Y., Yoon, S., Lee, J., Kim, E., & Lim, H. (2026). InnerPond: Fostering inter-self dialogue with a multi-agent approach for introspection. In _Proceedings of the 2026 CHI Conference on Human Factors in Computing Systems_ (pp. 1–25). ACM. https://doi.org/10.1145/3772318.3791248
- Kross, E., Bruehlman-Senecal, E., Park, J., Burson, A., Dougherty, A., Shablack, H., Bremner, R., Moser, J., & Ayduk, O. (2014). Self-talk as a regulatory mechanism: How you do it matters. _Journal of Personality and Social Psychology, 106_(2), 304–324. https://doi.org/10.1037/a0035173
- Lazarus, R. S. (1993). From psychological stress to the emotions: A history of changing outlooks. _Annual Review of Psychology, 44_, 1–21. https://doi.org/10.1146/annurev.ps.44.020193.000245
- Lerner, J. S., & Keltner, D. (2001). Fear, anger, and risk. _Journal of Personality and Social Psychology, 81_(1), 146–159. https://doi.org/10.1037/0022-3514.81.1.146
- Molho, C., Tybur, J. M., Güler, E., Balliet, D., & Hofmann, W. (2017). Disgust and anger relate to different aggressive responses to moral violations. _Psychological Science, 28_(5), 609–619. https://doi.org/10.1177/0956797617692000

## Acknowledgments

Inspired by Pixar's _Inside Out_ (Docter, 2015). All artwork in this repository is original pixel art. No film characters or imagery are used.

The game-like interface style was inspired by [Munder Difflin](https://github.com/HarnessMD/munder-difflin).

## License

Not yet licensed.
