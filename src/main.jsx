// src/main.jsx
import mscode, { window, commands, menus, workspace } from '@mscode/api';
import { serverState, triggerHotReload } from './utils/store.js';
import { readAllSettings, matchesAnyGlob, getLocalIp, openExternalBrowser } from './utils/helpers.js';
import {
    buildServerScript,
    buildLiteServerCommand,
    writeAndRunServerScript,
    stopLiveServerByPid,
    findAvailablePort,
    ensurePython,
} from './server/pythonEngine.js';
import { BrowserPreviewTab } from './components/PreviewTab.jsx';

const PREVIEW_TAB_ID = 'mono-live-preview-global-tab';

function getActiveBackend() {
    return mscode?.terminalSwitch?.getDefaultBackend?.() ?? 'proot';
}

function getActiveTab() {
    return window.activeTab ?? window.tabs?.activeTab;
}

export function activate(context) {
    console.log('[mono-live-server] Activating...');
    const TAB_TYPE = `${context.extensionId}.preview`;

    serverState.outputChannel = window.createOutputChannel('Live Server');
    serverState.outputChannel.onDidKill?.(() => commands.executeCommand('live-server.stop'));

    const registerCustomTabFn = window.registerCustomTab ?? window.tabs?.registerCustomTab;
    const previewTabRegistration = registerCustomTabFn(TAB_TYPE, BrowserPreviewTab);

    serverState.statusBarController = window.statusBar.registerItem({
        id: 'live-server-status',
        alignment: 'right',
        priority: 100,
        label: 'Go Live',
        icon: 'broadcast',
        hidden: true,
        onClick: () => commands.executeCommand(serverState.isRunning ? 'live-server.stop' : 'live-server.start'),
    });

    context.subscriptions.push(serverState.statusBarController, previewTabRegistration, serverState.outputChannel);

    const updateStatusBar = () => {
        const settings = readAllSettings();
        if (!settings.enable || !settings.showStatusBarItem) {
            serverState.statusBarController.update({ hidden: true });
            return;
        }
        const activeTab = getActiveTab();
        const isHtmlFile = activeTab?.filePath?.toLowerCase().match(/\.(html|htm)$/);

        if (serverState.isRunning) {
            serverState.statusBarController.update({
                label: `Port: ${serverState.port}`,
                icon: 'stop-circle',
                hidden: false,
            });
        } else if (isHtmlFile) {
            serverState.statusBarController.update({
                label: 'Go Live',
                icon: 'broadcast',
                hidden: false,
            });
        } else {
            serverState.statusBarController.update({ hidden: true });
        }
    };

    if (workspace.onDidChangeConfiguration) {
        context.subscriptions.push(
            workspace.onDidChangeConfiguration(() => {
                updateStatusBar();
            }),
        );
    }

    const onDidChangeActiveTabFn = window.onDidChangeActiveTab ?? window.tabs?.onDidChangeActiveTab;
    if (onDidChangeActiveTabFn) {
        context.subscriptions.push(onDidChangeActiveTabFn(updateStatusBar));
    }

    const onDidCloseTabFn = window.onDidCloseTab ?? window.tabs?.onDidCloseTab;
    if (onDidCloseTabFn) {
        context.subscriptions.push(
            onDidCloseTabFn((tabId) => {
                if (tabId === PREVIEW_TAB_ID && serverState.isRunning && !readAllSettings().keepAliveOnTabClose) {
                    void commands.executeCommand('live-server.stop');
                }
            }),
        );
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
            }),
        );
    }

    const playMenuDisposer = menus.registerItem('editor/title', {
        id: 'live-server-play-btn',
        label: 'Live Preview',
        icon: 'play',
        order: -1000,
        when: "editorLangId == 'html' || editorLangId == 'htm'",
        onClick: () => commands.executeCommand('live-server.preview'),
    });
    context.subscriptions.push(playMenuDisposer);

    const attachStopKillHandler = () => {
        serverState.outputChannel.onDidKill?.(() => commands.executeCommand('live-server.stop'));
    };

    const startServer = async (overridePort = null) => {
        if (serverState.isRunning) return;
        if (serverState.startPromise) return serverState.startPromise;

        const settings = readAllSettings();
        if (!settings.enable) return;

        const runStart = (async () => {
            if (typeof overridePort === 'number' && overridePort > 0) {
                serverState.port = overridePort;
            } else {
                serverState.port = settings.port === 0 ? Math.floor(1024 + Math.random() * 40000) : settings.port;
            }
            serverState.host = settings.host || '127.0.0.1';
            serverState.attachedExternal = false;
            const backend = getActiveBackend();

            let cwd = workspace.workspacePath || '';
            if (settings.root) {
                cwd = `${cwd}/${settings.root}`.replace(/\/+/g, '/');
            } else if (!cwd && getActiveTab()?.filePath) {
                const fp = getActiveTab().filePath;
                cwd = fp.substring(0, fp.lastIndexOf('/'));
            }
            if (!cwd) cwd = '/';

            try {
                if (!serverState.isRestarting) {
                    serverState.outputChannel.clear();
                }
                serverState.isRestarting = false;
                serverState.isStopping = false;

                const pyResult = await ensurePython(settings.pythonPath, serverState.outputChannel, backend, {
                    onAfterInstall: attachStopKillHandler,
                });
                const pyOk = typeof pyResult === 'boolean' ? pyResult : Boolean(pyResult?.ok);
                if (!pyOk) {
                    serverState.outputChannel.show();
                    serverState.outputChannel.appendLine('[ERROR] Python is not available (apk add python3 / pkg install python).');
                    if (!pyResult?.handledNotification) {
                        window.showErrorMessage(pyResult?.error || 'Live Server needs Python. Install failed — see Output panel.');
                    }
                    return;
                }

                let outputSnapshot = '';
                let portConflictDetected = false;
                let permissionDenied = false;
                let earlyExitCode = null;
                let resolveReady;

                const readyPromise = new Promise((res) => {
                    resolveReady = res;
                    setTimeout(res, 2200);
                });

                const trackOutput = (chunk) => {
                    const text = String(chunk || '');
                    outputSnapshot = (outputSnapshot + text).slice(-2400);
                    if (
                        text.includes('[mono-live-server] PORT_IN_USE') ||
                        text.includes('Address already in use') ||
                        text.includes('Errno 98') ||
                        text.includes('Errno 48') ||
                        text.includes('Errno 10048')
                    ) {
                        portConflictDetected = true;
                        resolveReady();
                    }
                    if (text.includes('[EACCES]')) {
                        permissionDenied = true;
                        resolveReady();
                    }
                };

                const onExit = ({ exitCode }) => {
                    earlyExitCode = exitCode;
                    serverState.isRunning = false;
                    serverState.task = null;
                    updateStatusBar();
                    resolveReady();

                    if (serverState.isStopping) {
                        serverState.isStopping = false;
                        return;
                    }

                    if (exitCode === 126 || permissionDenied) {
                        return;
                    }

                    if (exitCode === 98 || portConflictDetected) {
                        return;
                    }

                    if (exitCode !== 0 && exitCode !== null) {
                        const uptime = Date.now() - serverState.startTime;

                        if (settings.autoRestartOnCrash && uptime > 4000) {
                            serverState.outputChannel.appendLine(`\n[mono-live-server] Crashed (code ${exitCode}), restarting...\n`);
                            serverState.isRestarting = true;
                            void commands.executeCommand('live-server.start');
                        } else {
                            serverState.outputChannel.show();
                            serverState.outputChannel.appendLine(`\n[ERROR] Server crashed instantly (Code: ${exitCode}).`);
                            serverState.outputChannel.appendLine(`[INFO] Auto-restart aborted to prevent infinite loop.`);
                            window.showErrorMessage('Live Server failed to start! Check Output panel.');
                        }
                    }
                };

                if (settings.liteServerMode) {
                    const cmd = buildLiteServerCommand(cwd, serverState.host, serverState.port, settings.pythonPath);
                    serverState.task = mscode.tasks.execute(
                        cmd,
                        (data) => {
                            serverState.outputChannel.append(data);
                            trackOutput(data);
                            if (String(data).includes('Serving HTTP')) resolveReady();
                        },
                        {
                            cwd,
                            execType: backend,
                            reason: `Start Live Server Lite HTTP server on port ${serverState.port}`,
                            groupKey: 'liveserver.server',
                        },
                    );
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
                        {
                            append: (d) => {
                                serverState.outputChannel.append(d);
                                trackOutput(d);
                            },
                        },
                        settings.pythonPath,
                        backend,
                        resolveReady,
                    );
                }

                serverState.startTime = Date.now();
                serverState.isRunning = true;
                updateStatusBar();
                serverState.previewBaseUrl = serverState.host;

                void serverState.task.result.then(onExit);
                await readyPromise;

                if (earlyExitCode === 126 || permissionDenied) {
                    serverState.isRunning = false;
                    serverState.task = null;
                    updateStatusBar();
                    return;
                }

                if (earlyExitCode === 98 || portConflictDetected) {
                    serverState.isRunning = false;
                    serverState.task = null;
                    updateStatusBar();

                    const busyPort = serverState.port;
                    serverState.outputChannel.appendLine(
                        `[Live Server] Port ${busyPort} is already in use on ${serverState.host}.`,
                    );

                    if (typeof window.showModalDialog === 'function') {
                        const choice = await window.showModalDialog({
                            title: 'Port Already In Use',
                            message: `Port ${busyPort} is already in use (Live Server or another service is already listening on ${serverState.host}:${busyPort}).`,
                            iconName: 'warning',
                            buttons: ['Use Free Port', 'Use Running Port', 'Cancel'],
                        });
                        if (choice === 'Use Free Port') {
                            const nextPort = await findAvailablePort(
                                serverState.host,
                                busyPort + 1,
                                settings.pythonPath,
                                backend,
                            );
                            if (serverState.startPromise === runStart) {
                                serverState.startPromise = null;
                            }
                            return startServer(nextPort);
                        }
                        if (choice === 'Use Running Port') {
                            serverState.isRunning = true;
                            serverState.attachedExternal = true;
                            serverState.port = busyPort;
                            serverState.previewBaseUrl = serverState.host;
                            if (settings.useLocalIp) {
                                const lan = await getLocalIp(backend);
                                if (lan) serverState.previewBaseUrl = lan;
                            }
                            updateStatusBar();
                            if (!settings.donotShowInfoMsg) {
                                window.showInformationMessage(`Live Server attached to running port ${busyPort}`);
                            }
                        }
                    } else {
                        window.showWarningMessage(
                            `Port ${busyPort} is already in use. Stop the existing server or change mono-live-server.port.`,
                        );
                    }
                    return;
                }

                if (serverState.isRunning && settings.useLocalIp) {
                    const lan = await getLocalIp(backend);
                    if (lan) serverState.previewBaseUrl = lan;
                }

                if (!settings.donotShowInfoMsg && serverState.isRunning) {
                    window.showInformationMessage(`Live Server running on port ${serverState.port}`);
                }
            } catch (err) {
                console.error('[Live Server] Error:', err);
            }
        })();

        serverState.startPromise = runStart;
        try {
            await runStart;
        } finally {
            if (serverState.startPromise === runStart) {
                serverState.startPromise = null;
            }
        }
    };

    const startCmd = commands.registerCommand('live-server.start', () => startServer());

    const stopCmd = commands.registerCommand('live-server.stop', async () => {
        const settings = readAllSettings();
        if (settings.confirmBeforeStop && serverState.isRunning && typeof window.showModalDialog === 'function') {
            const choice = await window.showModalDialog({
                title: 'Stop Live Server',
                message: `Stop Live Server on port ${serverState.port}?`,
                iconName: 'stop-circle',
                buttons: ['Stop', 'Cancel'],
            });
            if (choice !== 'Stop') return;
        }

        serverState.isStopping = true;
        const backend = getActiveBackend();
        const hadTask = Boolean(serverState.task);
        const wasAttached = Boolean(serverState.attachedExternal);

        if (serverState.task) {
            if (serverState.task.terminate) serverState.task.terminate();
            serverState.task = null;
        }

        // Only spawn shell cleanup if server was attached/orphaned without an owned task handle;
        // active tasks are terminated cleanly via NativeTerminal.killBackgroundProcess(sessionId).
        if (!hadTask || wasAttached) {
            await stopLiveServerByPid(serverState.port, backend, settings.pythonPath);
        }

        serverState.isRunning = false;
        serverState.attachedExternal = false;
        updateStatusBar();
        if (!settings.donotShowInfoMsg) window.showInformationMessage('Live Server stopped.');
    });

    const previewCmd = commands.registerCommand('live-server.preview', async () => {
        const activeTab = getActiveTab();
        if (!activeTab || !activeTab.filePath) return;

        const settings = readAllSettings();
        if (!serverState.isRunning) await commands.executeCommand('live-server.start');
        if (!serverState.isRunning) return;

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

        if (settings.previewTarget === 'internal-tab' || settings.previewTarget === 'both') {
            const openTabFn = window.openTab ?? window.tabs?.openTab;
            openTabFn({
                id: PREVIEW_TAB_ID,
                title: `Preview: ${targetFile.split('/').pop()}`,
                type: TAB_TYPE,
                icon: 'browser',
                props: {
                    url: previewUrl,
                    port: serverState.port,
                    showAddressBar: settings.showAddressBar,
                    showToolbar: settings.showToolbar,
                    consoleForwarding: settings.consoleForwarding,
                },
            });

            try {
                globalThis.dispatchEvent(new CustomEvent('live-server-navigate', {
                    detail: { url: previewUrl, port: serverState.port },
                }));
            } catch {}
        }

        if (!settings.noBrowser && (settings.previewTarget === 'external-browser' || settings.previewTarget === 'both')) {
            openExternalBrowser(previewUrl, settings);
        }
    });

    context.subscriptions.push(startCmd, stopCmd, previewCmd);
}

export function deactivate() {
    if (serverState.task && serverState.task.terminate) {
        serverState.task.terminate();
        serverState.task = null;
    } else {
        void stopLiveServerByPid(serverState.port, getActiveBackend());
    }
}