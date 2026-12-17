// src/utils/store.js
export const serverState = {
    task: null,
    isRunning: false,
    attachedExternal: false,
    startPromise: null,
    isRestarting: false,
    isStopping: false,
    startTime: 0,
    port: 3000,
    host: '127.0.0.1',
    previewBaseUrl: 'localhost',
    previewUrl: '',
    outputChannel: null,
    statusBarController: null
};

// ─── HOT RELOAD EVENT BUS ───
export const refreshSubscribers = new Set();
export const triggerHotReload = (mode = 'full') => {
    refreshSubscribers.forEach(callback => callback(mode));
};
