// COE224: Assembly Language Studio - IDE Toolbar

import React, { useState } from 'react';
import { useCPUStore } from '../store/cpuStore';
import { useUIStore } from '../store/uiStore';
import { PersistenceManager } from '../store/persistence';
import { useI18n } from '../i18n';
import {
  Play,
  Pause,
  StepForward,
  StepBack,
  RotateCcw,
  Share2,
  Settings,
  BookOpen,
  Check,
  HelpCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface ToolbarProps {
  currentCode: string;
  onOpenExamples: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({ currentCode, onOpenExamples }) => {
  const { t, tNodes } = useI18n();
  const assembleCode = useCPUStore((s) => s.assembleCode);
  const runContinuous = useCPUStore((s) => s.runContinuous);
  const stepForward = useCPUStore((s) => s.stepForward);
  const stepBackward = useCPUStore((s) => s.stepBackward);
  const pause = useCPUStore((s) => s.pause);
  const reset = useCPUStore((s) => s.reset);
  const isRunning = useCPUStore((s) => s.isRunning);
  const isAssembled = useCPUStore((s) => s.isAssembled);
  const isHalted = useCPUStore((s) => s.isHalted);
  const isCodeDirty = useCPUStore((s) => s.isCodeDirty);
  const currentStepIndex = useCPUStore((s) => s.currentStepIndex);
  const executionSpeedMs = useUIStore((s) => s.executionSpeedMs);
  const setIsSettingsOpen = useUIStore((s) => s.setIsSettingsOpen);
  const setIsHandbookOpen = useUIStore((s) => s.setIsHandbookOpen);

  const [copiedShare, setCopiedShare] = useState(false);

  const isStaleSession = isCodeDirty && currentStepIndex > 0;
  const isRestartNeeded = !isAssembled || isHalted || isCodeDirty;

  const handleRun = async () => {
    if (isRestartNeeded) {
      reset();
      const ok = assembleCode(currentCode);
      if (!ok) return;
    }
    runContinuous(executionSpeedMs);
  };

  const handleStep = async () => {
    if (isRestartNeeded) {
      reset();
      const ok = assembleCode(currentCode);
      if (!ok) return;
      return; // 2-Step Flow: Park at entry point (Line 1). User clicks Step again to execute Line 1.
    }
    stepForward();
  };

  const handleReset = () => {
    reset();
    assembleCode(currentCode);
  };

  const handleShare = () => {
    const url = PersistenceManager.encodeCodeToUrl(currentCode);
    navigator.clipboard.writeText(url);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-2 sm:px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs shadow-md shrink-0">
      {/* Execution Controls */}
      <div className="flex items-center gap-1.5">
        {!isRunning ? (
          <button
            onClick={handleRun}
            title={
              isCodeDirty
                ? t('toolbar.runTitleDirty')
                : isHalted
                ? t('toolbar.runTitleHalted')
                : t('toolbar.runTitleDefault')
            }
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition shadow-sm"
          >
            <Play size={14} fill="currentColor" />
            <span className="hidden sm:inline">{isRestartNeeded ? t('toolbar.restartAndRun') : t('toolbar.run')}</span>
            <span className="sm:hidden">{isRestartNeeded ? t('toolbar.restart') : t('toolbar.run')}</span>
          </button>
        ) : (
          <button
            onClick={pause}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white font-semibold transition shadow-sm"
          >
            <Pause size={14} fill="currentColor" />
            <span>{t('toolbar.pause')}</span>
          </button>
        )}

        <button
          onClick={handleStep}
          disabled={isRunning}
          title={
            isCodeDirty
              ? t('toolbar.stepTitleDirty')
              : isHalted
              ? t('toolbar.stepTitleHalted')
              : t('toolbar.stepTitleDefault')
          }
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md border transition ${
            isCodeDirty
              ? 'bg-amber-600/30 hover:bg-amber-600/40 text-amber-200 border-amber-500/50'
              : isHalted
              ? 'bg-sky-600/20 hover:bg-sky-600/30 text-sky-200 border-sky-500/40'
              : 'bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 border-slate-700'
          }`}
        >
          {isRestartNeeded ? <RotateCcw size={14} /> : <StepForward size={14} />}
          <span className="hidden sm:inline">{isRestartNeeded ? t('toolbar.restart') : t('toolbar.step')}</span>
          <span className="sm:hidden">{isRestartNeeded ? t('toolbar.restart') : t('toolbar.step')}</span>
        </button>

        <button
          onClick={stepBackward}
          disabled={isRunning || isStaleSession || currentStepIndex === 0}
          title={
            isStaleSession
              ? t('toolbar.backTitleStale')
              : currentStepIndex === 0
              ? t('toolbar.backTitleStart')
              : t('toolbar.backTitleDefault')
          }
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 border border-slate-700 transition"
        >
          <StepBack size={14} />
          <span className="hidden sm:inline">{t('toolbar.back')}</span>
        </button>

        <button
          onClick={handleReset}
          title={t('toolbar.resetTitle')}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
        >
          <RotateCcw size={14} />
          <span className="hidden sm:inline">{t('toolbar.reset')}</span>
        </button>
      </div>

      {/* Navigation & Tools */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenExamples}
          title={t('toolbar.examplesTitle')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 transition font-medium"
        >
          <BookOpen size={14} />
          <span className="hidden sm:inline">{t('toolbar.lectureExamples')}</span>
        </button>

        <Link
          to="/chapters"
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 border border-sky-500/30 transition font-medium"
        >
          <span>{tNodes('toolbar.interactiveModules')}</span>
        </Link>

        <button
          onClick={handleShare}
          title={t('toolbar.shareTitle')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 transition font-medium"
        >
          {copiedShare ? <Check size={14} className="text-emerald-400" /> : <Share2 size={14} />}
          <span className="hidden sm:inline">{copiedShare ? t('toolbar.copiedLink') : t('toolbar.share')}</span>
        </button>

        <button
          onClick={() => setIsHandbookOpen(true)}
          title={t('toolbar.handbookTitle')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 transition font-medium"
        >
          <HelpCircle size={14} />
          <span className="hidden sm:inline">{t('toolbar.handbook')}</span>
        </button>

        <button
          onClick={() => setIsSettingsOpen(true)}
          title={t('toolbar.settingsTitle')}
          aria-label={t('toolbar.settingsTitle')}
          className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700 transition"
        >
          <Settings size={15} />
        </button>
      </div>
    </div>
  );
};
