import { contextBridge, ipcRenderer } from 'electron'

const electronAPI = {
  selectFile: () => ipcRenderer.invoke('select-file'),
  selectOutputFolder: () => ipcRenderer.invoke('select-output-folder'),
  convertPdf: (filePath: string, outputPath: string, format: string) =>
    ipcRenderer.invoke('convert-pdf', filePath, outputPath, format),
  onConversionProgress: (callback: (progress: any) => void) => {
    ipcRenderer.on('conversion-progress', (_, progress) => callback(progress))
  },
  removeConversionProgressListener: () => {
    ipcRenderer.removeAllListeners('conversion-progress')
  }
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

declare global {
  interface Window {
    electronAPI: typeof electronAPI
  }
}