# Outside In: Screen Flow (spec v2)

This file replaces the earlier 6-step / 5-state flow. The runtime source of truth is `src/shared/state.ts` and `src/main/orchestrator.ts`; the architecture overview is in `docs/architecture.md`.

1. **Cover**: title, pixel-art head with the inner world, and an *Enter your inner world* button.
2. **Welcome**: "Welcome to your inner world." The user picks an avatar, sees the five emotions with their appraisal focus, and sets the optional research consent. *Start Session*.
3. **Event**: "What's on your mind?" One free-text box. *Enter My Inner World*.
4. **Inner world**:
   - Canvas: emotions move between observing, listening, speaking, asking, and responding (§4.2). Clicking a bubble opens reaction feedback; clicking a character opens Ask.
   - Dock: the emotion roster with states, then *Wait!*, *Ask an Emotion*, *Pause/Resume*, a status line, and *Reflect*. The question card, the Wait!/Ask composer, and the "waiting for you" card open in the dock, so they never cover the canvas.
   - Right panel: conversation history with *React* on every emotion line. The panel can be hidden.
5. **Reflection**: the original experience, the conversation on request, and three questions. *Back to Conversation*, *Save Reflection*, *End Session*.
6. **End**: summary, *Download session log* (with consent), *Start a new session*.

The safety overlay can appear over any screen.
