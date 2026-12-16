import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type { LauncherApi, LauncherUpdate, PlaytimeEntry, Progress, RunEvent } from '../shared/types';

const api: LauncherApi = {
  appInfo: () => ipcRenderer.invoke('app:info'),
  launcherUpdate: () => ipcRenderer.invoke('launcher:update'),
  checkLauncherUpdate: () => ipcRenderer.invoke('launcher:check'),
  installLauncherUpdate: () => ipcRenderer.invoke('launcher:install'),
  onLauncherUpdate: (cb) => {
    const listener = (_e: IpcRendererEvent, u: LauncherUpdate): void => cb(u);
    ipcRenderer.on('launcher-update', listener);
    return () => ipcRenderer.removeListener('launcher-update', listener);
  },
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (s) => ipcRenderer.invoke('settings:save', s),
  pickFolder: (title, current) => ipcRenderer.invoke('dialog:folder', title, current),
  listBuilds: () => ipcRenderer.invoke('builds:list'),
  checkUpdates: () => ipcRenderer.invoke('builds:check'),
  listReleases: () => ipcRenderer.invoke('releases:list'),
  portWatch: (force) => ipcRenderer.invoke('portwatch:get', force),
  installRelease: (channel, tag, taskId) => ipcRenderer.invoke('releases:install', channel, tag, taskId),
  updateBuild: (id, taskId) => ipcRenderer.invoke('builds:update', id, taskId),
  removeBuild: (id) => ipcRenderer.invoke('builds:remove', id),
  czechInfo: () => ipcRenderer.invoke('czech:info'),
  installCzech: (id) => ipcRenderer.invoke('czech:install', id),
  installCzechAll: () => ipcRenderer.invoke('czech:installAll'),
  disableCzech: (id) => ipcRenderer.invoke('czech:disable', id),
  launch: (id, mode) => ipcRenderer.invoke('game:launch', id, mode),
  stopGame: (id) => ipcRenderer.invoke('game:stop', id),
  sendInput: (id, text) => ipcRenderer.invoke('game:input', id, text),
  runStates: () => ipcRenderer.invoke('game:states'),
  onRun: (cb) => {
    const listener = (_e: IpcRendererEvent, ev: RunEvent): void => cb(ev);
    ipcRenderer.on('run', listener);
    return () => ipcRenderer.removeListener('run', listener);
  },
  openFolder: (dir) => ipcRenderer.invoke('shell:folder', dir),
  openUrl: (url) => ipcRenderer.invoke('shell:url', url),
  copyText: (text) => ipcRenderer.invoke('clipboard:write', text),
  systemInfo: () => ipcRenderer.invoke('system:info'),
  playtime: () => ipcRenderer.invoke('playtime:list'),
  saveInfo: (id) => ipcRenderer.invoke('saves:info', id),
  listBackups: (id) => ipcRenderer.invoke('saves:backups', id),
  backupSaves: (id) => ipcRenderer.invoke('saves:backup', id),
  restoreBackup: (id, backupId) => ipcRenderer.invoke('saves:restore', id, backupId),
  deleteBackup: (id, backupId) => ipcRenderer.invoke('saves:delete', id, backupId),
  transferSaves: (fromId, toId) => ipcRenderer.invoke('saves:transfer', fromId, toId),
  saveFolders: () => ipcRenderer.invoke('saves:folders'),
  savePacks: (refresh) => ipcRenderer.invoke('saves:packs', refresh),
  installSavePack: (name, ids) => ipcRenderer.invoke('saves:installPack', name, ids),
  vodkaSetup: (id) => ipcRenderer.invoke('vodka:setup', id),
  vodkaSave: (id, values) => ipcRenderer.invoke('vodka:save', id, values),
  vodkaRuntimes: (id, components) => ipcRenderer.invoke('vodka:runtimes', id, components),
  vodkaShaders: (id) => ipcRenderer.invoke('vodka:shaders', id),
  prepareShaders: (id) => ipcRenderer.invoke('game:shaders', id),
  shaderStatus: (id) => ipcRenderer.invoke('game:shaderStatus', id),
  pcCheck: () => ipcRenderer.invoke('pc:check'),
  pcFix: (ids) => ipcRenderer.invoke('pc:fix', ids),
  iniSetup: (id) => ipcRenderer.invoke('ini:setup', id),
  iniSave: (id, values) => ipcRenderer.invoke('ini:save', id, values),
  portArt: (repo) => ipcRenderer.invoke('port:art', repo),
  onPlaytime: (cb) => {
    const listener = (_e: IpcRendererEvent, list: PlaytimeEntry[]): void => cb(list);
    ipcRenderer.on('playtime', listener);
    return () => ipcRenderer.removeListener('playtime', listener);
  },
  onProgress: (cb) => {
    const listener = (_e: IpcRendererEvent, p: Progress): void => cb(p);
    ipcRenderer.on('progress', listener);
    return () => ipcRenderer.removeListener('progress', listener);
  },
};

contextBridge.exposeInMainWorld('api', api);
