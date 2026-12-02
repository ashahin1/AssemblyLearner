// COE224: Assembly Language Studio - Settings Modal

import React, { useState } from 'react';
import { useUIStore, RegisterDisplayFormat } from '../store/uiStore';
import { useI18n } from '../i18n';
import { X, Settings, Moon, Sun, Tv, RotateCcw, AlertTriangle, BookOpen, Languages } from 'lucide-react';
import { PersistenceManager } from '../store/persistence';

export const SettingsModal: React.FC = () => {
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const { t, tNodes } = useI18n();
  const isSettingsOpen = useUIStore((s) => s.isSettingsOpen);
  const setIsSettingsOpen = useUIStore((s) => s.setIsSettingsOpen);
  const setIsHandbookOpen = useUIStore((s) => s.setIsHandbookOpen);
  const language = useUIStore((s) => s.language);
  const setLanguage = useUIStore((s) => s.setLanguage);
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const executionSpeedMs = useUIStore((s) => s.executionSpeedMs);
  const setExecutionSpeedMs = useUIStore((s) => s.setExecutionSpeedMs);
  const registerFormat = useUIStore((s) => s.registerFormat);
  const setRegisterFormat = useUIStore((s) => s.setRegisterFormat);
  const fontSize = useUIStore((s) => s.fontSize);
  const setFontSize = useUIStore((s) => s.setFontSize);
  const uiScale = useUIStore((s) => s.uiScale);
  const setUiScale = useUIStore((s) => s.setUiScale);

  if (!isSettingsOpen) return null;

  const UI_SCALE_PRESETS = [
    { label: t('settings.presets.p100'), value: 100 },
    { label: t('settings.presets.p115'), value: 115 },
    { label: t('settings.presets.p125'), value: 125 },
    { label: t('settings.presets.p140'), value: 140 },
    { label: t('settings.presets.p160'), value: 160 },
    { label: t('settings.presets.p180'), value: 180 },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto text-xs">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2 text-slate-200 font-bold text-sm">
            <Settings size={18} className="text-sky-400" />
            <span>{t('settings.title')}</span>
          </div>
          <button
            onClick={() => setIsSettingsOpen(false)}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Settings Body */}
        <div className="p-5 space-y-4">
          {/* Interface Language Selector */}
          <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-200">
              <Languages size={16} className="text-sky-400" />
              <span>{t('settings.languageLabel')}</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {t('settings.languageDescription')}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                onClick={() => setLanguage('en')}
                className={`py-1.5 px-3 rounded border text-xs font-semibold transition ${
                  language === 'en'
                    ? 'bg-sky-600 border-sky-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {t('settings.englishOption')}
              </button>
              <button
                onClick={() => setLanguage('ar')}
                className={`py-1.5 px-3 rounded border text-xs font-semibold transition ${
                  language === 'ar'
                    ? 'bg-sky-600 border-sky-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {t('settings.arabicOption')}
              </button>
            </div>
          </div>

          {/* Classroom TV & Global UI Zoom */}
          <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-slate-200">
                <Tv size={16} className="text-amber-400" />
                <span>{t('settings.tvScalingTitle')}</span>
              </div>
              <span dir="ltr" className="font-mono text-amber-400 font-bold bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                {uiScale}%
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              {t('settings.tvScalingDesc')}
            </p>

            <input
              type="range"
              min="80"
              max="200"
              step="5"
              value={uiScale}
              onChange={(e) => setUiScale(parseInt(e.target.value, 10))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>{t('settings.scaleCompact')}</span>
              <span>{t('settings.scaleDefault')}</span>
              <span>{t('settings.scaleTvRecommended')}</span>
              <span>{t('settings.scaleHuge')}</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {UI_SCALE_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => setUiScale(preset.value)}
                  className={`py-1 px-1.5 rounded border text-[11px] font-medium transition ${
                    uiScale === preset.value
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Code Editor Font Size */}
          <div>
            <div className="flex items-center justify-between mb-1.5 font-medium text-slate-300">
              <span>{t('settings.editorFontTitle')}</span>
              <span dir="ltr" className="font-mono text-sky-400 font-bold">{fontSize} px</span>
            </div>
            <input
              type="range"
              min="12"
              max="32"
              value={fontSize}
              onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
              className="w-full accent-sky-500 cursor-pointer"
            />
            <div dir="ltr" className="flex gap-1.5 mt-2">
              {[14, 18, 22, 26, 30].map((size) => (
                <button
                  key={size}
                  onClick={() => setFontSize(size)}
                  className={`flex-1 py-1 rounded border text-[11px] font-mono transition ${
                    fontSize === size
                      ? 'bg-sky-600 border-sky-400 text-white font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {size}px
                </button>
              ))}
            </div>
          </div>

          {/* Execution Speed */}
          <div>
            <div className="flex items-center justify-between mb-1.5 font-medium text-slate-300">
              <span>{t('settings.runSpeedTitle')}</span>
              <span className="text-sky-400 font-bold">{tNodes('settings.runSpeedUnit', { ms: executionSpeedMs })}</span>
            </div>
            <input
              type="range"
              min="50"
              max="1000"
              step="50"
              value={executionSpeedMs}
              onChange={(e) => setExecutionSpeedMs(parseInt(e.target.value, 10))}
              className="w-full accent-sky-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>{t('settings.speedFast')}</span>
              <span>{t('settings.speedSlow')}</span>
            </div>
          </div>

          {/* Register Display Format */}
          <div>
            <label className="block mb-1.5 font-medium text-slate-300">{t('settings.registerFormatTitle')}</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['hex', 'unsigned', 'signed', 'binary'] as RegisterDisplayFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setRegisterFormat(fmt)}
                  className={`py-1.5 rounded border text-center font-medium transition ${
                    registerFormat === fmt
                      ? 'bg-sky-600 border-sky-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t(`settings.registerFormats.${fmt}`)}
                </button>
              ))}
            </div>
          </div>

          {/* Theme Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <span className="font-medium text-slate-300">{t('settings.themeTitle')}</span>
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 transition"
            >
              {theme === 'dark' ? <Moon size={14} className="text-sky-400" /> : <Sun size={14} className="text-amber-400" />}
              <span>{theme === 'dark' ? t('settings.darkMode') : t('settings.lightMode')}</span>
            </button>
          </div>

          {/* Student Handbook Shortcut */}
          <div className="p-3.5 rounded-lg bg-sky-950/40 border border-sky-500/30 flex items-center justify-between">
            <div className="space-y-0.5 min-w-0 pe-3">
              <div className="flex items-center gap-1.5 font-bold text-sky-400">
                <BookOpen size={15} />
                <span>{t('settings.handbookTitle')}</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {t('settings.handbookDesc')}
              </p>
            </div>
            <button
              onClick={() => {
                setIsSettingsOpen(false);
                setIsHandbookOpen(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs transition shrink-0 shadow-sm"
            >
              {t('settings.openGuide')}
            </button>
          </div>

          {/* Global Reset / Clean Slate */}
          <div className="pt-3 border-t border-slate-800">
            <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-rose-500 dark:text-rose-400">
                  <RotateCcw size={15} />
                  <span>{t('settings.cleanSlateTitle')}</span>
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-700 dark:text-rose-300 font-semibold border border-rose-500/30">
                  {t('settings.factoryDefaults')}
                </span>
              </div>

              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                {t('settings.cleanSlateDesc')}
              </p>

              {!showConfirmReset ? (
                <button
                  onClick={() => setShowConfirmReset(true)}
                  className="w-full py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <RotateCcw size={13} />
                  <span>{t('settings.resetAllButton')}</span>
                </button>
              ) : (
                <div className="p-2.5 rounded bg-rose-950/40 border border-rose-500/40 space-y-2">
                  <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-300 text-[11px] font-bold">
                    <AlertTriangle size={14} className="shrink-0" />
                    <span>{t('settings.confirmResetWarning')}</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        PersistenceManager.clearAll();
                        const cleanUrl = window.location.pathname + '#/playground';
                        window.history.replaceState(null, '', cleanUrl);
                        window.location.reload();
                      }}
                      className="flex-1 py-1.5 px-3 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition shadow-sm"
                    >
                      {t('settings.confirmResetYes')}
                    </button>
                    <button
                      onClick={() => setShowConfirmReset(false)}
                      className="flex-1 py-1.5 px-3 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
                    >
                      {t('settings.cancel')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
