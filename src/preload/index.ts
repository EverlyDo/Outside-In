import { contextBridge, ipcRenderer } from 'electron';
import { IPC, type OutsideInApi } from '@shared/ipc';

const api: OutsideInApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC.getAppInfo),
  startSession: (draft) => ipcRenderer.invoke(IPC.startSession, draft),
  submitEvent: (text) => ipcRenderer.invoke(IPC.submitEvent, text),
  step: () => ipcRenderer.invoke(IPC.step),
  intervene: (req) => ipcRenderer.invoke(IPC.intervene, req),
  answer: (req) => ipcRenderer.invoke(IPC.answer, req),
  skipQuestion: (req) => ipcRenderer.invoke(IPC.skipQuestion, req),
  askEmotion: (req) => ipcRenderer.invoke(IPC.askEmotion, req),
  feedback: (req) => ipcRenderer.invoke(IPC.feedback, req),
  setPaused: (paused) => ipcRenderer.invoke(IPC.setPaused, paused),
  setReflecting: (open) => ipcRenderer.invoke(IPC.setReflecting, open),
  saveReflection: (r) => ipcRenderer.invoke(IPC.saveReflection, r),
  endSession: () => ipcRenderer.invoke(IPC.endSession),
  closeSafety: () => ipcRenderer.invoke(IPC.closeSafety),
  exportLog: () => ipcRenderer.invoke(IPC.exportLog),
};

contextBridge.exposeInMainWorld('outsideIn', api);
