// src/main.jsx
import { window, commands, menus, tasks, workspace } from '@mscode/api';
import { serverState, triggerHotReload } from './utils/store.js';
import { readAllSettings, matchesAnyGlob, getLocalIp, openExternalBrowser } from './utils/helpers.js';
import { buildServerScript, writeAndRunServerScript, ensurePython } from './server/pythonEngine.js';
import { BrowserPreviewTab } from './components/PreviewTab.jsx';

// const TAB_TYPE = 'mono-live-server.preview';

export function activate(context) {
    console.log('[mono-live-server] Activating...');
    const TAB_TYPE = `${context.extensionId}.preview`;

    serverState.outputChannel = window.createOutputChannel('Live Server');
    serverState.outputChannel.onDidKill(() => commands.executeCommand('live-server.stop'));

    const previewTabRegistration = window.tabs.registerCustomTab(TAB_TYPE, BrowserPreviewTab);

    serverState.statusBarController = window.statusBar.registerItem({
        id: 'live-server-status', alignment: 'right', priority: 100, label: 'Go Live', icon: 'broadcast', hidden: true,
        onClick: () => commands.executeCommand(serverState.isRunning ? 'live-server.stop' : 'live-server.start'),
    });

    context.subscriptions.push(serverState.statusBarController, previewTabRegistration, serverState.outputChannel);

    const updateStatusBar = () => {
        const settings = readAllSettings();
        if (!settings.enable || !settings.showStatusBarItem) { 
            serverState.statusBarController.update({ hidden: true }); 
            return; 
        }
        const activeTab = window.tabs.activeTab;
        const isHtmlFile = activeTab?.filePath?.toLowerCase().match(/\.(html|htm)$/);

        if (serverState.isRunning) {
            serverState.statusBarController.update({ label: `Port: ${serverState.port}`, icon: 'stop-circle', hidden: false });
        } else if (isHtmlFile) {
            serverState.statusBarController.update({ label: 'Go Live', icon: 'broadcast', hidden: false });
        } else {
            serverState.statusBarController.update({ hidden: true });
        }
    };

    if (workspace.onDidChangeConfiguration) {
        context.subscriptions.push(
            workspace.onDidChangeConfiguration(() => {
                updateStatusBar();
            })
        );
    }

    if (window.tabs.onDidChangeActiveTab) {
        context.subscriptions.push(window.tabs.onDidChangeActiveTab(updateStatusBar));
    }
    
    updateStatusBar();
    setTimeout(updateStatusBar, 1500);

    if (workspace && workspace.onDidSaveTextDocument) {
        context.subscriptions.push(
            workspace.onDidSaveTextDocument((event) => {
                const settings = readAllSettings();
                if (!settings.enable || !serverState.isRunning || !settings.autoRefresh) return;
                const savedPath = event?.document?.filePath || event?.filePath || event?.path || '';
                if (savedPath && matchesAnyGlob(savedPath, settings.ignoreFiles)) return;
                const ext = savedPath.split('.').pop()?.toLowerCase();
                if (savedPath && settings.watchExtensions.length && !settings.watchExtensions.includes(ext)) return;
                const mode = !settings.fullReload && ext === 'css' ? 'css' : 'full';
                setTimeout(() => triggerHotReload(mode), settings.reloadDelay);
            })
        );
    }

    const playMenuDisposer = menus.registerItem('editor/title', {
        id: 'live-server-play-btn', label: 'Live Preview', icon: 'play', order: -1000,
        when: "editorLangId == 'html' || editorLangId == 'htm'",
        onClick: () => commands.executeCommand('live-server.preview'),
    });
    context.subscriptions.push(playMenuDisposer);

    const startCmd = commands.registerCommand('live-server.start', async () => {
        if (serverState.isRunning) return;
        
        const settings = readAllSettings();
        if (!settings.enable) return;

        serverState.port = settings.port === 0 ? Math.floor(1024 + Math.random() * 40000) : settings.port;
        serverState.host = settings.host || '127.0.0.1';

        let cwd = workspace.workspacePath || '';
        if (settings.root) {
            cwd = `${cwd}/${settings.root}`.replace(/\/+/g, '/');
        } else if (!cwd && window.tabs.activeTab?.filePath) {
            cwd = window.tabs.activeTab.filePath.substring(0, window.tabs.activeTab.filePath.lastIndexOf('/'));
        }

        try {
            if (!serverState.isRestarting) {
                serverState.outputChannel.clear();
            }
            serverState.isRestarting = false;
            serverState.isStopping = false;

            // Python: works on native (pkg) and proot Alpine (apk)
            const pyOk = await ensurePython(settings.pythonPath, serverState.outputChannel);
            if (!pyOk) {
                serverState.outputChannel.show();
                serverState.outputChannel.appendLine('[ERROR] Python is not available (pkg install python / apk add python3).');
                window.showErrorMessage('Live Server needs Python. Install failed — see Output panel.');
                return;
            }

            serverState.outputChannel.onDidKill(() => commands.executeCommand('live-server.stop'));

            try {
                await tasks.execute(`pkill -f "server-${serverState.port}.py" 2>/dev/null; pkill -f "python3 -m http.server" 2>/dev/null; true`, '', () => {}, false).result;
                await new Promise(resolve => setTimeout(resolve, 400));
            } catch { /* ignore */ }

            const onExit = ({ exitCode }) => {
                serverState.isRunning = false;
                serverState.task = null;
                updateStatusBar();

                if (serverState.isStopping) {
                    serverState.isStopping = false;
                    return;
                }

                if (exitCode !== 0 && exitCode !== null) {
                    const uptime = Date.now() - serverState.startTime;

                    if (settings.autoRestartOnCrash && uptime > 4000) {
                        serverState.outputChannel.appendLine(`\n[mono-live-server] Crashed (code ${exitCode}), restarting...\n`);
                        serverState.isRestarting = true;
                        commands.executeCommand('live-server.start');
                    } else {
                        serverState.outputChannel.show();
                        serverState.outputChannel.appendLine(`\n[ERROR] Server crashed instantly (Code: ${exitCode}).`);
                        serverState.outputChannel.appendLine(`[INFO] Auto-restart aborted to prevent infinite loop.`);
                        window.showErrorMessage(`Live Server failed to start! Check Output panel.`);
                    }
                }
            };

            if (settings.liteServerMode) {
                const cmd = `cd "${cwd}" && ${settings.pythonPath} -m http.server ${serverState.port} --bind ${serverState.host}`;
                serverState.task = tasks.execute(cmd, '', (data) => serverState.outputChannel.append(data), false);
            } else {
                const script = buildServerScript({
                    host: serverState.host,
                    port: serverState.port,
                    cors: settings.cors,
                    headers: settings.headers,
                    proxy: settings.proxy,
                    https: settings.https,
                    spaFallbackFile: settings.spaFallback ? settings.defaultPage || 'index.html' : '',
                });
                serverState.task = await writeAndRunServerScript(
                    cwd,
                    serverState.port,
                    script,
                    serverState.outputChannel,
                    settings.pythonPath,
                );
            }

            serverState.startTime = Date.now();
            serverState.isRunning = true;
            updateStatusBar();
            serverState.previewBaseUrl = serverState.host;
            
            if (settings.useLocalIp) {
                const lan = await getLocalIp();
                if (lan) serverState.previewBaseUrl = lan;
            }

            if (!settings.donotShowInfoMsg) window.showInformationMessage(`Live Server running on port ${serverState.port}`);
            serverState.task.result.then(onExit);
        } catch (err) {
            console.error('[Live Server] Error:', err);
        }
    });

    const stopCmd = commands.registerCommand('live-server.stop', async () => {
        const settings = readAllSettings();
        
        serverState.isStopping = true;

        if (serverState.task) {
            if (serverState.task.terminate) serverState.task.terminate();
            serverState.task = null;
        }
        
        tasks.execute(`pkill -f "server-${serverState.port}.py"`, '', () => {}, false);
        tasks.execute('pkill -f "python3 -m http.server"', '', () => {}, false);

        serverState.isRunning = false;
        updateStatusBar();
        if (!settings.donotShowInfoMsg) window.showInformationMessage('Live Server stopped.');
    });

    const previewCmd = commands.registerCommand('live-server.preview', async () => {
        const activeTab = window.tabs.activeTab;
        if (!activeTab || !activeTab.filePath) return;

        const settings = readAllSettings();
        if (!serverState.isRunning) await commands.executeCommand('live-server.start');

        let targetFile = settings.defaultPage;
        if (!targetFile) {
            const ext = activeTab.filePath.split('.').pop().toLowerCase();
            if (ext === 'html' || ext === 'htm') {
                let serverRoot = workspace.workspacePath || '';
                if (settings.root) serverRoot = `${serverRoot}/${settings.root}`.replace(/\/+/g, '/');
                else if (!serverRoot && activeTab.filePath) serverRoot = activeTab.filePath.substring(0, activeTab.filePath.lastIndexOf('/'));

                if (serverRoot && activeTab.filePath.startsWith(serverRoot)) {
                    targetFile = activeTab.filePath.substring(serverRoot.length).replace(/^\//, '');
                } else {
                    targetFile = activeTab.filePath.split('/').pop();
                }
            } else {
                targetFile = 'index.html';
            }
        }

        const scheme = settings.https?.enable ? 'https' : 'http';
        const previewUrl = `${scheme}://${serverState.previewBaseUrl}:${serverState.port}/${targetFile}`;

        serverState.previewUrl = previewUrl;

        setTimeout(() => {
            if (settings.previewTarget === 'internal-tab' || settings.previewTarget === 'both') {
                window.tabs.openTab({
                    id: 'mono-live-preview-global-tab', // Static ID ensures only ONE tab exists!
                    title: `Preview: ${targetFile.split('/').pop()}`, 
                    type: TAB_TYPE, 
                    icon: 'browser',
                    props: {
                        url: previewUrl, port: serverState.port, showAddressBar: settings.showAddressBar, showToolbar: settings.showToolbar,
                        consoleForwarding: settings.consoleForwarding,
                    },
                });

                try {
                    globalThis.dispatchEvent(new CustomEvent('live-server-navigate', {
                        detail: { url: previewUrl, port: serverState.port }
                    }));
                } catch (e) {}
            }
            
            if (!settings.noBrowser && (settings.previewTarget === 'external-browser' || settings.previewTarget === 'both')) {
                openExternalBrowser(previewUrl, settings);
            }
        }, 400);
    });

    context.subscriptions.push(startCmd, stopCmd, previewCmd);
}

export function deactivate() {
    if (serverState.task && serverState.task.terminate) {
        serverState.task.terminate();
        serverState.task = null;
    }
    tasks.execute(`pkill -f "server-${serverState.port}.py"`, '', () => {}, false);
    tasks.execute('pkill -f "python3 -m http.server"', '', () => {}, false);
}