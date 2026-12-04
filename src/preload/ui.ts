// The only way Chinwag's pages reach the main process.
import { contextBridge, ipcRenderer } from 'electron';
import type { UiState } from '../shared/ui';

contextBridge.exposeInMainWorld('chinwag', {
  state: (): Promise<UiState | null> => ipcRenderer.invoke('ui:get'),
  act: (action: object): Promise<{ error?: string }> => ipcRenderer.invoke('ui:act', action),
  preview: (template: string, scheme: string): Promise<string> => ipcRenderer.invoke('ui:preview', template, scheme),
  onState: (listener: (state: UiState) => void): void => {
    ipcRenderer.on('ui:state', (_event, state: UiState) => listener(state));
  },
});
