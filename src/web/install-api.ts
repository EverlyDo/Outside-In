import { createLocalApi } from './local-api';

// Stands in for the Electron preload: must run before the renderer mounts.
window.outsideIn = createLocalApi();
