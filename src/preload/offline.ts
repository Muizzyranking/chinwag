// The offline banner can only ask to retry.
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('offline', {
  retry: (): Promise<boolean> => ipcRenderer.invoke('offline:retry'),
});
