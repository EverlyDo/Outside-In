# Outside In

Outside In is an Electron desktop app for self-distanced reflection. Five emotion perspectives—Joy, Sadness, Fear, Disgust, and Anger—respond to an event the user writes about in one shared inner space. The app is a reflection aid, not a diagnosis or treatment tool.

## Project status

The repository contains an Electron, TypeScript, and React app with a wired reaction engine, provider seam, conditions, local JSON Lines logging, state model, and initial screen components and visual assets. The onboarding and researcher interfaces remain stubs. The current safety check recognizes only a literal test marker; it is not a real crisis detector. Do not use this build as a crisis detector or as a finished reflection tool.

## Run locally

Requires Node.js and npm. From this directory:

```sh
npm install
npm run dev
```

Useful checks:

```sh
npm test
npm run typecheck
npm run build
npm run smoke
```

The Claude provider requires `ANTHROPIC_API_KEY` in the main-process environment. Without it, provider selection uses the offline mock. Do not put keys in renderer code or commit them.

## Documentation

- [Architecture and implementation status](docs/architecture.md)
- [Emotion definitions and evidence](docs/definitions.md)
- [Decision log](docs/decisions.md)
- `design/flow-spec.md` — screen flow and state-machine proposal
- `design/component-map.md` — component contract
- `design/design-system.css` — visual tokens and styles

## Source of truth

`src/shared/emotion-definitions.ts` is authoritative for the fixed emotion claims and prompt construction. Do not rewrite or personalize its claims in other layers. `src/shared/state.ts` is authoritative for the runtime state types and transitions. The design specification is maintained separately from implementation; this README and the architecture document call out where the two differ.

## Reaction engine (main process)

- Provider: `OUTSIDE_IN_PROVIDER=claude|mock|local`. Default is Claude (`claude-opus-5-5`) when `ANTHROPIC_API_KEY` is set in main's environment, otherwise a deterministic mock. `local` is a placeholder seam that falls back to the mock.
- Research log: JSONL, one file per session, in `<userData>/logs` (or `OUTSIDE_IN_LOG_DIR`).
- Conditions: `<userData>/conditions.json` (or `OUTSIDE_IN_CONDITIONS`), written with defaults if missing; unknown or mistyped fields stop the app.
- Crisis check: stub detector that only flags the test marker `#crisis-test` (detection method is an open decision).
