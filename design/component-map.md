# Outside In: Component Map (spec v2)

| Component | File | Role |
| --- | --- | --- |
| `CoverScreen`, `PixelHead`, `DreamBackdrop` | `components/CoverScreen.tsx` | Title screen and the shared gradient backdrop |
| `WelcomeScreen` | `components/WelcomeScreen.tsx` | Avatar, the five emotions, consent |
| `EventScreen` | `components/EventScreen.tsx` | Free-text event |
| `InnerSpaceCanvas` | `components/InnerSpaceCanvas.tsx` | Pixi room: positions by `AgentState`, bubbles with tails that point at the speaker, game-style name plates |
| `EmotionRoster`, `QuestionCard`, `ComposerCard`, `ConversationHistory`, `ReactionMenu` | `components/Conversation.tsx` | Conversation controls |
| `ReflectionScreen` | `components/ReflectionScreen.tsx` | Final reflection |
| `EndScreen` | `components/EndScreen.tsx` | Session end |
| `SafetyOverlay` | `components/SafetyOverlay.tsx` | Priority support overlay |
| `ResearcherPanel` | `components/ResearcherPanel.tsx` | Provider, conditions, director reasons, log export |

UI state lives in `state/store.tsx` (`UiState`, `agentStates`, `canAdvance`, `readingMs`). The conversation loop lives in `App.tsx`.
