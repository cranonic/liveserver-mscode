// src/server/pythonEngine.js
import { tasks, window } from '@mscode/api';
import { jsonToPyLiteral } from '../utils/helpers.js';

const PYTHON_SERVER_TEMPLATE = `import http.server
import socketserver
import ssl
import os
import sys
import urllib.request
import urllib.error
from http import HTTPStatus

HOST = "__HOST__"
PORT = __PORT__
CORS_ENABLED = __CORS__
CUSTOM_HEADERS = __HEADERS__
PROXY_ENABLED = __PROXY_ENABLED__
PROXY_BASE = "__PROXY_BASE__"
PROXY_TARGET = "__PROXY_TARGET__"
SPA_FALLBACK = "__SPA_FALLBACK__"
HTTPS_ENABLED = __HTTPS_ENABLED__
CERT_PATH = r"""__CERT_PATH__"""
KEY_PATH = r"""__KEY_PATH__"""
KEY_PASSPHRASE = __KEY_PASSPHRASE__

INJECT_SNIPPET = """
<script>
(function () {
  // 1. Visual Proof of Injection (Left Side: Fade out Broadcast Icon)
  var initMsg = document.createElement('div');
  initMsg.innerHTML = '<svg viewBox="0 0 300 300"><path fill="#FFC1DD" d="M58.733,64.566L41.763,47.596C14.832,74.526,0,110.333,0,148.419s14.832,73.893,41.763,100.823l16.971-16.971 C36.335,209.874,24,180.095,24,148.419S36.335,86.964,58.733,64.566z"/><path fill="#FF7EB8" d="M82.137,81.969c-17.75,17.748-27.525,41.348-27.525,66.45s9.775,48.702,27.525,66.45l16.971-16.971 c-13.218-13.216-20.496-30.788-20.496-49.479s7.278-36.264,20.496-49.48L82.137,81.969z"/><path fill="#FFC1DD" d="M255.075,47.596l-16.971,16.971c22.399,22.397,34.733,52.177,34.733,83.853s-12.335,61.455-34.733,83.852l16.971,16.971 c26.931-26.931,41.763-62.737,41.763-100.823S282.006,74.526,255.075,47.596z"/><path fill="#FF7EB8" d="M214.701,81.969L197.73,98.939c13.218,13.216,20.496,30.788,20.496,49.48s-7.278,36.264-20.496,49.479l16.971,16.971 c17.75-17.748,27.525-41.348,27.525-66.45S232.451,99.717,214.701,81.969z"/><circle cx="148.586" cy="148.419" r="17" fill="#FF2D7A"/></svg>';
  initMsg.style.cssText = 'position:fixed;top:10px;left:15px;background:#1e1e1e00;padding:8px;border-radius:50%;z-index:2147483647;transition:opacity 0.6s ease;display:flex;align-items:center;justify-content:center;pointer-events:none;';
  document.body.appendChild(initMsg);
  setTimeout(function(){ initMsg.style.opacity='0'; setTimeout(function(){ initMsg.remove(); }, 600); }, 2000);

  // 2. Message Listener for DevTool
  window.addEventListener('message', function (ev) {
    if (!ev.data || ev.data.source !== 'mono-live-server') return;
    if (ev.data.type === 'reload') { location.reload(); return; }
    if (ev.data.type === 'toggleDevtool') {
      var state = ev.data.state;
      if (state) {
        if (!window._sugerLoaded) {
          var t = document.createElement('div');
          t.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>';
          t.style.cssText = 'position:fixed;top:10px;right:15px;background:#007acc00;padding:8px;border-radius:50%;z-index:2147483647;;transition:all 0.4s cubic-bezier(0.18, 0.89, 0.32, 1.28);transform:translateY(-30px);opacity:0;display:flex;align-items:center;justify-content:center;pointer-events:none;';
          document.body.appendChild(t);
          setTimeout(function(){ 
            t.style.transform = 'translateY(0)'; 
            t.style.opacity = '1'; 
          }, 10);
          
          var s = document.createElement('script');
          s.src = 'https://suger-cdn.vercel.app/suger-dev.min.js';
          s.onload = function() { 
            // Turn Green with Checkmark (Ready)
            t.style.background = '#3fb95000';
            t.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"></path></svg>';
            
            // Slide back up after 1.5 seconds
            setTimeout(function(){ 
                t.style.transform = 'translateY(-30px)'; 
                t.style.opacity = '0'; 
                setTimeout(function(){ t.remove(); }, 400); 
            }, 1500);
            
            window._sugerLoaded = true;
            if (typeof suger !== 'undefined') suger.init(); 
          };
          s.onerror = function() {
            // Turn Red with X mark (Failed)
            t.style.background = '#f85149'; 
            t.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
            setTimeout(function(){ 
                t.style.transform = 'translateY(-30px)'; 
                t.style.opacity = '0'; 
                setTimeout(function(){ t.remove(); }, 400); 
            }, 2000); 
          };
          document.head.appendChild(s);
        } else {
          // If already downloaded, just call init() again to show it
          if (typeof suger !== 'undefined' && suger.init) suger.init();
        }
      } else {
        // Hide DevTool
        if (typeof suger !== 'undefined' && suger.hide) suger.hide();
      }
      return;
    }

    if (ev.data.type === 'refreshcss') {
      var links = document.querySelectorAll('link[rel="stylesheet"]');
      links.forEach(function (link) {
        var url = new URL(link.href, location.href);
        url.searchParams.set('_mono_cb', Date.now());
        link.href = url.toString();
      });
    }
  });

  // 3. Console Forwarding
  if (window.parent && window.parent !== window) {
    ['log', 'warn', 'error', 'info'].forEach(function (level) {
      var original = console[level];
      console[level] = function () {
        try { window.parent.postMessage({ source: 'mono-live-server', type: 'console', level: level, args: Array.prototype.slice.call(arguments).map(String) }, '*'); } catch (e) {}
        original.apply(console, arguments);
      };
    });
  }
})();
</script>
"""

class MonoLiveServerHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        if CORS_ENABLED:
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With")
        for key, value in CUSTOM_HEADERS.items():
            self.send_header(str(key), str(value))
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(HTTPStatus.NO_CONTENT)
        self.end_headers()

    def do_GET(self):
        if PROXY_ENABLED and self.path.startswith(PROXY_BASE):
            return self._proxy_request("GET")

        clean_path = self.path.split("?")[0]
        fs_path = self.translate_path(clean_path)

        if SPA_FALLBACK and not os.path.exists(fs_path):
            clean_path = "/" + SPA_FALLBACK.lstrip("/")
            fs_path = self.translate_path(clean_path)

        if os.path.isdir(fs_path):
            index_path = os.path.join(fs_path, "index.html")
            if os.path.isfile(index_path):
                fs_path = index_path

        if fs_path.lower().endswith((".html", ".htm")) and os.path.isfile(fs_path):
            return self._serve_html(fs_path)

        return super().do_GET()

    def _serve_html(self, fs_path):
        try:
            with open(fs_path, "rb") as f:
                content = f.read()
        except OSError:
            self.send_error(HTTPStatus.NOT_FOUND, "File not found")
            return

        inject_bytes = INJECT_SNIPPET.encode("utf-8")
        
        idx = content.lower().rfind(b"</body>")
        if idx != -1:
            content = content[:idx] + inject_bytes + content[idx:]
        else:
            content += inject_bytes

        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def _proxy_request(self, method):
        target = PROXY_TARGET.rstrip("/") + self.path[len(PROXY_BASE):]
        try:
            req = urllib.request.Request(target, method=method)
            with urllib.request.urlopen(req, timeout=10) as resp:
                self.send_response(resp.status)
                for k, v in resp.getheaders():
                    if k.lower() not in ("transfer-encoding", "connection"):
                        self.send_header(k, v)
                self.end_headers()
                self.wfile.write(resp.read())
        except urllib.error.URLError as e:
            self.send_response(HTTPStatus.BAD_GATEWAY)
            self.end_headers()
            self.wfile.write(("Proxy error: %s" % e).encode())

    def log_message(self, fmt, *args):
        sys.stdout.write("%s - %s\\n" % (self.address_string(), fmt % args))

class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

try:
    httpd = ThreadingHTTPServer((HOST, PORT), MonoLiveServerHandler)
except OSError as e:
    if getattr(e, "errno", None) in (98, 48, 10048) or "Address already in use" in str(e):
        print("[mono-live-server] PORT_IN_USE %s:%s" % (HOST, PORT), flush=True)
        sys.exit(98)
    raise

if HTTPS_ENABLED:
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(certfile=CERT_PATH, keyfile=(KEY_PATH or None), password=KEY_PASSPHRASE)
    httpd.socket = context.wrap_socket(httpd.socket, server_side=True)

scheme = "https" if HTTPS_ENABLED else "http"
print("[mono-live-server] Serving on %s://%s:%s/" % (scheme, HOST, PORT), flush=True)

try:
    httpd.serve_forever()
except KeyboardInterrupt:
    httpd.server_close()
`;

export function buildServerScript({ host, port, cors, headers, proxy, https, spaFallbackFile }) {
    return PYTHON_SERVER_TEMPLATE.replace('__HOST__', host)
        .replace('__PORT__', String(port))
        .replace('__CORS__', cors ? 'True' : 'False')
        .replace('__HEADERS__', jsonToPyLiteral(headers || {}))
        .replace('__PROXY_ENABLED__', proxy && proxy.enable ? 'True' : 'False')
        .replace('__PROXY_BASE__', (proxy && proxy.baseUri) || '/api')
        .replace('__PROXY_TARGET__', (proxy && proxy.proxyUri) || '')
        .replace('__SPA_FALLBACK__', spaFallbackFile || '')
        .replace('__HTTPS_ENABLED__', https && https.enable ? 'True' : 'False')
        .replace('__CERT_PATH__', (https && https.cert) || '')
        .replace('__KEY_PATH__', (https && https.key) || '')
        .replace('__KEY_PASSPHRASE__', https && https.passphrase ? JSON.stringify(https.passphrase) : 'None');
}

/**
 * Resolve a writable temp dir that works on:
 *  - Android native (TMPDIR / $PREFIX/tmp — /tmp often missing or not writable)
 *  - Alpine proot (/tmp exists)
 */
function shellResolveScriptDir() {
    return (
        'SCRIPT_DIR=""; ' +
        'for _d in "${TMPDIR}" "${PREFIX}/tmp" "${HOME}/../tmp" "/data/user/0/com.editor.mscode/files/tmp" "/tmp"; do ' +
        '  [ -n "$_d" ] || continue; ' +
        '  mkdir -p "$_d/.mono-live-server" 2>/dev/null || continue; ' +
        '  if [ -w "$_d/.mono-live-server" ]; then SCRIPT_DIR="$_d/.mono-live-server"; break; fi; ' +
        'done; ' +
        'if [ -z "$SCRIPT_DIR" ]; then ' +
        '  SCRIPT_DIR="${HOME}/.mono-live-server"; mkdir -p "$SCRIPT_DIR" || exit 2; ' +
        'fi'
    );
}

/**
 * Write server script + start it in ONE shell so native/proot share the same paths.
 * @param {string} cwd - document root
 * @param {number} port
 * @param {string} source - full python source
 * @param {{ append: (s: string) => void }} outputChannel
 * @param {string} [pythonPath='python3']
 */
function stripAnsi(input) {
    const esc = String.fromCharCode(27);
    const bel = String.fromCharCode(7);
    const ansiRe = new RegExp(`${esc}\\[[0-9;?]*[ -/]*[@-~]`, 'g');
    const oscRe = new RegExp(`${esc}\\][^${bel}]*${bel}`, 'g');
    return String(input || '')
        .replace(ansiRe, '')
        .replace(oscRe, '')
        .replace(/\r/g, '');
}

function appendTail(prev, chunk, maxChars = 3600) {
    const cleaned = stripAnsi(chunk);
    if (!cleaned) return prev;
    const next = prev + cleaned;
    return next.length > maxChars ? next.slice(next.length - maxChars) : next;
}

const readyPythonKeys = new Set();
const ongoingPythonInstalls = new Map();

/**
 * Safe read-only binary existence check (uses only `command -v` and `[ -x ]`, zero prompts).
 */
function shellFindPythonBinary(pythonPath = 'python3') {
    const py = (pythonPath && String(pythonPath).trim()) || 'python3';
    const safePy = py.replace(/'/g, "'\\''");
    return (
        `PY_BIN=""; ` +
        `for _p in '${safePy}' python3 python /usr/bin/python3 /usr/bin/python /usr/local/bin/python3 "$PREFIX/bin/python3" "$PREFIX/bin/python"; do ` +
        `  [ -n "$_p" ] || continue; ` +
        `  if command -v "$_p" >/dev/null 2>&1; then PY_BIN="$(command -v "$_p")"; break; ` +
        `  elif [ -x "$_p" ]; then PY_BIN="$_p"; break; ` +
        `  elif [ -f "$_p" ] && command -v elf >/dev/null 2>&1; then PY_BIN="$_p"; break; fi; ` +
        `done`
    );
}

function shellResolvePython(pythonPath = 'python3') {
    const py = (pythonPath && String(pythonPath).trim()) || 'python3';
    const safePy = py.replace(/'/g, "'\\''");
    return (
        `PY_BIN=""; ` +
        `for _p in '${safePy}' python3 python /usr/bin/python3 /usr/bin/python /usr/local/bin/python3 "$PREFIX/bin/python3" "$PREFIX/bin/python"; do ` +
        `  [ -n "$_p" ] || continue; ` +
        `  if command -v "$_p" >/dev/null 2>&1 && "$_p" --version >/dev/null 2>&1; then PY_BIN="$(command -v "$_p")"; break; ` +
        `  elif [ -x "$_p" ] && "$_p" --version >/dev/null 2>&1; then PY_BIN="$_p"; break; ` +
        `  elif [ -f "$_p" ] && type elf >/dev/null 2>&1 && elf "$_p" --version >/dev/null 2>&1; then PY_BIN="$_p"; break; fi; ` +
        `done`
    );
}

function shellStopStalePid(port) {
    return (
        `PID_FILE="$SCRIPT_DIR/server-${port}.pid"; ` +
        `if [ -f "$PID_FILE" ]; then ` +
        `  OLD_PID="$(tr -dc '0-9' < "$PID_FILE" 2>/dev/null)"; ` +
        `  if [ -n "$OLD_PID" ] && [ "$OLD_PID" -gt 1 ] && [ "$OLD_PID" -ne "$$" ]; then ` +
        `    kill "$OLD_PID" 2>/dev/null || true; ` +
        `    i=0; while [ "$i" -lt 8 ] && kill -0 "$OLD_PID" 2>/dev/null; do sleep 0.12; i=$((i + 1)); done; ` +
        `    kill -9 "$OLD_PID" 2>/dev/null || true; ` +
        `  fi; ` +
        `  : > "$PID_FILE" 2>/dev/null || true; ` +
        `fi`
    );
}

function buildPythonCheckCommand(pythonPath = 'python3') {
    return `${shellFindPythonBinary(pythonPath)}; test -n "$PY_BIN"`;
}

function buildPythonInstallCommand(backend = 'proot') {
    if (backend === 'native') {
        return (
            'if command -v pkg >/dev/null 2>&1; then pkg install python; ' +
            'elif command -v apk >/dev/null 2>&1; then mkdir -p /tmp /etc 2>/dev/null || true; [ -s /etc/resolv.conf ] || printf "nameserver 8.8.8.8\nnameserver 1.1.1.1\n" > /etc/resolv.conf 2>/dev/null || true; (apk update && apk add --no-cache python3) || apk add --no-cache --update-cache python3; ' +
            'elif command -v apt-get >/dev/null 2>&1; then apt-get update && apt-get install -y python3; ' +
            'else echo "[System] No pkg/apk/apt-get package manager found." >&2; exit 1; fi'
        );
    }
    return (
        'mkdir -p /tmp /etc 2>/dev/null || true; ' +
        '[ -s /etc/resolv.conf ] || printf "nameserver 8.8.8.8\nnameserver 1.1.1.1\n" > /etc/resolv.conf 2>/dev/null || true; ' +
        'if command -v apk >/dev/null 2>&1; then (apk update && apk add --no-cache python3) || apk add --no-cache --update-cache python3; ' +
        'elif command -v pkg >/dev/null 2>&1; then pkg install python; ' +
        'elif command -v apt-get >/dev/null 2>&1; then apt-get update && apt-get install -y python3; ' +
        'else echo "[System] No apk/pkg/apt-get package manager found." >&2; exit 1; fi'
    );
}

/**
 * Write server script + start it in ONE shell so native/proot share the same paths.
 * @param {string} cwd - document root
 * @param {number} port
 * @param {string} source - full python source
 * @param {{ append: (s: string) => void }} outputChannel
 * @param {string} [pythonPath='python3']
 * @param {'proot' | 'native'} [backend='proot']
 * @param {() => void} [onReady]
 */
export async function writeAndRunServerScript(
    cwd,
    port,
    source,
    outputChannel,
    pythonPath = 'python3',
    backend = 'proot',
    onReady,
) {
    const safeCwd = String(cwd || '.').replace(/'/g, "'\\''");
    const b64 = globalThis.btoa(unescape(encodeURIComponent(source)));

    const cmd =
        `${shellResolveScriptDir()}; ` +
        `${shellStopStalePid(port)}; ` +
        `${shellResolvePython(pythonPath)}; ` +
        `if [ -z "$PY_BIN" ]; then echo "[mono-live-server] ERROR: Python not found" >&2; exit 127; fi; ` +
        `SCRIPT_PATH="$SCRIPT_DIR/server-${port}.py"; ` +
        `echo "[mono-live-server] script → $SCRIPT_PATH"; ` +
        `"$PY_BIN" -c "import base64; open('$SCRIPT_PATH','wb').write(base64.b64decode('${b64}'))" || { ` +
        `  echo "[mono-live-server] ERROR: failed to write server script" >&2; exit 2; }; ` +
        `if [ ! -f "$SCRIPT_PATH" ]; then echo "[mono-live-server] ERROR: script missing after write: $SCRIPT_PATH" >&2; exit 2; fi; ` +
        `cd '${safeCwd}' || { echo "[mono-live-server] ERROR: cannot cd to '${safeCwd}'" >&2; exit 2; }; ` +
        `echo $$ > "$PID_FILE"; ` +
        `exec "$PY_BIN" "$SCRIPT_PATH"`;

    let readyNotified = false;
    return tasks.execute(
        cmd,
        (data) => {
            outputChannel.append(data);
            if (!readyNotified && typeof onReady === 'function' && String(data).includes('[mono-live-server] Serving on')) {
                readyNotified = true;
                onReady();
            }
        },
        {
            cwd: cwd || '/',
            execType: backend,
            reason: `Start Live Server HTTP server on port ${port}`,
            groupKey: 'liveserver.server',
        },
    );
}

export function buildLiteServerCommand(cwd, host, port, pythonPath = 'python3') {
    const safeCwd = String(cwd || '.').replace(/'/g, "'\\''");
    return (
        `${shellResolveScriptDir()}; ` +
        `${shellStopStalePid(port)}; ` +
        `${shellResolvePython(pythonPath)}; ` +
        `if [ -z "$PY_BIN" ]; then echo "[mono-live-server] ERROR: Python not found" >&2; exit 127; fi; ` +
        `cd '${safeCwd}' || { echo "[mono-live-server] ERROR: cannot cd to '${safeCwd}'" >&2; exit 2; }; ` +
        `echo $$ > "$PID_FILE"; ` +
        `exec "$PY_BIN" -m http.server ${port} --bind ${host}`
    );
}

export async function stopLiveServerByPid(port, backend = 'proot', pythonPath = 'python3') {
    const procKillPy =
        `import os, signal; ` +
        `me = os.getpid(); ` +
        `target_a = f'.mono-live-server/server-${port}.py'; ` +
        `target_b = f'http.server ${port}'; ` +
        `for p in os.listdir('/proc'):\n` +
        `  if not p.isdigit() or int(p) == me: continue\n` +
        `  try:\n` +
        `    raw = open(f'/proc/{p}/cmdline','rb').read().replace(b'\\x00', b' ').decode('utf-8','ignore')\n` +
        `    if target_a in raw or target_b in raw:\n` +
        `      os.kill(int(p), signal.SIGTERM)\n` +
        `  except Exception: pass`;
    const pyB64 = globalThis.btoa(procKillPy);

    const cmd =
        `${shellResolveScriptDir()}; ` +
        `${shellStopStalePid(port)}; ` +
        `${shellFindPythonBinary(pythonPath)}; ` +
        `if [ -n "$PY_BIN" ]; then "$PY_BIN" -c "import base64; exec(base64.b64decode('${pyB64}').decode())" 2>/dev/null || true; fi`;
    try {
        await tasks.execute(cmd, () => {}, {
            cwd: '/',
            execType: backend,
            reason: `Stop Live Server process listening on port ${port}`,
            groupKey: 'liveserver.server',
        }).result;
    } catch { /* ignore */ }
}

/**
 * Find an available TCP port starting from `startPort` using Python's socket module.
 * Falls back cleanly to a high ephemeral port if scanning fails.
 */
export async function findAvailablePort(host = '127.0.0.1', startPort = 3001, pythonPath = 'python3', backend = 'proot') {
    const probePy =
        `import socket; ` +
        `h = '${String(host).replace(/'/g, '')}'; ` +
        `p0 = ${Number(startPort) || 3001}; ` +
        `found = 0\n` +
        `for p in range(p0, p0 + 60):\n` +
        `  s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\n` +
        `  try:\n` +
        `    s.bind((h, p)); found = p; s.close(); break\n` +
        `  except OSError:\n` +
        `    try: s.close()\n` +
        `    except Exception: pass\n` +
        `if found == 0:\n` +
        `  s = socket.socket(socket.AF_INET, socket.SOCK_STREAM); s.bind((h, 0)); found = s.getsockname()[1]; s.close()\n` +
        `print(found)`;
    const pyB64 = globalThis.btoa(probePy);
    let out = '';
    try {
        const res = await tasks.execute(
            `${shellFindPythonBinary(pythonPath)}; if [ -n "$PY_BIN" ]; then "$PY_BIN" -c "import base64; exec(base64.b64decode('${pyB64}').decode())"; fi`,
            (chunk) => { out += chunk; },
            {
                cwd: '/',
                execType: backend,
                reason: 'Find an available port for Live Server',
                groupKey: 'liveserver.server',
            },
        ).result;
        if (res && res.exitCode === 0) {
            const parsed = Number(out.trim().split('\n').pop());
            if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65535) {
                return parsed;
            }
        }
    } catch { /* ignore */ }
    return Math.floor(3100 + Math.random() * 2000);
}

/**
 * Ensure Python 3 is installed for the active terminal backend with a live progress-bar notification.
 * Deduplicates concurrent setup requests and verifies Python works after installation.
 * @returns {Promise<{ ok: boolean, cancelled?: boolean, handledNotification?: boolean, error?: string }>}
 */
export async function ensurePython(pythonPath, outputChannel, backend = 'proot', options = {}) {
    const normalizedBackend = backend === 'native' ? 'native' : 'proot';
    const readyKey = `${normalizedBackend}:${(pythonPath && String(pythonPath).trim()) || 'python3'}`;

    if (readyPythonKeys.has(readyKey)) {
        return { ok: true };
    }

    if (ongoingPythonInstalls.has(readyKey)) {
        return ongoingPythonInstalls.get(readyKey);
    }

    const installPromise = (async () => {
        const checkCmd = buildPythonCheckCommand(pythonPath);
        const check = await tasks.execute(checkCmd, () => {}, {
            cwd: '/',
            execType: normalizedBackend,
            reason: 'Check if Python 3 is available for Live Server',
            groupKey: 'liveserver.server',
        }).result;
        if (check && check.exitCode === 0) {
            readyPythonKeys.add(readyKey);
            return { ok: true };
        }

        const backendLabel = normalizedBackend === 'native' ? 'Android (Native)' : 'Linux (Alpine)';
        const installCmd = buildPythonInstallCommand(normalizedBackend);

        outputChannel?.appendLine?.(`[System] Python missing on ${backendLabel} — auto-installing…`);
        outputChannel?.appendLine?.(`[Running] ${installCmd}\n`);

        let logTail = `[Live Server] Python not found on ${backendLabel}. Installing Python 3…\n`;
        let currentProgress = 6;
        let lastReportAt = 0;

        const withProgressFn = window?.notification?.withProgress || window?.withProgress;
        const prog = typeof withProgressFn === 'function'
            ? withProgressFn(
                'Installing Python 3…',
                normalizedBackend === 'native'
                    ? 'Preparing Android (Native) & downloading Python…'
                    : 'Preparing Linux (Alpine) & downloading Python 3…',
                { progress: currentProgress, fullMessage: logTail },
            )
            : null;

        const reportChunk = (chunk, force = false) => {
            logTail = appendTail(logTail, chunk);
            const apkMatch = /\((\d+)\s*\/\s*(\d+)\)/.exec(chunk);
            if (apkMatch) {
                const cur = Number(apkMatch[1]);
                const total = Math.max(1, Number(apkMatch[2]));
                currentProgress = Math.max(
                    currentProgress,
                    Math.min(92, 10 + Math.round((cur / total) * 82)),
                );
            } else if (/fetching index|updating|fetch http/i.test(chunk)) {
                currentProgress = Math.max(currentProgress, 20);
            } else if (/resolving/i.test(chunk)) {
                currentProgress = Math.max(currentProgress, 34);
            } else if (/downloading/i.test(chunk)) {
                currentProgress = Math.max(currentProgress, 54);
            } else if (/extracting|unpacking|merging|installing python/i.test(chunk)) {
                currentProgress = Math.max(currentProgress, 76);
            } else if (/setting up|✓ .* installed|ok:/i.test(chunk)) {
                currentProgress = Math.max(currentProgress, 90);
            } else if (currentProgress < 86) {
                currentProgress = Math.min(86, currentProgress + 2);
            }

            if (!prog) return;
            const now = Date.now();
            if (!force && now - lastReportAt < 160) return;
            lastReportAt = now;
            const lines = logTail.trim().split('\n');
            const lastLine = (lines[lines.length - 1] || '').trim().slice(0, 72);
            prog.report({
                progress: currentProgress,
                message: lastLine || 'Installing Python 3…',
                fullMessage: logTail,
            });
        };

        let cancelledByUser = false;
        let installTask = null;

        try {
            installTask = tasks.execute(
                installCmd,
                (data) => {
                    outputChannel?.append?.(data);
                    reportChunk(data);
                },
                {
                    cwd: '/',
                    execType: normalizedBackend,
                    reason: `Install Python 3 runtime on ${backendLabel} (required by Live Server)`,
                    groupKey: 'liveserver.server',
                },
            );

            outputChannel?.onDidKill?.(() => {
                cancelledByUser = true;
                try {
                    installTask?.terminate?.();
                    installTask?.kill?.();
                } catch { /* ignore */ }
                outputChannel?.appendLine?.('\n[Killed] Python installation cancelled by user.');
            });

            const installRes = await installTask.result;

            if (cancelledByUser) {
                const cancelMsg = 'Python installation cancelled by user.';
                prog?.error?.(cancelMsg, logTail);
                return { ok: false, cancelled: true, handledNotification: Boolean(prog), error: cancelMsg };
            }

            if (installRes && installRes.exitCode === 0) {
                prog?.report?.({
                    progress: 96,
                    message: 'Verifying Python 3 installation…',
                    fullMessage: logTail,
                });
                const recheck = await tasks.execute(checkCmd, () => {}, {
                    cwd: '/',
                    execType: normalizedBackend,
                    reason: 'Verify Python 3 installation for Live Server',
                    groupKey: 'liveserver.server',
                }).result;
                if (recheck && recheck.exitCode === 0) {
                    readyPythonKeys.add(readyKey);
                    outputChannel?.appendLine?.(`\n[Done] Python 3 ready on ${backendLabel}.`);
                    prog?.done?.('Python 3 installed! Starting Live Server…', { fullMessage: logTail });
                    return { ok: true };
                }
            }

            const tailLines = logTail.trim().split('\n').filter(Boolean);
            const lastDetail = (tailLines[tailLines.length - 1] || '').trim().slice(0, 120);
            const failMsg = lastDetail
                ? `Python 3 install failed: ${lastDetail}`
                : `Python 3 install failed (exit ${installRes?.exitCode ?? 'unknown'}). Check More for logs.`;
            outputChannel?.appendLine?.(`\n[Error] ${failMsg}`);
            prog?.error?.(failMsg, logTail);
            return { ok: false, handledNotification: Boolean(prog), error: failMsg };
        } catch (err) {
            const msg = err?.message || String(err);
            logTail = appendTail(logTail, `\n[Error] ${msg}\n`);
            outputChannel?.appendLine?.(`\n[Error] ${msg}`);
            prog?.error?.(`Python 3 install failed: ${msg}`, logTail);
            return { ok: false, handledNotification: Boolean(prog), error: msg };
        } finally {
            outputChannel?.clearKillHandler?.();
            if (typeof options.onAfterInstall === 'function') {
                options.onAfterInstall();
            }
            ongoingPythonInstalls.delete(readyKey);
        }
    })();

    ongoingPythonInstalls.set(readyKey, installPromise);
    return installPromise;
}
