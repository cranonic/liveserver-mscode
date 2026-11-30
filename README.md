<div align="center">
  <img src="https://i.postimg.cc/KjQ151df/b63c44fd-0457-4696-99e9-dbfdf70d77de-logo-20260301.png" alt="Mono Live Server Logo" width="120" height="120">
  
  <h1>Mono Live Server</h1>
  
  <p>Launch a local development server with live reload feature for static & dynamic pages directly inside Mono Studio.</p>
</div>

<br>

![Mono Live Server Cover](https://i.postimg.cc/D0zvnBN3/images-(8).jpg)

## Overview

Mono Live Server is a powerful extension for Mono Studio, designed to bring a seamless web development experience to your IDE. It spins up a local web server with automatic live reloading, instantly reflecting your code changes in a highly customizable built-in preview tab or your external browser. 

Inspired by the widely popular VS Code Live Server by Ritwick Dey, this extension has been heavily optimized for Mono Studio with touch-first controls, responsive device emulation, and deep IDE integration.

## Key Features

*   **Live Reload:** Automatically refreshes the browser or preview tab when you save an HTML, CSS, or JavaScript file.
*   **CSS Hot-Swap:** Injects CSS changes without reloading the entire page, preserving the current state of your application.
*   **Built-in Preview Panel:** A fully integrated browser tab inside Mono Studio featuring a dedicated toolbar, address bar, and navigation controls.
*   **Responsive Device Emulation:** Instantly switch between Desktop, Tablet (768px), and Mobile (375px) views.
*   **Touch-Optimized Resizing & Zooming:** Custom pinch-to-zoom support and intuitive swipe-to-resize mechanics directly on the canvas.
*   **Console Forwarding:** View `console.log`, `warn`, and `error` outputs directly inside the IDE preview panel without opening external dev tools.
*   **Suger DevTools Integration:** Inject professional developer tools into your mobile/tablet preview environment with a single click.
*   **Advanced Networking:** Support for HTTPS, CORS, custom headers, and API proxying.

## Installation & Setup

1. Open Mono Studio.
2. Navigate to the Extensions panel.
3. Search for `Mono Live Server` and click Install.
4. Open a workspace or a folder containing an HTML file to start using the extension.

For more details on installing extensions, refer to the [Mono Studio Documentation](https://monostudio-code.vercel.app/docs/intro).

## Usage

There are multiple ways to start and stop the server:

*   **Status Bar:** Click the `Go Live` text in the bottom right corner of the status bar. Click the port number (e.g., `Port: 3000`) to stop the server.

![Go Live LIVE SERVER](https://i.postimg.cc/gJ1KVTP9/Screenshot-2026-07-30-06-33-23-93-6c6e2fc27b4df03aef2a9154790f7eee.jpg)

*   **Editor Toolbar:** Open any HTML file and click the `Live Preview` (Play) icon in the top right corner of the editor title area.
*   **Command Palette:** Use `Live Server: Open with Live Server` or `Live Server: Stop Live Server`.

## Extension Settings

Mono Live Server is highly configurable. You can tweak the behavior through the Mono Studio settings UI or your `settings.json` file. Below are the primary configurations:

### General & Network
*   `mono-live-server.enable`: Enable or disable the extension globally.
*   `mono-live-server.port`: Set the port number (default is `3000`). Set to `0` for a random port.
*   `mono-live-server.host`: Bind the server to a specific IP (default is `127.0.0.1`). Use `0.0.0.0` for local network access.
*   `mono-live-server.proxy`: Proxy API requests to a backend server to bypass CORS issues.

### Preview & Browser
*   `mono-live-server.previewTarget`: Choose where to open the preview (`internal-tab`, `external-browser`, or `both`).
*   `mono-live-server.defaultDevice`: Default layout when opening the internal preview (`desktop`, `tablet`, or `mobile`).
*   `mono-live-server.consoleForwarding`: Enable or disable the built-in mini console logger in the preview tab.

### File Handling
*   `mono-live-server.root`: Serve from a specific subdirectory (e.g., `/dist` or `/public`).
*   `mono-live-server.ignoreFiles`: Array of glob patterns to exclude from triggering a reload.

*(Note: The extension listens to configuration changes and applies updates dynamically without requiring an IDE restart.)*

## Architecture & Requirements

This extension utilizes a robust Python-based local server architecture optimized for Mono Studio environments. 
*   Requires `python3` installed on the host system. The extension will automatically attempt to install the dependency if it is missing in Alpine/Termux environments.

## Acknowledgements

*   **VS Code Live Server:** This extension takes heavy inspiration from the original [Live Server](https://github.com/ritwickdey/vscode-live-server) extension by Ritwick Dey. 

## Connect with the Author

Mono Live Server is actively maintained by **Sourav Chand**. If you encounter bugs or have feature requests, feel free to reach out or contribute!

*   **GitHub Repository:** [Sou6900/mono-live-server](https://github.com/Sou6900/mono-live-server)
*   **GitHub Profile:** [Sou6900](https://github.com/Sou6900)
*   **YouTube:** [@devsou](https://www.youtube.com/@devsou)
*   **Telegram:** [sourav0chand](https://t.me/sourav0chand)

---

**License**

Distributed under the MIT License. See `LICENSE` for more information.