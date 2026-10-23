import { contextBridge, ipcRenderer } from 'electron';
import { IPC, type OutsideInApi } from '@shared/ipc';

const api: OutsideInApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC.getAppInfo),
  getDefinitions: () => ipcRenderer.invoke(IPC.getDefinitions),
  getConditions: () => ipcRenderer.invoke(IPC.getConditions),
  checkText: (point, text) => ipcRenderer.invoke(IPC.checkText, point, text),
  startSession: (draft) => ipcRenderer.invoke(IPC.startSession, draft),
  submitEvent: (text) => ipcRenderer.invoke(IPC.submitEvent, text),
  nextMoment: () => ipcRenderer.invoke(IPC.nextMoment),
  intervene: (req) => ipcRenderer.invoke(IPC.intervene, req),
  submitReflection: (reflection) => ipcRenderer.invoke(IPC.submitReflection, reflection),
  closeSafety: () => ipcRenderer.invoke(IPC.closeSafety),
};

contextBridge.exposeInMainWorld('outsideIn', api);
