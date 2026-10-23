import { contextBridge, ipcRenderer } from 'electron';
import { IPC, type OutsideInApi } from '@shared/ipc';

const api: OutsideInApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC.getAppInfo),
  getDefinitions: () => ipcRenderer.invoke(IPC.getDefinitions),
  checkText: (point, text) => ipcRenderer.invoke(IPC.checkText, point, text),
};

contextBridge.exposeInMainWorld('outsideIn', api);
