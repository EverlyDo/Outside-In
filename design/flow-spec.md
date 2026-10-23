# Outside In: Screen Flow & State Spec

## 1. The 6-Step Screen Flow

The user progresses through six distinct steps. Steps 1 and 2 occur during initial onboarding, while Steps 3-6 repeat for each event loop.

### Step 1: Character and emotions
**What it shows:**
- A "create your character" section with a name input field and an avatar selection grid.
- A live preview card showing the chosen name and avatar.
- A row of 5 emotion cards (Joy, Sadness, Fear, Disgust, Anger), each with their color, avatar, and a fixed definition line. 
- Selection toggles (all 5 selected by default; minimum 2 required).
- "Next" button to proceed.

### Step 2: Speech bubble (Personalization)
**What it shows:**
- A neutral scene card (e.g., waiting for someone who is late).
- The selected emotion characters standing over the scene, each with an empty speech bubble (max 80 chars).
- Text inputs for the user to write how they would phrase each emotion in this neutral scene.
- A "Preview" button that plays out the scene with the entered text to check tone.
- A "Finish Setup" button to enter the main app.

### Step 3: Event input
**What it shows:**
- The Main Screen layout: Inner Space Canvas (center), Dialogue Log (right), Event Composer (bottom).
- A free-text input area prompting the user to write a recent event ("describe what happened, do not interpret it").
- An action button to submit the event to the canvas.

### Step 4: Emotion reaction
**What it shows:**
- The submitted event appears as a card in the Inner Space Canvas.
- Emotion characters move within the space (based on fixed movement profiles).
- Reactions appear in **staged moments**: bubbles pop up above characters, and the text simultaneously appears in the Dialogue Log on the right.
- A "Next" button controls the pacing, allowing the user to manually advance to the next reaction moment. (Turning the automatic into the slow).

### Step 5: User intervention
**What it shows:**
- The Intervention Bar active at the bottom.
- Options to:
  - **Ask one emotion:** Click an avatar to direct a question exclusively to them.
  - **Speak to all:** Type a sentence to prompt a reaction from all emotions.
  - **Pause and look:** Stop all movement and scroll through the Dialogue Log.
- User lines appear in the Dialogue Log under their chosen name.

### Step 6: Distancing reflection
**What it shows:**
- After a round ends, a Reflection Panel overlays the main content.
- Displays three items in order:
  1. **Viewpoint summary:** One line per emotion on how they read the event.
  2. **Third-person sentence:** A prompt to rewrite the event as a single sentence using a name/role instead of "I".
  3. **Line to keep:** An optional input for one sentence about a viewpoint to take away.

---

## 2. Safety Check (Cross-Cutting)
**Behavior:**
- The safety check is evaluated at every text entry/exit point (user inputs, emotion reactions).
- If a crisis signal is detected, **all movement and reactions stop immediately**.
- The `SafetyOverlay` takes priority and covers the screen with support information.
- The user cannot continue or dismiss the overlay until it is explicitly acknowledged/closed.
- It is active across all 6 steps.

---

## 3. The 5-State Machine

The application is governed by a 5-state machine.

1. **`waiting`**: The system is idle, waiting for user input (e.g., writing an event or an intervention).
2. **`reacting`**: The event has been submitted, emotions are moving and generating reactions. Paused between staged moments waiting for "Next".
3. **`paused`**: User has explicitly hit pause. Movement and generation stop so the user can review the log.
4. **`reflection`**: The round has ended, and the distancing reflection panel is active.
5. **`safety`**: A crisis signal was detected. Execution halts. **Note: `safety` can be entered from ANY of the other states.**

### State Transitions:
- `waiting` -> submit event/intervention -> `reacting`
- `reacting` -> round ends -> `reflection`
- `reacting` -> user hits pause -> `paused`
- `paused` -> user resumes -> `reacting`
- `reflection` -> completed reflection -> `waiting`
- `*` (Any State) -> crisis detected -> `safety`
- `safety` -> user closes overlay -> return to previous state (or `waiting`)
