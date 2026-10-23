# Outside In

Electron + TypeScript + React + Pixi.js. Five emotion perspectives react to a written event in one shared inner space.

## Run

```sh
npm install
npm run dev        # opens the app window (hot reload)
npm test           # assertNoWeakClaims, state machine, component stubs
npm run smoke      # builds, opens the window, checks stubs mount, quits
```

## Layout

- `src/main/` — main process. Owns keys, models and files. IPC handlers; startup assert on `assertNoWeakClaims()`.
- `src/preload/` — exposes the typed API as `window.outsideIn` (contextIsolation on, no node in renderer).
- `src/shared/emotion-definitions.ts` — fixed definition layer v1.2.0, copied verbatim. Do not edit its claims.
- `src/shared/state.ts` — Session, Round, Utterance, Intervention; 5-state machine (`safety` reachable from any state).
- `src/shared/movement-profiles.ts` — movement config, kept apart from definitions.
- `src/shared/ipc.ts` — IPC channel names and the `OutsideInApi` contract.
- `src/renderer/` — React UI; `components/` holds the 8 stubs from the design doc.
