/// <reference types="vite/client" />
import type { OutsideInApi } from '@shared/ipc';

declare global {
  interface Window {
    outsideIn: OutsideInApi;
  }
}

export {};
