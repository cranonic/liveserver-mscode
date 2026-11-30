// src/components/icons.jsx
import React from 'react';

export const Svg = ({ children }) => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

export const IconBack = () => <Svg><polyline points="15 18 9 12 15 6" /></Svg>;
export const IconForward = () => <Svg><polyline points="9 18 15 12 9 6" /></Svg>;
export const IconRefresh = () => (<Svg><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></Svg>);
export const IconRestart = () => <Svg><path d="M21 12a9 9 0 1 1-3-6.7" /><polyline points="21 3 21 9 15 9" /></Svg>;
export const IconPlay = () => <Svg><polygon points="6 3 20 12 6 21 6 3" /></Svg>;
export const IconStop = () => <Svg><rect x="5" y="5" width="14" height="14" rx="2" /></Svg>;
export const IconExternal = () => (<Svg><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></Svg>);

// 🔥 New Responsive Icons
export const IconResponsive = () => <Svg><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8"/><path d="M12 17v4"/></Svg>;
export const IconChevronDown = () => <Svg><polyline points="6 9 12 15 18 9"></polyline></Svg>;
export const IconChevronUp = () => <Svg><polyline points="18 15 12 9 6 15"></polyline></Svg>;

export const IconZoomOut = () => <Svg><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /><line x1="8" y1="11" x2="14" y2="11" /></Svg>;
export const IconZoomIn = () => <Svg><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /><line x1="11" y1="8" x2="11" y2="14" /><line x1="8" y1="11" x2="14" y2="11" /></Svg>;
export const IconMoon = () => <Svg><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></Svg>;
export const IconTerminal = () => <Svg><polyline points="4 17 10 11 4 5" /><line x1="12" y1="19" x2="20" y2="19" /></Svg>;
export const IconCopy = () => <Svg><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></Svg>;
export const IconPin = () => <Svg><line x1="12" y1="17" x2="12" y2="22" /><path d="M5 17h14l-1.6-8.6a2 2 0 0 0-2-1.4H8.6a2 2 0 0 0-2 1.4z" /><line x1="9" y1="7" x2="15" y2="7" /></Svg>;
export const IconBug = () => (
  <Svg>
    <rect width="8" height="14" x="8" y="6" rx="4" />
    <path d="m19 7-3 2" /><path d="m5 7 3 2" /><path d="m19 19-3-2" /><path d="m5 19 3-2" />
    <path d="M20 13h-4" /><path d="M4 13h4" /><path d="m10 4 1 2" /><path d="m14 4-1 2" />
  </Svg>
);
export const IconPinchZoom = () => (
  <Svg>
    <polyline points="15 3 21 3 21 9"></polyline>
    <polyline points="9 21 3 21 3 15"></polyline>
    <line x1="21" y1="3" x2="14" y2="10"></line>
    <line x1="3" y1="21" x2="10" y2="14"></line>
  </Svg>
);

export const IconBtn = ({ label, active, onClick, disabled, children }) => (
  <button
    type="button" title={label} aria-label={label} aria-pressed={active || undefined} disabled={disabled} onClick={onClick}
    onMouseEnter={(e) => { if (!active && !disabled) e.currentTarget.style.background = 'var(--ms-bg-hover, rgba(255,255,255,0.08))'; }}
    onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent'; }}
    style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, padding: 0,
      borderRadius: 2, border: 'none', background: active ? 'var(--ms-accent, #007acc)' : 'transparent',
      color: active ? '#fff' : 'var(--ms-text-normal, #ccc)', cursor: disabled ? 'default' : 'pointer',
      opacity: disabled ? 0.35 : 1, flex: '0 0 auto',
    }}
  >
    {children}
  </button>
);

export const Divider = () => (<div style={{ width: 1, height: 18, background: 'var(--ms-border-color, #333)', margin: '0 4px', flex: '0 0 auto' }} />);