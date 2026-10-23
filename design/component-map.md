# Outside In: Component Map

This document maps the screens in the user flow to the React/Pixi components outlined in the design specification. It acts as the contract for the stubs that Brain will implement.

## Components

### 1. `OnboardingFlow`
**Role:** Bundles character creation, emotion selection, bubble editing, and preview (Steps 1 & 2).
**State / Props:**
- `props.onComplete`: `(sessionConfig: Session) => void` (Transitions to main app)
- `state.step`: `'character' | 'emotions' | 'bubble_personalization' | 'preview'`
- `state.userName`: `string`
- `state.userAvatar`: `string`
- `state.selectedEmotions`: `string[]` (IDs of selected emotions, minimum 2)
- `state.bubbleTexts`: `Record<string, string>` (Text per emotion)
- `state.neutralSceneId`: `string`

### 2. `InnerSpaceCanvas`
**Role:** Draws the emotion avatars, their movement, and speech bubble animations using Pixi.js (Steps 3-5).
**State / Props:**
- `props.emotions`: `Array<{ id: string, color: string, name: string, movementProfile: MovementProfile }>`
- `props.appState`: `'waiting' | 'reacting' | 'paused' | 'reflection' | 'safety'`
- `props.currentEvent`: `string | null` (The text of the event on the canvas)
- `props.activeUtterances`: `Utterance[]` (Speech bubbles to render above avatars)
- `props.onEmotionClick`: `(emotionId: string) => void` (Triggers targeted intervention)

### 3. `EventComposer`
**Role:** Handles event input and sending (Step 3).
**State / Props:**
- `props.appState`: `'waiting' | 'reacting' | 'paused' | 'reflection' | 'safety'`
- `props.onSubmit`: `(eventText: string) => void`
- `state.text`: `string` (Current input value)

### 4. `DialogueLog`
**Role:** Shows reaction cards and evidence chips (Steps 4-5).
**State / Props:**
- `props.utterances`: `Utterance[]` (List of all spoken lines, including user interventions)
- `props.researcherMode`: `boolean` (Toggles visibility of evidence chips)
- `props.autoAdvance`: `boolean` (If false, shows the 'Next' button)
- `props.onNextTick`: `() => void` (Action for manual advance 'Next' button)

### 5. `InterventionBar`
**Role:** Gathers asking, speaking, and pausing in one row (Step 5).
**State / Props:**
- `props.appState`: `'waiting' | 'reacting' | 'paused' | 'reflection' | 'safety'`
- `props.onSpeakToAll`: `(text: string) => void`
- `props.onAskEmotion`: `(emotionId: string, text: string) => void`
- `props.onTogglePause`: `() => void`
- `props.activeTarget`: `string | null` (If user clicked an avatar in InnerSpaceCanvas)
- `state.inputText`: `string`

### 6. `ReflectionPanel`
**Role:** Shows the three reflection steps in order (Step 6).
**State / Props:**
- `props.viewpointSummary`: `Record<string, string>` (Summaries per emotion)
- `props.onComplete`: `(reflectionData: { thirdPersonSentence: string, keptLine: string }) => void`
- `state.step`: `'viewpoint' | 'third_person' | 'keep_line'`
- `state.thirdPersonSentence`: `string`
- `state.keptLine`: `string`

### 7. `SafetyOverlay`
**Role:** Shows support information over the screen; highest priority (Cross-cutting).
**State / Props:**
- `props.isVisible`: `boolean` (True when appState is 'safety')
- `props.onDismiss`: `() => void` (Closes overlay, returns to previous state)

### 8. `ResearcherPanel`
**Role:** Covers condition settings, evidence chip details, and export tools.
**State / Props:**
- `props.session`: `Session` (Current session config)
- `props.onUpdateCondition`: `(key: keyof Session, value: any) => void`
- `props.onExportLog`: `() => void`
- `state.isOpen`: `boolean`

## Core Types

```typescript
type AppState = 'waiting' | 'reacting' | 'paused' | 'reflection' | 'safety';

interface Session {
  definitionVersion: string;
  personalizationEnabled: boolean;
  maxRounds: number;
  autoAdvance: boolean;
  showEvidenceChips: boolean;
  fixedNeutralSceneId: string | null;
  userName: string;
  userAvatar: string;
}

interface Round {
  eventText: string;
  utterances: Utterance[];
}

interface Utterance {
  id: string;
  speakerId: string; // 'user' or emotion ID
  text: string;
  definitionItem?: string; // Set if researcherMode is true
  definitionVersion?: string; 
}

interface Intervention {
  kind: 'ask_one' | 'speak_all' | 'pause';
  targetEmotionId?: string;
  text?: string;
}

interface MovementProfile {
  speed: number;
  dwellTime: number;
  range: number;
}
```
