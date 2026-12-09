// src/components/PreviewTab.jsx
import React, { useEffect, useRef, useState } from 'react';
import { window, commands, workspace } from '@mscode/api';
import { serverState, refreshSubscribers, triggerHotReload } from '../utils/store.js';
import { readAllSettings } from '../utils/helpers.js';
import { ZoomHandler } from './zoom-handler.js';

import { 
  IconBack, IconForward, IconRefresh, IconRestart, IconPlay, IconStop, 
  IconExternal, IconZoomOut, IconZoomIn, IconMoon, IconTerminal, 
  IconCopy, IconPin, IconBug, IconBtn, Divider, 
  IconResponsive, IconChevronDown, IconChevronUp, IconPinchZoom
} from './icons.jsx';

const getDeviceDimensions = (device) => {
    if (device === 'tablet') return { width: 768, height: 1024 };
    if (device === 'mobile') return { width: 375, height: 812 };
    return { width: '100%', height: '100%' };
};

export const BrowserPreviewTab = (rawProps) => {
  const merged = { ...(rawProps?.tab?.props || {}), ...(rawProps || {}) };
  const {
    url = '',
    port = 3000,
    showAddressBar = true,
    showToolbar = true,
    consoleForwarding = true,
  } = merged;
  const scrollerRef = useRef(null);
  const zoomTargetRef = useRef(null);
  const iframeRef = useRef(null);
  const dragRef = useRef({ startY: 0, startVal: 0 });

  // 🔥 BYPASS IDE CACHE: Fetch completely fresh settings on every mount!
  const [zoom, setZoom] = useState(() => readAllSettings().defaultZoom);
  const [dimensions, setDimensions] = useState(() => getDeviceDimensions(readAllSettings().defaultDevice));
  const [darkMode, setDarkMode] = useState(() => readAllSettings().darkModeEmulation);

  // 🔥 INITIALIZE URL: Prefer global serverState over IDE cached 'url' prop
  const [currentUrl, setCurrentUrl] = useState(() => serverState.previewUrl || url || `http://localhost:${port}/`);
  const [addressValue, setAddressValue] = useState(() => serverState.previewUrl || url || `http://localhost:${port}/`);
  const currentUrlRef = useRef(currentUrl);

  const [cacheBuster, setCacheBuster] = useState(Date.now());
  const [resizing, setResizing] = useState(null); 
  const [isCollapsed, setIsCollapsed] = useState(() => localStorage.getItem('mono-live-server-collapsed') === 'true');
  const [pinchZoomEnabled, setPinchZoomEnabled] = useState(false); 
  const [pinned, setPinned] = useState(false);
  const [running, setRunning] = useState(serverState.isRunning);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState([]);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [sugerActive, setSugerActive] = useState(false);

  const isFullWidth = dimensions.width === '100%';
  const isFullHeight = dimensions.height === '100%';

  useEffect(() => {
      currentUrlRef.current = currentUrl;
  }, [currentUrl]);

  // 🔥 CONTINUOUS SYNC: Watch for URL/Port changes dispatched from Play Button
  useEffect(() => {
    const iv = setInterval(() => {
        setRunning(serverState.isRunning);
        
        if (serverState.previewUrl && serverState.previewUrl !== currentUrlRef.current) {
            setCurrentUrl(serverState.previewUrl);
            setAddressValue(serverState.previewUrl);
            setCacheBuster(Date.now()); // Force iframe reload
        }
    }, 500);
    return () => clearInterval(iv);
  }, []);

  // SYNC SETTINGS: Watch for config changes in real-time
  useEffect(() => {
    if (workspace.onDidChangeConfiguration) {
        const sub = workspace.onDidChangeConfiguration(() => {
            const fresh = readAllSettings();
            setZoom(fresh.defaultZoom);
            setDimensions(getDeviceDimensions(fresh.defaultDevice));
            setDarkMode(fresh.darkModeEmulation);
        });
        return () => sub.dispose();
    }
  }, []);

  const navigate = (target) => {
    const next = /^https?:\/\//i.test(target) ? target : `http://localhost:${port}/${target.replace(/^\//, '')}`;
    setCurrentUrl(next);
    setAddressValue(next);
    serverState.previewUrl = next; // 🔥 Sync back so interval doesn't revert user's manual navigation
    setCacheBuster(Date.now());
  };

  const toggleCollapse = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    localStorage.setItem('mono-live-server-collapsed', String(next));
  };

  const openDeviceMenu = async () => {
    const items = [
      { label: 'Desktop', description: 'Responsive Full Width', width: '100%', height: '100%' },
      { label: 'Tablet', description: '768 x 1024', width: 768, height: 1024 },
      { label: 'Mobile', description: '375 x 812', width: 375, height: 812 }
    ];
    
    const selection = await window.showQuickPick(items, { placeHolder: 'Select Preview Resolution' });
    if (selection) { setDimensions({ width: selection.width, height: selection.height }); }
  };

  useEffect(() => {
    if (!pinchZoomEnabled || !zoomTargetRef.current || !scrollerRef.current) return;
    const handler = new ZoomHandler(zoomTargetRef.current, scrollerRef.current);
    return () => handler.destroy();
  }, [pinchZoomEnabled]);

  useEffect(() => {
    const handler = (mode) => {
      if (mode === 'css' && iframeRef.current && iframeRef.current.contentWindow) {
        try { iframeRef.current.contentWindow.postMessage({ source: 'mono-live-server', type: 'refreshcss' }, '*'); return; } catch {}
      }
      setCacheBuster(Date.now());
    };
    refreshSubscribers.add(handler);
    return () => refreshSubscribers.delete(handler);
  }, []);

  useEffect(() => {
    if (!consoleForwarding) return;
    const onMessage = (ev) => {
      if (ev.data && ev.data.source === 'mono-live-server' && ev.data.type === 'console') {
        setConsoleLogs((prev) => [...prev.slice(-199), { level: ev.data.level, text: ev.data.args.join(' '), time: new Date() }]);
      }
    };
    globalThis.addEventListener('message', onMessage);
    return () => globalThis.removeEventListener('message', onMessage);
  }, [consoleForwarding]);

  const handleIframeLoad = () => {
    if (sugerActive && iframeRef.current && iframeRef.current.contentWindow) {
      try { iframeRef.current.contentWindow.postMessage({ source: 'mono-live-server', type: 'toggleDevtool', state: true }, '*'); } catch {}
    }
  };

  const toggleSuger = () => {
    const nextState = !sugerActive;
    setSugerActive(nextState);
    if (iframeRef.current && iframeRef.current.contentWindow) {
      try { iframeRef.current.contentWindow.postMessage({ source: 'mono-live-server', type: 'toggleDevtool', state: nextState }, '*'); } catch {}
    }
  };

  const finalUrl = (() => {
    const sep = currentUrl.includes('?') ? '&' : '?';
    return `${currentUrl}${sep}_mono_cb=${cacheBuster}`;
  })();

  const copyUrl = async () => {
    try { await globalThis.navigator.clipboard.writeText(currentUrl); } catch {
      const ta = globalThis.document.createElement('textarea'); ta.value = currentUrl;
      globalThis.document.body.appendChild(ta); ta.select();
      try { globalThis.document.execCommand('copy'); } catch {}
      globalThis.document.body.removeChild(ta);
    }
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 1200);
  };

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--ms-bg-side, #1e1e1e)' }}>
      {showToolbar && (
        <div style={{ display: 'flex', alignItems: 'flex-start', borderBottom: '1px solid var(--ms-border-color, #333)', background: 'var(--ms-bg-side, #1e1e1e)' }}>
          
          <div style={{ 
            flex: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4, 
            padding: isCollapsed ? '0 10px' : '6px 10px',  
            height: isCollapsed ? 26 : 'auto',             
            overflow: 'hidden' 
          }}>
            <span title={running ? 'Server running' : 'Server stopped'} style={{ width: 8, height: 8, borderRadius: '50%', background: running ? '#3fb950' : '#666', flex: '0 0 auto', marginRight: 2 }} />
            <IconBtn label="Back" onClick={() => { try { iframeRef.current?.contentWindow?.history.back(); } catch {} }}><IconBack /></IconBtn>
            <IconBtn label="Forward" onClick={() => { try { iframeRef.current?.contentWindow?.history.forward(); } catch {} }}><IconForward /></IconBtn>
            <IconBtn label="Refresh" onClick={() => triggerHotReload('full')}><IconRefresh /></IconBtn>
            
            {showAddressBar && (
              <input
                value={addressValue} onChange={(e) => setAddressValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') navigate(addressValue); }} spellCheck={false}
                style={{ flex: '1 1 160px', minWidth: 80, height: 24, borderRadius: 2, border: '1px solid var(--ms-border-color, #333)', background: 'var(--ms-bg-main, #111)', color: 'var(--ms-text-normal, #ddd)', fontSize: 12, padding: '0 8px' }}
              />
            )}
            
            <Divider />
            <IconBtn label="Restart server" onClick={async () => { await commands.executeCommand('live-server.stop'); await commands.executeCommand('live-server.start'); setCacheBuster(Date.now()); }}><IconRestart /></IconBtn>
            <IconBtn style={{ borderRadius: '1px' }} label={running ? 'Stop server' : 'Start server'} active={running} onClick={() => commands.executeCommand(running ? 'live-server.stop' : 'live-server.start')}>{running ? <IconStop /> : <IconPlay />}</IconBtn>
            <IconBtn label="Open in external browser" onClick={() => { if (typeof globalThis.openExternal === 'function') globalThis.openExternal(currentUrl); else if (window.browser?.open) void window.browser.open({ url: currentUrl, title: 'Live Preview', id: 'live-server-browser', reuse: 'sameOrigin' }); else globalThis.open(currentUrl, '_blank', 'noopener'); }}><IconExternal /></IconBtn>
            
            <Divider />
            
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 4 }}>
              <IconBtn onClick={openDeviceMenu} label="Select Preview Resolution">
                  <IconResponsive />
              </IconBtn>
              
              <div style={{ fontSize: 11, color: '#aaa', display: 'flex', alignItems: 'center', background: '#111', padding: '3px 8px', borderRadius: 2, border: '1px solid #333' }}>
                  <span title="Click to resize Width" style={{ cursor: 'pointer', color: resizing === 'width' ? '#3fb950' : '#ddd', fontWeight: resizing === 'width' ? 'bold' : 'normal' }} onClick={() => setResizing(resizing === 'width' ? null : 'width')}>
                      {dimensions.width}{dimensions.width !== '100%' && 'px'}
                  </span>
                  <span style={{ margin: '0 6px', color: '#666' }}>×</span>
                  <span title="Click to resize Height" style={{ cursor: 'pointer', color: resizing === 'height' ? '#3fb950' : '#ddd', fontWeight: resizing === 'height' ? 'bold' : 'normal' }} onClick={() => setResizing(resizing === 'height' ? null : 'height')}>
                      {dimensions.height}{dimensions.height !== '100%' && 'px'}
                  </span>
              </div>
            </div>

            <Divider />
            <IconBtn label="Toggle Pinch Zoom" active={pinchZoomEnabled} onClick={() => { setPinchZoomEnabled(!pinchZoomEnabled); setZoom(100); }}><IconPinchZoom /></IconBtn>
            
            <IconBtn disabled={pinchZoomEnabled} label="Zoom out" onClick={() => setZoom((z) => Math.max(25, z - 10))}><IconZoomOut /></IconBtn>
            <button type="button" title="Reset zoom" onClick={() => setZoom(100)} disabled={pinchZoomEnabled} style={{ fontSize: 11, color: pinchZoomEnabled ? '#555' : 'var(--ms-text-muted, #888)', background: 'transparent', border: 'none', cursor: pinchZoomEnabled ? 'default' : 'pointer', width: 34 }}>{zoom}%</button>
            <IconBtn disabled={pinchZoomEnabled} label="Zoom in" onClick={() => setZoom((z) => Math.min(200, z + 10))}><IconZoomIn /></IconBtn>
            <Divider />
            
            <IconBtn label="Toggle Suger DevTools" active={sugerActive} onClick={toggleSuger}><IconBug /></IconBtn>
            <IconBtn label="Toggle dark-mode emulation" active={darkMode} onClick={() => setDarkMode((d) => !d)}><IconMoon /></IconBtn>
            <IconBtn label="Toggle Built-in console" active={consoleOpen} onClick={() => setConsoleOpen((c) => !c)}><IconTerminal /></IconBtn>
            <IconBtn label={copyFeedback ? 'Copied!' : 'Copy URL'} onClick={copyUrl}><IconCopy /></IconBtn>
            <IconBtn label={pinned ? 'Unpin' : 'Pin'} active={pinned} onClick={() => setPinned((p) => !p)}><IconPin /></IconBtn>
          </div>

          <div style={{ padding: '0 2px', display: 'flex', alignItems: 'center', height: 26, borderLeft: '1px solid var(--ms-border-color, #333)' }}>
            <IconBtn onClick={toggleCollapse} label={isCollapsed ? "Expand Toolbar" : "Collapse Toolbar"}>
              {isCollapsed ? <IconChevronDown /> : <IconChevronUp />}
            </IconBtn>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div ref={scrollerRef} style={{ flex: 1, position: 'relative', overflow: 'auto', background: '#0b0b0b' }}>
        
        {resizing && (
            <div
                style={{
                    position: 'absolute', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(2px)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', userSelect: 'none', cursor: 'ns-resize',
                    touchAction: 'none' 
                }}
                onPointerDown={(e) => {
                    let startV = dimensions[resizing];
                    if (startV === '100%') {
                        const container = e.currentTarget.parentElement;
                        startV = resizing === 'width' ? container.clientWidth : container.clientHeight;
                    }
                    dragRef.current = { startY: Math.round(e.clientY), startVal: parseInt(startV) };
                    e.currentTarget.setPointerCapture(e.pointerId); 
                }}
                onPointerMove={(e) => {
                    if (!dragRef.current.startY) return;
                    const delta = Math.round(e.clientY) - dragRef.current.startY;
                    const newVal = Math.max(200, dragRef.current.startVal + delta);
                    setDimensions(prev => ({ ...prev, [resizing]: Math.round(newVal) }));
                }}
                onPointerUp={(e) => {
                    dragRef.current = { startY: 0, startVal: 0 };
                    setResizing(null);
                    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch(err) {}
                }}
                onPointerCancel={(e) => {
                    dragRef.current = { startY: 0, startVal: 0 };
                    setResizing(null);
                    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch(err) {}
                }}
            >
                <div style={{ fontSize: 32, fontWeight: 'bold', marginBottom: 8, color: '#3fb950' }}>
                    {dimensions[resizing]}{dimensions[resizing] !== '100%' && 'px'}
                </div>
                <div style={{ fontSize: 14, color: '#ccc' }}>
                    Swipe Down to increase, Up to decrease
                </div>
                <div style={{ fontSize: 12, color: '#888', marginTop: 16 }}>
                    Release finger to apply
                </div>
            </div>
        )}

        <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: isFullHeight ? 'stretch' : 'flex-start', 
            minHeight: '100%', 
            height: isFullHeight ? '100%' : 'auto', 
            padding: isFullHeight ? '0' : '15px 0' 
        }}>
            <div ref={zoomTargetRef} style={{ 
              width: dimensions.width, 
              height: dimensions.height, 
              flex: isFullWidth ? 1 : 'none', 
              transform: pinchZoomEnabled ? undefined : `scale(${zoom / 100})`, 
              transformOrigin: 'top center', 
              filter: darkMode ? 'invert(1) hue-rotate(180deg)' : 'none', 
              background: '#fff', 
              flexShrink: 0,
              transition: (resizing || pinchZoomEnabled) ? 'none' : 'width 0.3s ease, height 0.3s ease'
            }}>
              <iframe 
                key={cacheBuster} ref={iframeRef} src={finalUrl} onLoad={handleIframeLoad} 
                title="Mono Live Preview" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals" 
                style={{ display: 'block', width: '100%', height: '100%', border: 'none', background: '#fff', pointerEvents: (resizing || pinchZoomEnabled) ? 'none' : 'auto' }} 
              />
            </div>
        </div>
      </div>

      {consoleOpen && (
        <div style={{ height: 140, overflowY: 'auto', borderTop: '1px solid var(--ms-border-color, #333)', background: '#111', padding: '4px 8px', fontFamily: 'monospace', fontSize: 11 }}>
          {consoleLogs.length === 0 && <div style={{ color: '#666' }}>No console output yet.</div>}
          {consoleLogs.map((log, i) => (
            <div key={i} style={{ color: log.level === 'error' ? '#f85149' : log.level === 'warn' ? '#d29922' : '#ccc' }}><span style={{ color: '#666' }}>{log.time.toLocaleTimeString()}</span> {log.text}</div>
          ))}
        </div>
      )}
    </div>
  );
};