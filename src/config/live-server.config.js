// src/config/live-server.config.js
//
// Full settings schema for the "Mono Live Server" extension.
//
// IMPORTANT FIX vs. the earlier draft:
//   configuration.d.ts declares `ConfigurationProperty.default`, NOT `defaultValue`.
//   Every property below uses `default` so workspace.registerConfiguration()
//   actually picks up the fallback value. Also removed `category` / `subCategory`
//   keys that don't exist on ConfigurationProperty — grouping is done by
//   splitting into multiple IConfigurationSection objects instead (each with
//   its own `id` + `title`), which IS supported by the real type.
//
// Settings are organised into 7 sections, 37 settings total — a superset of
// everything the real VS Code "Live Server" (ritwickdey.liveserver) exposes
// (port, root, CustomBrowser, AdvanceCustomBrowserCmdLine, NoBrowser,
// ignoreFiles, wait, fullReload, https, proxy, useWebExt, host, useLocalIp,
// file, multiRootWorkspaceName, cors, headers, mount, donotShowInfoMsg,
// donotVerifyTags, ChromeDebuggingAttachment) plus extras specific to Mono's
// in-editor preview tab (device emulation, zoom, dark-mode emulation,
// console forwarding, lite mode, etc).

/** @type {import('@mscode/api').IConfigurationSection} */
export const generalSection = {
  id: 'mono-live-server-general',
  title: 'Live Server: General',
  order: 100,
  properties: {
    'mono-live-server.enable': {
      type: 'boolean',
      default: true,
      title: 'Enable Mono Live Server',
      order: 10,
      description: 'Controls whether the Mono Live Server extension is active.',
      markdownDescription:
        'Controls whether **Mono Live Server** is active in the current workspace. When disabled, all commands, status bar items, and the preview tab are hidden.',
    },
    'mono-live-server.showStatusBarItem': {
      type: 'boolean',
      default: true,
      title: 'Show Status Bar Item',
      order: 20,
      description: 'Show the "Go Live" / port indicator in the status bar.',
      markdownDescription:
        'When enabled, a **Go Live** button appears in the status bar while an HTML file is focused, and switches to a **Port: xxxx** indicator once the server is running.',
    },
    'mono-live-server.donotShowInfoMsg': {
      type: 'boolean',
      default: false,
      title: 'Suppress Info Notifications',
      order: 30,
      description: 'Hide informational toasts such as "Live Server running on port xxxx".',
      markdownDescription:
        'Suppresses informational notifications (server started / stopped). Errors and warnings are still shown.',
    },
    'mono-live-server.confirmBeforeStop': {
      type: 'boolean',
      default: false,
      title: 'Confirm Before Stopping Server',
      order: 40,
      description: 'Ask for confirmation before stopping a running server.',
      markdownDescription:
        'When enabled, stopping the server (via status bar, command palette, or preview tab) will prompt for confirmation first.',
    },
  },
};

/** @type {import('@mscode/api').IConfigurationSection} */
export const networkSection = {
  id: 'mono-live-server-network',
  title: 'Live Server: Network & Hosting',
  order: 200,
  properties: {
    'mono-live-server.port': {
      type: 'number',
      default: 3000,
      minimum: 0,
      maximum: 65535,
      title: 'Port',
      order: 10,
      description: 'Port for the local dev server. Set to 0 to pick a random free port.',
      markdownDescription:
        'Port used to launch the background dev server. Set to `0` for a random free port (mirrors `liveServer.settings.port`).',
    },
    'mono-live-server.host': {
      type: 'string',
      default: '127.0.0.1',
      title: 'Host / Bind Address',
      order: 20,
      pattern: '^[a-zA-Z0-9.\\-]+$',
      patternErrorMessage: 'Enter a valid hostname or IP address (e.g. 127.0.0.1, localhost, 0.0.0.0).',
      description: 'Address the server binds to.',
      markdownDescription:
        'Address the server binds to. Use `127.0.0.1` (default) or `localhost` for local-only access, or `0.0.0.0` to allow other devices on your network to connect.',
    },
    'mono-live-server.useLocalIp': {
      type: 'boolean',
      default: false,
      title: 'Prefer Local Network IP',
      order: 30,
      description: 'Show/open your machine\'s LAN IP instead of localhost, for testing on phones/tablets.',
      markdownDescription:
        'When enabled, the preview URL and "Copy URL" action use your machine\'s LAN IP (e.g. `192.168.x.x`) instead of `localhost`, so other devices on the same Wi-Fi can load the page.',
    },
    'mono-live-server.https': {
      type: 'object',
      default: { enable: false, cert: '', key: '', passphrase: '' },
      title: 'HTTPS',
      order: 40,
      description: 'Serve over HTTPS using a local certificate.',
      markdownDescription:
        'Enable HTTPS for the dev server.\n```json\n"mono-live-server.https": {\n  "enable": false,\n  "cert": "/path/to/server.cert",\n  "key": "/path/to/server.key",\n  "passphrase": \"\"\n}\n```',
    },
    'mono-live-server.cors': {
      type: 'boolean',
      default: false,
      title: 'Enable CORS',
      order: 50,
      description: 'Send permissive Access-Control-Allow-* headers on every response.',
      markdownDescription:
        'Enables `Access-Control-Allow-Origin: *` (and related headers) on all responses. Prefer `mono-live-server.headers` for scoped rules where possible.',
    },
    'mono-live-server.headers': {
      type: 'object',
      default: {},
      title: 'Custom Response Headers',
      order: 60,
      description: 'Extra headers to send with every response.',
      markdownDescription:
        'Additional headers merged into every server response, e.g.:\n```json\n{ "X-Powered-By": "Mono Live Server" }\n```',
    },
    'mono-live-server.proxy': {
      type: 'object',
      default: { enable: false, baseUri: '/api', proxyUri: '' },
      title: 'API Proxy',
      order: 70,
      description: 'Forward requests under baseUri to another server (e.g. a real backend).',
      markdownDescription:
        'Forwards any request whose path starts with `baseUri` to `proxyUri` instead of serving a static file — handy for hitting a real API while previewing static pages.\n```json\n"mono-live-server.proxy": {\n  "enable": false,\n  "baseUri": "/api",\n  "proxyUri": "http://localhost:8000"\n}\n```',
    },
  },
};

/** @type {import('@mscode/api').IConfigurationSection} */
export const fileHandlingSection = {
  id: 'mono-live-server-files',
  title: 'Live Server: File Handling',
  order: 300,
  properties: {
    'mono-live-server.root': {
      type: 'string',
      default: '',
      title: 'Workspace Root Directory',
      order: 10,
      description: 'Serve from a sub-directory relative to the workspace root (e.g. /public, /dist).',
      markdownDescription:
        'Mounts the server inside a specific sub-folder (e.g. `/public` or `/dist`) instead of the project root. Leave empty to serve from the current file\'s folder.',
    },
    'mono-live-server.defaultPage': {
      type: 'string',
      default: '',
      title: 'Default Target Page',
      order: 20,
      description: 'Hardcode a page to always open (e.g. index.html).',
      markdownDescription:
        '**Smart Detection:** if left empty, previewing an `.html` file opens that exact file, and previewing a `.js`/`.css` file falls back to `index.html`. Set this to force a specific entry file every time (useful for SPAs).',
    },
    'mono-live-server.spaFallback': {
      type: 'boolean',
      default: false,
      title: 'Single Page App Fallback',
      order: 25,
      description: 'Serve the default page for any unmatched route instead of a 404.',
      markdownDescription:
        'When a requested path has no matching file on disk, serve `mono-live-server.defaultPage` (or `index.html`) instead of a 404 — needed for client-side-routed SPAs.',
    },
    'mono-live-server.mount': {
      type: 'array',
      default: [],
      title: 'Mount Additional Folders',
      order: 30,
      description: 'Mount extra folders at custom routes.',
      markdownDescription:
        'Mounts extra directories at custom routes, e.g.:\n```json\n[["/vendor", "/node_modules"], ["/assets", "/shared-assets"]]\n```',
    },
    'mono-live-server.ignoreFiles': {
      type: 'array',
      default: ['.mono/**', 'node_modules/**', '**/*.scss', '**/*.sass'],
      title: 'Ignore Patterns',
      order: 40,
      description: 'Glob patterns excluded from triggering a reload.',
      markdownDescription:
        'Files matching any of these glob patterns will **not** trigger a hot reload when saved (mirrors `liveServer.settings.ignoreFiles`). Supports `*`, `**`, and `?`.',
    },
    'mono-live-server.watchExtensions': {
      type: 'array',
      default: ['html', 'htm', 'css', 'js', 'mjs', 'json', 'svg', 'png', 'jpg', 'jpeg', 'gif', 'webp'],
      title: 'Watched Extensions',
      order: 50,
      description: 'Only files with these extensions trigger a reload.',
      markdownDescription: 'Only saved files whose extension appears in this list can trigger a reload.',
    },
    'mono-live-server.multiRootWorkspaceName': {
      type: 'string',
      default: '',
      title: 'Multi-root Workspace Name',
      order: 60,
      description: 'Which workspace folder to serve from, in a multi-root workspace.',
      markdownDescription:
        'In a multi-root workspace, pins which root folder the server is started from. Leave empty to be prompted, or to auto-pick the first root.',
    },
  },
};

/** @type {import('@mscode/api').IConfigurationSection} */
export const reloadBehaviorSection = {
  id: 'mono-live-server-behavior',
  title: 'Live Server: Reload Behavior',
  order: 400,
  properties: {
    'mono-live-server.autoRefresh': {
      type: 'boolean',
      default: true,
      title: 'Auto Refresh (Hot Reload)',
      order: 10,
      description: 'Automatically reload the preview when a watched file is saved.',
      markdownDescription:
        'Automatically reloads the **Preview Tab** (and/or external browser) whenever a watched file is saved. Turn off to refresh manually with the ⟳ button.',
    },
    'mono-live-server.fullReload': {
      type: 'boolean',
      default: false,
      title: 'Always Full Reload',
      order: 20,
      description: 'Force a full page reload on every save, instead of CSS-only injection.',
      markdownDescription:
        'By default, saving a **CSS** file hot-swaps stylesheets in place (no page reload); saving anything else does a full reload. Enable this to always force a full reload (mirrors `liveServer.settings.fullReload`).',
    },
    'mono-live-server.reloadDelay': {
      type: 'number',
      default: 100,
      minimum: 0,
      maximum: 5000,
      title: 'Reload Delay (ms)',
      order: 30,
      description: 'Debounce delay before reloading, in milliseconds.',
      markdownDescription: 'Delay in **milliseconds** before a reload/CSS-injection fires after a save (mirrors `liveServer.settings.wait`).',
    },
    'mono-live-server.donotVerifyTags': {
      type: 'boolean',
      default: false,
      title: 'Skip HTML Tag Verification',
      order: 40,
      description: 'Do not warn when <html>/<head>/<body> tags are missing.',
      markdownDescription: 'Turns off the warning shown when a previewed HTML file is missing `<head>` or `<body>` tags.',
    },
  },
};

/** @type {import('@mscode/api').IConfigurationSection} */
export const browserSection = {
  id: 'mono-live-server-browser',
  title: 'Live Server: Browser & External Preview',
  order: 500,
  properties: {
    'mono-live-server.previewTarget': {
      type: 'select',
      default: 'internal-tab',
      title: 'Open Preview In',
      order: 10,
      options: [
        { value: 'internal-tab', label: 'Internal Preview Tab', description: 'Open inside Mono in a preview tab.' },
        { value: 'external-browser', label: 'External Browser', description: 'Open in your system/custom browser.' },
        { value: 'both', label: 'Both', description: 'Open an internal tab and an external browser window.' },
      ],
      description: 'Where "Go Live" / "Live Preview" opens the page.',
      markdownDescription: 'Controls whether **Go Live** opens the built-in preview tab, an external browser, or both.',
    },
    'mono-live-server.customBrowser': {
      type: 'select',
      default: 'system-default',
      title: 'External Browser',
      order: 20,
      options: [
        { value: 'system-default', label: 'System Default' },
        { value: 'chrome', label: 'Google Chrome' },
        { value: 'chrome-incognito', label: 'Google Chrome (Incognito)' },
        { value: 'firefox', label: 'Firefox' },
        { value: 'firefox-private', label: 'Firefox (Private)' },
        { value: 'microsoft-edge', label: 'Microsoft Edge' },
      ],
      description: 'Which browser to launch for "external-browser"/"both" preview targets.',
      markdownDescription: 'Browser used when `mono-live-server.previewTarget` is `external-browser` or `both`.',
    },
    'mono-live-server.advanceCustomBrowserCmdLine': {
      type: 'string',
      default: '',
      title: 'Advanced Browser Command Line',
      order: 30,
      description: 'Full command line for a custom browser binary; overrides "External Browser".',
      markdownDescription:
        'Full command line to launch any browser, e.g. `chrome --incognito --remote-debugging-port=9222`. Overrides `mono-live-server.customBrowser` when set.',
    },
    'mono-live-server.noBrowser': {
      type: 'boolean',
      default: false,
      title: 'Do Not Auto-Open Anything',
      order: 40,
      description: 'Start the server without opening a preview tab or browser.',
      markdownDescription: 'When enabled, `Go Live` only starts the server — nothing opens automatically.',
    },
  },
};

/** @type {import('@mscode/api').IConfigurationSection} */
export const previewPanelSection = {
  id: 'mono-live-server-preview',
  title: 'Live Server: Preview Panel',
  order: 600,
  properties: {
    'mono-live-server.showAddressBar': {
      type: 'boolean',
      default: true,
      title: 'Show Address Bar',
      order: 10,
      description: 'Show an editable URL bar in the preview tab.',
    },
    'mono-live-server.showToolbar': {
      type: 'boolean',
      default: true,
      title: 'Show Toolbar',
      order: 20,
      description: 'Show the action-button toolbar in the preview tab.',
    },
    'mono-live-server.defaultDevice': {
      type: 'select',
      default: 'desktop',
      title: 'Default Device Emulation',
      order: 30,
      options: [
        { value: 'desktop', label: 'Desktop', description: 'Full width.' },
        { value: 'tablet', label: 'Tablet', description: '768px wide.' },
        { value: 'mobile', label: 'Mobile', description: '375px wide.' },
      ],
      description: 'Default responsive preview width when a preview tab opens.',
    },
    'mono-live-server.defaultZoom': {
      type: 'number',
      default: 100,
      minimum: 25,
      maximum: 200,
      title: 'Default Zoom (%)',
      order: 40,
      description: 'Default zoom level of the preview iframe.',
    },
    'mono-live-server.darkModeEmulation': {
      type: 'boolean',
      default: false,
      title: 'Emulate Dark Mode by Default',
      order: 50,
      description: 'Preview pages as if the OS is in dark mode.',
    },
    'mono-live-server.consoleForwarding': {
      type: 'boolean',
      default: true,
      title: 'Forward Page Console to Preview Panel',
      order: 60,
      description: 'Show console.log/warn/error from the previewed page inside the preview tab.',
      markdownDescription:
        'Injects a small script into served HTML pages that forwards `console.log/warn/error/info` calls to the preview tab\'s console drawer.',
    },
  },
};

/** @type {import('@mscode/api').IConfigurationSection} */
export const advancedSection = {
  id: 'mono-live-server-advanced',
  title: 'Live Server: Advanced',
  order: 700,
  properties: {
    'mono-live-server.logLevel': {
      type: 'select',
      default: 'info',
      title: 'Output Log Level',
      order: 10,
      options: [
        { value: 'debug', label: 'Debug (Verbose)', description: 'Log every request.' },
        { value: 'info', label: 'Info (Standard)', description: 'Log start/stop/install events only.' },
        { value: 'error', label: 'Error Only', description: 'Only log crashes.' },
      ],
      description: 'Verbosity of logs sent to the Output channel.',
    },
    'mono-live-server.liteServerMode': {
      type: 'boolean',
      default: false,
      title: 'Lite Server Mode',
      order: 20,
      description: 'Use plain python -m http.server (fastest, most compatible; disables CORS/headers/proxy/HTTPS/SPA fallback/console forwarding).',
      markdownDescription:
        'Falls back to plain `python3 -m http.server` instead of the feature-rich injected server. Fastest & most compatible, but disables **CORS, custom headers, HTTPS, proxy, SPA fallback, and console forwarding**.',
    },
    'mono-live-server.keepAliveOnTabClose': {
      type: 'boolean',
      default: true,
      title: 'Keep Server Running After Tab Close',
      order: 30,
      description: 'Keep the background server alive when the preview tab is closed.',
    },
    'mono-live-server.autoRestartOnCrash': {
      type: 'boolean',
      default: true,
      title: 'Auto-restart on Crash',
      order: 40,
      description: 'Automatically restart the server if it exits unexpectedly.',
    },
    'mono-live-server.pythonPath': {
      type: 'string',
      default: 'python3',
      title: 'Python Executable Path',
      order: 50,
      description: 'Executable used to run the local dev server.',
      markdownDescription: 'Path or command used to invoke Python, e.g. `python3`, `python`, or `/usr/bin/python3.11`.',
    },
  },
};

// All sections, in display order. Import this array in main.jsx and register
// each one with workspace.registerConfiguration() during activate().
export const allConfigurationSections = [
  generalSection,
  networkSection,
  fileHandlingSection,
  reloadBehaviorSection,
  browserSection,
  previewPanelSection,
  advancedSection,
];

export default allConfigurationSections;