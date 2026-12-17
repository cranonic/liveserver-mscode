// src/utils/helpers.js
import { workspace, tasks, window } from '@mscode/api';

export function globToRegExp(glob) {
    let re = '';
    for (let i = 0; i < glob.length; i++) {
        const c = glob[i];
        if (c === '*') {
            if (glob[i + 1] === '*') { re += '.*'; i++; } else { re += '[^/]*'; }
        } else if (c === '?') { re += '[^/]'; } 
        else if ('.+^${}()|[]\\'.includes(c)) { re += `\\${c}`; } 
        else { re += c; }
    }
    return new RegExp(`^${re}$`);
}

export function matchesAnyGlob(filePath, globs = []) {
    const base = filePath.split('/').pop();
    return globs.some((g) => {
        const rx = globToRegExp(g);
        return rx.test(filePath) || rx.test(base);
    });
}

export function jsonToPyLiteral(value) {
    if (value === null || value === undefined) return 'None';
    if (typeof value === 'boolean') return value ? 'True' : 'False';
    if (typeof value === 'number') return String(value);
    if (typeof value === 'string') return JSON.stringify(value);
    if (Array.isArray(value)) return `[${value.map(jsonToPyLiteral).join(', ')}]`;
    if (typeof value === 'object') {
        const body = Object.entries(value).map(([k, v]) => `${JSON.stringify(String(k))}: ${jsonToPyLiteral(v)}`).join(', ');
        return `{${body}}`;
    }
    return 'None';
}

export async function getLocalIp(backend = 'proot') {
    try {
        const cmd = `(python3 -c "import socket; s=socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(('8.8.8.8', 80)); print(s.getsockname()[0]); s.close()" 2>/dev/null || python -c "import socket; s=socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(('8.8.8.8', 80)); print(s.getsockname()[0]); s.close()")`;
        let out = '';
        const t = tasks.execute(cmd, (data) => { out += data; }, {
            cwd: '/',
            execType: backend,
            reason: 'Detect local LAN IP address for Live Server preview URL',
            groupKey: 'liveserver.server',
        });
        await t.result;
        const ip = out.trim().split('\n').pop();
        return ip && /^\d+\.\d+\.\d+\.\d+$/.test(ip) ? ip : null;
    } catch {
        return null;
    }
}

export function readAllSettings() {
    const cfg = workspace.getConfiguration('mono-live-server');
    return {
        enable: cfg.get('enable', true),
        showStatusBarItem: cfg.get('showStatusBarItem', true),
        donotShowInfoMsg: cfg.get('donotShowInfoMsg', false),
        confirmBeforeStop: cfg.get('confirmBeforeStop', false),
        port: cfg.get('port', 3000),
        host: cfg.get('host', '127.0.0.1'),
        useLocalIp: cfg.get('useLocalIp', false),
        https: cfg.get('https', { enable: false, cert: '', key: '', passphrase: '' }),
        cors: cfg.get('cors', false),
        headers: cfg.get('headers', {}),
        proxy: cfg.get('proxy', { enable: false, baseUri: '/api', proxyUri: '' }),
        root: cfg.get('root', ''),
        defaultPage: cfg.get('defaultPage', ''),
        spaFallback: cfg.get('spaFallback', false),
        mount: cfg.get('mount', []),
        ignoreFiles: cfg.get('ignoreFiles', ['.mono/**', 'node_modules/**', '**/*.scss', '**/*.sass']),
        watchExtensions: cfg.get('watchExtensions', ['html', 'htm', 'css', 'js', 'mjs', 'json', 'svg', 'png', 'jpg', 'jpeg', 'gif', 'webp']),
        multiRootWorkspaceName: cfg.get('multiRootWorkspaceName', ''),
        autoRefresh: cfg.get('autoRefresh', true),
        fullReload: cfg.get('fullReload', false),
        reloadDelay: cfg.get('reloadDelay', 100),
        donotVerifyTags: cfg.get('donotVerifyTags', false),
        previewTarget: cfg.get('previewTarget', 'internal-tab'),
        customBrowser: cfg.get('customBrowser', 'system-default'),
        advanceCustomBrowserCmdLine: cfg.get('advanceCustomBrowserCmdLine', ''),
        noBrowser: cfg.get('noBrowser', false),
        showAddressBar: cfg.get('showAddressBar', true),
        showToolbar: cfg.get('showToolbar', true),
        defaultDevice: cfg.get('defaultDevice', 'desktop'),
        defaultZoom: cfg.get('defaultZoom', 100),
        darkModeEmulation: cfg.get('darkModeEmulation', false),
        consoleForwarding: cfg.get('consoleForwarding', true),
        logLevel: cfg.get('logLevel', 'info'),
        liteServerMode: cfg.get('liteServerMode', false),
        keepAliveOnTabClose: cfg.get('keepAliveOnTabClose', true),
        autoRestartOnCrash: cfg.get('autoRestartOnCrash', true),
        pythonPath: cfg.get('pythonPath', 'python3'),
    };
}

const BROWSER_LAUNCH_CMD = {
    chrome: 'google-chrome', 'chrome-incognito': 'google-chrome --incognito', 
    firefox: 'firefox', 'firefox-private': 'firefox --private-window', 'microsoft-edge': 'microsoft-edge',
};

export function openExternalBrowser(url, settings) {
    const cmdLine = settings.advanceCustomBrowserCmdLine || BROWSER_LAUNCH_CMD[settings.customBrowser];
    if (cmdLine) {
        tasks.execute(`${cmdLine} "${url}"`, () => {}, {
            cwd: '/',
            reason: `Open Live Server preview URL in ${settings.customBrowser || 'custom browser'}`,
            groupKey: 'liveserver.server',
        });
    } else if (typeof globalThis.openExternal === 'function') {
        globalThis.openExternal(url);
    } else if (window.browser?.open) {
        void window.browser.open({ url, title: 'Live Preview', id: 'live-server-browser', reuse: 'sameOrigin' });
    } else {
        globalThis.open(url, '_blank', 'noopener,noreferrer');
    }
}