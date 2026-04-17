import React, { useState } from 'react';
import './styles/global.css';
import { LangProvider, useLang } from './i18n/LangContext';
import { LANG_OPTIONS } from './i18n/translations';
import Dashboard from './pages/Dashboard';
import Sales     from './pages/Sales';
import Expenses  from './pages/Expenses';
import Customers from './pages/Customers';
import Reports   from './pages/Reports';
import Settings  from './pages/Settings';

const NAV_KEYS = [
  { id: 'dashboard', key: 'nav_dashboard', icon: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg> },
  { id: 'sales',     key: 'nav_sales',     icon: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
  { id: 'expenses',  key: 'nav_expenses',  icon: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12V22H4V12"/><path d="M22 7H2v5h20V7z"/><path d="M12 22V7"/></svg> },
  { id: 'customers', key: 'nav_customers', icon: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> },
  { id: 'reports',   key: 'nav_reports',   icon: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg> },
  { id: 'settings',  key: 'nav_settings',  icon: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 1.81 2.44l-1.6 2.78a7 7 0 0 0-.55-.9l.34-4.32zM4.93 4.93l.34 4.32a7 7 0 0 0-.55.9L3.12 7.37A10 10 0 0 1 4.93 4.93zM21.44 15.73l-2.78-1.6a7 7 0 0 0 0-1.09l2.78-1.6a10 10 0 0 1 0 4.29zM2.56 15.73a10 10 0 0 1 0-4.29l2.78 1.6a7 7 0 0 0 0 1.09l-2.78 1.6zM4.93 19.07a10 10 0 0 1-1.81-2.44l1.6-2.78a7 7 0 0 0 .55.9l-.34 4.32zM19.07 19.07l-.34-4.32a7 7 0 0 0 .55-.9l1.6 2.78a10 10 0 0 1-1.81 2.44z"/></svg> },
];

const GLOBE_ICON = (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="2" y1="12" x2="22" y2="12"/>
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
  </svg>
);

const CHECK_ICON = (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

const WARN_ICON = (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
    <line x1="12" y1="9" x2="12" y2="13"/>
    <line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
);

// Confirm labels per language (since app hasn't switched yet, show both)
const CONFIRM_TEXT = {
  en: { title: 'Change Language?', body: 'The app will switch to', cancel: 'Cancel', confirm: 'Yes, Change' },
  ta: { title: 'மொழி மாற்றவா?',   body: 'பயன்பாடு மாறும்:',   cancel: 'ரத்து',  confirm: 'ஆம், மாற்று' },
  kn: { title: 'ಭಾಷೆ ಬದಲಿಸಲೇ?',   body: 'ಅಪ್ಲಿಕೇಶನ್ ಬದಲಾಗುತ್ತದೆ:', cancel: 'ರದ್ದು', confirm: 'ಹೌದು, ಬದಲಿಸಿ' },
};

const CSS = `
  @keyframes appfadein { from{opacity:0} to{opacity:1} }
  @keyframes langslide { from{transform:translateY(8px);opacity:0} to{transform:translateY(0);opacity:1} }
  @keyframes confirmpop { from{transform:scale(.94) translateY(8px);opacity:0} to{transform:scale(1) translateY(0);opacity:1} }

  /* Language flyout panel */
  .lang-flyout {
    position: absolute; bottom: 68px; left: 12px; right: 12px;
    background: #232340; border-radius: 12px;
    border: 1px solid rgba(255,255,255,.12);
    box-shadow: 0 12px 40px rgba(0,0,0,.4);
    padding: 12px; z-index: 100;
    animation: langslide .18s ease;
  }
  .lang-flyout-title {
    font-size: 10px; font-weight: 700; color: rgba(255,255,255,.35);
    text-transform: uppercase; letter-spacing: .8px;
    padding: 0 4px 8px; border-bottom: 1px solid rgba(255,255,255,.08);
    margin-bottom: 8px; display: flex; align-items: center; gap: 6px;
  }
  .lang-opt {
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 12px; border-radius: 8px; cursor: pointer;
    transition: background .12s; border: none; background: transparent;
    width: 100%; text-align: left;
  }
  .lang-opt:hover { background: rgba(255,255,255,.08); }
  .lang-opt.active { background: rgba(255,215,0,.12); }
  .lang-opt-left { display: flex; align-items: center; gap: 10px; }
  .lang-native { font-size: 14px; font-weight: 700; color: #fff; }
  .lang-label  { font-size: 11px; color: rgba(255,255,255,.4); margin-top: 1px; }
  .lang-check  { color: #ffd700; display: flex; }

  /* Sidebar lang trigger button */
  .lang-trigger {
    display: flex; align-items: center; gap: 9px;
    padding: 11px 16px; cursor: pointer; width: 100%;
    border: none; background: transparent; text-align: left;
    border-top: 1px solid rgba(255,255,255,.06);
    transition: background .12s;
  }
  .lang-trigger:hover { background: rgba(255,255,255,.05); }
  .lang-trigger .lt-ico { color: rgba(255,255,255,.45); display: flex; }
  .lang-trigger .lt-text { flex: 1; }
  .lang-trigger .lt-name { font-size: 13px; color: rgba(255,255,255,.7); font-weight: 500; }
  .lang-trigger .lt-sub  { font-size: 10.5px; color: rgba(255,255,255,.3); margin-top: 1px; }
  .lang-trigger .lt-chevron { color: rgba(255,255,255,.25); display: flex; transition: transform .15s; }
  .lang-trigger .lt-chevron.open { transform: rotate(180deg); }

  /* Confirmation modal */
  .confirm-bg {
    position: fixed; inset: 0; background: rgba(8,12,24,.6);
    display: flex; align-items: center; justify-content: center;
    z-index: 2000; backdrop-filter: blur(4px);
    animation: appfadein .15s;
  }
  .confirm-box {
    background: #fff; border-radius: 16px; width: 380px; max-width: 92vw;
    box-shadow: 0 32px 80px rgba(0,0,0,.25);
    animation: confirmpop .2s ease;
    overflow: hidden;
  }
  .confirm-top {
    background: linear-gradient(135deg, #1a1a2e 0%, #2d2d4e 100%);
    padding: 28px 28px 22px;
    display: flex; flex-direction: column; align-items: center; gap: 12px;
  }
  .confirm-icon { color: #ffd700; }
  .confirm-title { font-size: 18px; font-weight: 800; color: #fff; text-align: center; }
  .confirm-body-wrap { padding: 22px 28px 24px; }
  .confirm-desc { font-size: 14px; color: #6b7280; text-align: center; line-height: 1.6; margin-bottom: 20px; }
  .confirm-lang-preview {
    display: flex; align-items: center; justify-content: center; gap: 14px;
    background: #f8f9fb; border-radius: 12px; padding: 16px;
    margin-bottom: 22px; border: 1.5px solid #edf0f4;
  }
  .clp-from { text-align: center; }
  .clp-native { font-size: 22px; font-weight: 900; color: #1a1a2e; }
  .clp-label  { font-size: 11px; color: #9ca3af; text-transform: uppercase; letter-spacing: .5px; margin-top: 3px; }
  .clp-arrow  { color: #c0c8d4; display: flex; flex-shrink: 0; }
  .clp-to { text-align: center; }
  .clp-to .clp-native { color: #c0a840; }
  .confirm-btns { display: flex; gap: 10px; }
  .confirm-cancel {
    flex: 1; padding: 12px; border-radius: 10px;
    border: 2px solid #e2e8f0; background: #fff;
    font-size: 14px; font-weight: 600; color: #64748b;
    cursor: pointer; transition: all .15s;
  }
  .confirm-cancel:hover { background: #f8fafc; }
  .confirm-ok {
    flex: 1; padding: 12px; border-radius: 10px; border: none;
    background: #1a1a2e; color: #ffd700;
    font-size: 14px; font-weight: 800; cursor: pointer; transition: all .15s;
    display: flex; align-items: center; justify-content: center; gap: 7px;
  }
  .confirm-ok:hover { background: #2d2d4e; }
`;

function LangConfirmModal({ from, to, onConfirm, onCancel }) {
  const fromOpt = LANG_OPTIONS.find(l => l.code === from);
  const toOpt   = LANG_OPTIONS.find(l => l.code === to);
  // Show text in BOTH current and target language
  const cur  = CONFIRM_TEXT[from] || CONFIRM_TEXT.en;
  const next = CONFIRM_TEXT[to]   || CONFIRM_TEXT.en;

  return (
    <div className="confirm-bg" onClick={e => { if (e.target.classList.contains('confirm-bg')) onCancel(); }}>
      <div className="confirm-box">
        <div className="confirm-top">
          <span className="confirm-icon">{WARN_ICON}</span>
          <div className="confirm-title">
            {cur.title}
            {from !== to && <div style={{ fontSize: 13, color: 'rgba(255,215,0,.6)', marginTop: 4 }}>{next.title}</div>}
          </div>
        </div>
        <div className="confirm-body-wrap">
          <p className="confirm-desc">
            {cur.body} <strong style={{ color:'#1a1a2e' }}>{toOpt?.native} ({toOpt?.label})</strong>
            <br/>
            <span style={{ fontSize: 12, color: '#b0b8c4' }}>
              {next.body} <strong>{fromOpt?.native}</strong> → <strong style={{ color:'#c0a840' }}>{toOpt?.native}</strong>
            </span>
          </p>

          <div className="confirm-lang-preview">
            <div className="clp-from">
              <div className="clp-native">{fromOpt?.native}</div>
              <div className="clp-label">{fromOpt?.label}</div>
            </div>
            <span className="clp-arrow">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </span>
            <div className="clp-to">
              <div className="clp-native">{toOpt?.native}</div>
              <div className="clp-label">{toOpt?.label}</div>
            </div>
          </div>

          <div className="confirm-btns">
            <button className="confirm-cancel" onClick={onCancel}>
              {cur.cancel} / {next.cancel}
            </button>
            <button className="confirm-ok" onClick={onConfirm}>
              {CHECK_ICON}
              {cur.confirm}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AppInner() {
  const [page, setPage]         = useState('dashboard');
  const [langOpen, setLangOpen] = useState(false);
  const [pendingLang, setPending] = useState(null); // lang code awaiting confirm
  const { t, lang, setLang }    = useLang();

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <Dashboard />;
      case 'sales':     return <Sales />;
      case 'expenses':  return <Expenses />;
      case 'customers': return <Customers />;
      case 'reports':   return <Reports />;
      case 'settings':  return <Settings />;
      default:          return <Dashboard />;
    }
  };

  const currentNav  = NAV_KEYS.find(n => n.id === page);
  const currentLang = LANG_OPTIONS.find(l => l.code === lang);

  const handleLangClick = (code) => {
    if (code === lang) { setLangOpen(false); return; }
    setPending(code);
    setLangOpen(false);
  };

  const confirmChange = () => {
    setLang(pendingLang);
    setPending(null);
  };

  const cancelChange = () => setPending(null);

  return (
    <>
      <style>{CSS}</style>
      <div className="app" onClick={() => langOpen && setLangOpen(false)}>

        {/* ── Sidebar ── */}
        <aside className="sidebar" style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
          <div className="sidebar-logo">
            <h2>⚜ Silver Billing</h2>
            <p>{t('app_tagline')}</p>
          </div>

          <nav style={{ flex: 1 }}>
            {NAV_KEYS.map(n => (
              <div key={n.id} className={`nav-item ${page === n.id ? 'active' : ''}`} onClick={() => setPage(n.id)}>
                <span className="icon">{n.icon}</span>
                {t(n.key)}
              </div>
            ))}
          </nav>

          {/* Language flyout panel */}
          {langOpen && (
            <div className="lang-flyout" onClick={e => e.stopPropagation()}>
              <div className="lang-flyout-title">
                {GLOBE_ICON} {t('st_lang_label')}
              </div>
              {LANG_OPTIONS.map(opt => (
                <button
                  key={opt.code}
                  className={`lang-opt ${lang === opt.code ? 'active' : ''}`}
                  onClick={() => handleLangClick(opt.code)}
                >
                  <div className="lang-opt-left">
                    <div>
                      <div className="lang-native">{opt.native}</div>
                      <div className="lang-label">{opt.label}</div>
                    </div>
                  </div>
                  {lang === opt.code && <span className="lang-check">{CHECK_ICON}</span>}
                </button>
              ))}
            </div>
          )}

          {/* Language trigger at sidebar bottom */}
          <button className="lang-trigger" onClick={() => setLangOpen(o => !o)}>
            <span className="lt-ico">{GLOBE_ICON}</span>
            <div className="lt-text">
              <div className="lt-name">{currentLang?.native}</div>
              <div className="lt-sub">{currentLang?.label}</div>
            </div>
            <span className={`lt-chevron ${langOpen ? 'open' : ''}`}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <polyline points="18 15 12 9 6 15"/>
              </svg>
            </span>
          </button>
        </aside>

        {/* ── Main ── */}
        <div className="main">
          <div className="topbar">
            <h1>{currentNav ? t(currentNav.key) : ''}</h1>
            <span style={{ fontSize: 12, color: '#aaa' }}>
              {new Date().toLocaleDateString(
                lang === 'ta' ? 'ta-IN' : lang === 'kn' ? 'kn-IN' : 'en-IN',
                { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
              )}
            </span>
          </div>
          <div className="page">{renderPage()}</div>
        </div>
      </div>

      {/* ── Confirmation modal ── */}
      {pendingLang && (
        <LangConfirmModal
          from={lang}
          to={pendingLang}
          onConfirm={confirmChange}
          onCancel={cancelChange}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <LangProvider>
      <AppInner />
    </LangProvider>
  );
}