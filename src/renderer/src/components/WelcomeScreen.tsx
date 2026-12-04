/** Step 1: Enter the Inner World (spec §3). Avatar, the five emotions, consent, Start Session. */
import { useState } from "react";
import { AGENTS } from "@shared/agents";
import { EMOTION_IDS } from "@shared/emotion-definitions";
import { AVATARS, USER_AVATARS, colorToken } from "../avatars";
import { DreamBackdrop } from "./CoverScreen";

export function WelcomeScreen({
  onStart,
  onBack,
}: {
  onStart: (userAvatar: string, researchConsent: boolean) => void;
  onBack: () => void;
}) {
  const keys = Object.keys(USER_AVATARS);
  const [avatar, setAvatar] = useState(keys[0] ?? "user1");
  const [consent, setConsent] = useState(false);
  return (
    <main data-component="WelcomeScreen" className="paper-screen">
      <DreamBackdrop />
      <section className="paper">
        <header className="paper-head">
          <h1>Welcome to your inner world.</h1>
          <p>
            Explore how different emotions might interpret the same experience.
            You can listen, ask questions, and step in whenever you want.
          </p>
        </header>
        <div className="paper-body">
          <div>
            <div className="eyebrow" id="avatar-label">
              Choose your avatar
            </div>
            <div
              className="avatar-grid"
              role="radiogroup"
              aria-labelledby="avatar-label"
              style={{ marginTop: 10 }}
            >
              {keys.map((k, i) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={avatar === k}
                  aria-label={`Avatar ${i + 1}`}
                  className="avatar-tile"
                  onClick={() => setAvatar(k)}
                >
                  <img src={USER_AVATARS[k]} alt="" />
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="eyebrow">Who lives here</div>
            <p
              style={{
                margin: "6px 0 12px",
                color: "var(--ink-2)",
                fontSize: 14,
              }}
            >
              All five are always in the room. They step forward when what you
              share is relevant to them, and you decide how strongly any of it
              fits.
            </p>
            <div className="emotion-intro-row">
              {EMOTION_IDS.map((id) => (
                <div
                  key={id}
                  className="emotion-intro"
                  style={{ ["--c" as string]: colorToken(id) }}
                >
                  <img src={AVATARS[id]} alt="" />
                  <span className="name">{AGENTS[id].name}</span>
                  <span className="focus">{AGENTS[id].appraisalFocus}</span>
                  <span className="intro">{AGENTS[id].intro}</span>
                </div>
              ))}
            </div>
          </div>
          <label className="consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              <strong>
                Do you want to save this session for research? (optional)
              </strong>{" "}
              <br />
              Your conversation, inputs, and reflection are kept as a log on
              this device only. If you leave this unchecked, nothing is saved.
            </span>
          </label>
        </div>
        <footer className="paper-foot">
          <button className="btn btn-ghost" onClick={onBack}>
            ← Back
          </button>
          <span className="spacer" />
          <button
            className="btn btn-primary"
            data-action="start"
            onClick={() => onStart(avatar, consent)}
          >
            Start Session
          </button>
        </footer>
      </section>
    </main>
  );
}
