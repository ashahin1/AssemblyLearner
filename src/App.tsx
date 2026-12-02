// COE224: Assembly Language Studio - Root Application Component

import React from 'react';
import { HashRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { PlaygroundPage } from './playground/PlaygroundPage';
import { ModulesIndex } from './modules/ModulesIndex';
import { Ch1Page } from './modules/ch1/Ch1Page';
import { Ch2Page } from './modules/ch2/Ch2Page';
import { Ch3Page } from './modules/ch3/Ch3Page';
import { Ch4Page } from './modules/ch4/Ch4Page';
import { Ch5Page } from './modules/ch5/Ch5Page';
import { Ch6Page } from './modules/ch6/Ch6Page';
import { Ch7Page } from './modules/ch7/Ch7Page';
import { HandbookModal } from './playground/HandbookModal';
import { useUIStore } from './store/uiStore';
import { useI18n } from './i18n';
import { Cpu, Terminal, BookOpen, Sun, Moon, Tv, Maximize, Minimize, Plus, Minus, HelpCircle, Languages } from 'lucide-react';

const NavigationHeader: React.FC = () => {
  const location = useLocation();
  const { t, tNodes } = useI18n();
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const toggleLanguage = useUIStore((s) => s.toggleLanguage);
  const uiScale = useUIStore((s) => s.uiScale);
  const zoomIn = useUIStore((s) => s.zoomIn);
  const zoomOut = useUIStore((s) => s.zoomOut);
  const resetZoom = useUIStore((s) => s.resetZoom);
  const toggleTvMode = useUIStore((s) => s.toggleTvMode);
  const setIsHandbookOpen = useUIStore((s) => s.setIsHandbookOpen);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  React.useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const isPlayground = location.pathname.startsWith('/playground');
  const isChapters = location.pathname.startsWith('/chapters');

  return (
    <header className="h-[53px] bg-slate-900 border-b border-slate-800 px-2 sm:px-4 gap-2 flex items-center justify-between shadow-md shrink-0">
      {/* Brand */}
      <Link to="/playground" className="flex items-center gap-2.5 text-white font-extrabold text-sm tracking-tight group min-w-0">
        <div className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-tr from-sky-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-sky-600/30 group-hover:scale-105 transition">
          <Cpu size={18} />
        </div>
        <div className="hidden sm:flex flex-col">
          <span className="leading-none text-sky-400 font-bold">{t('header.brandTitle')}</span>
          <span className="hidden md:inline text-[10px] text-slate-400 font-normal">{t('header.brandSubtitle')}</span>
        </div>
      </Link>

      {/* Center Navigation Links */}
      <nav className="flex items-center gap-1 text-xs">
        <Link
          to="/playground"
          title={t('header.navIdeTitle')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
            isPlayground
              ? 'bg-sky-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <Terminal size={14} />
          <span className="hidden md:inline">{t('header.navIdeFull')}</span>
          <span className="md:hidden">{t('header.navIdeShort')}</span>
        </Link>

        <Link
          to="/chapters"
          title={t('header.navModulesTitle')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
            isChapters
              ? 'bg-sky-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <BookOpen size={14} />
          <span className="hidden md:inline">{tNodes('header.navModulesFull')}</span>
          <span className="md:hidden">{t('header.navModulesShort')}</span>
        </Link>

        <button
          onClick={() => setIsHandbookOpen(true)}
          title={t('header.navHandbookTitle')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition"
        >
          <HelpCircle size={14} className="text-sky-400" />
          <span className="hidden md:inline">{t('header.navHandbookFull')}</span>
          <span className="md:hidden">{t('header.navHandbookShort')}</span>
        </button>
      </nav>

      {/* Controls: Classroom TV, Zoom, Fullscreen, Language & Theme */}
      <div className="flex items-center gap-2">
        {/* Classroom presentation controls (hidden on phones) */}
        <div className="hidden md:flex items-center gap-2">
        {/* Classroom TV Mode Toggle Button */}
        <button
          onClick={toggleTvMode}
          title={uiScale >= 135 ? t('header.tvModeExitTitle') : t('header.tvModeEnterTitle')}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-semibold text-xs transition shadow-sm ${
            uiScale >= 135
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-amber-500/10'
              : 'bg-slate-800 text-slate-300 border-slate-700/60 hover:bg-slate-700 hover:text-white'
          }`}
        >
          <Tv size={15} className={uiScale >= 135 ? 'text-amber-400 animate-pulse' : 'text-slate-400'} />
          <span className="hidden sm:inline">{t('header.tvMode')}</span>
          {uiScale >= 135 && (
            <span dir="ltr" className="text-[10px] font-mono px-1 py-0.2 bg-amber-400 text-slate-950 font-bold rounded">
              {uiScale}%
            </span>
          )}
        </button>

        {/* Zoom Granular Control */}
        <div dir="ltr" className="flex items-center bg-slate-800 border border-slate-700/60 rounded-lg p-0.5 text-xs shadow-sm">
          <button
            onClick={zoomOut}
            disabled={uiScale <= 80}
            title={t('header.zoomOutTitle')}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-transparent transition"
          >
            <Minus size={13} />
          </button>
          <button
            onClick={resetZoom}
            title={t('header.zoomResetTitle')}
            className="px-1.5 py-0.5 text-[11px] font-mono font-bold text-slate-300 hover:text-sky-400 transition"
          >
            {uiScale}%
          </button>
          <button
            onClick={zoomIn}
            disabled={uiScale >= 200}
            title={t('header.zoomInTitle')}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-transparent transition"
          >
            <Plus size={13} />
          </button>
        </div>

        {/* Fullscreen Toggle */}
        <button
          onClick={toggleFullscreen}
          title={isFullscreen ? t('header.fullscreenExitTitle') : t('header.fullscreenEnterTitle')}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition border border-slate-700/60"
        >
          {isFullscreen ? <Minimize size={15} className="text-emerald-400" /> : <Maximize size={15} />}
        </button>
        </div>

        {/* Language Toggle */}
        <button
          onClick={toggleLanguage}
          title={t('common.languageToggleTitle')}
          aria-label={t('common.languageToggleTitle')}
          className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 hover:text-white transition border border-slate-700/60 text-xs font-semibold shrink-0"
        >
          <Languages size={14} />
          <span>{t('common.languageToggleLabel')}</span>
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? t('header.switchToLightTitle') : t('header.switchToDarkTitle')}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition border border-slate-700/60"
        >
          {theme === 'dark' ? <Moon size={15} className="text-sky-400" /> : <Sun size={15} className="text-amber-400" />}
        </button>
      </div>
    </header>
  );
};

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();

  React.useEffect(() => {
    window.scrollTo(0, 0);
    const mainEl = document.getElementById('main-content');
    if (mainEl) {
      mainEl.scrollTop = 0;
    }
  }, [pathname]);

  return null;
};

export const App: React.FC = () => {
  const language = useUIStore((s) => s.language);
  const setLanguage = useUIStore((s) => s.setLanguage);
  const theme = useUIStore((s) => s.theme);
  const setTheme = useUIStore((s) => s.setTheme);
  const uiScale = useUIStore((s) => s.uiScale);
  const setUiScale = useUIStore((s) => s.setUiScale);

  React.useEffect(() => {
    setLanguage(language);
    setTheme(theme);
    setUiScale(uiScale);
  }, []);

  return (
    <HashRouter>
      <ScrollToTop />
      <div className="app-shell bg-slate-950 text-slate-100 flex flex-col font-sans overflow-hidden">
        <NavigationHeader />
        <main id="main-content" className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <Routes>
            <Route path="/" element={<Navigate to="/playground" replace />} />
            <Route path="/playground" element={<PlaygroundPage />} />
            <Route path="/chapters" element={<div className="flex-1 min-h-0 overflow-y-auto"><ModulesIndex /></div>} />
            <Route path="/chapters/1" element={<div className="flex-1 min-h-0 overflow-y-auto"><Ch1Page /></div>} />
            <Route path="/chapters/2" element={<div className="flex-1 min-h-0 overflow-y-auto"><Ch2Page /></div>} />
            <Route path="/chapters/3" element={<div className="flex-1 min-h-0 overflow-y-auto"><Ch3Page /></div>} />
            <Route path="/chapters/4" element={<div className="flex-1 min-h-0 overflow-y-auto"><Ch4Page /></div>} />
            <Route path="/chapters/5" element={<div className="flex-1 min-h-0 overflow-y-auto"><Ch5Page /></div>} />
            <Route path="/chapters/6" element={<div className="flex-1 min-h-0 overflow-y-auto"><Ch6Page /></div>} />
            <Route path="/chapters/7" element={<div className="flex-1 min-h-0 overflow-y-auto"><Ch7Page /></div>} />
            <Route path="*" element={<Navigate to="/playground" replace />} />
          </Routes>
        </main>
        <HandbookModal />
      </div>
    </HashRouter>
  );
};

export default App;
