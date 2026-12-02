// COE224: Assembly Language Studio - Student Handbook & IDE Guide Modal
// Buraydah Private Colleges • Department of Computer Engineering

import React, { useState } from 'react';
import { useUIStore } from '../store/uiStore';
import { useI18n } from '../i18n';
import {
  X,
  BookOpen,
  Terminal,
  Cpu,
  Layers,
  Play,
  RotateCcw,
  StepForward,
  StepBack,
  Share2,
  Tv,
  CheckCircle,
  Sparkles,
  Info,
  Code2,
} from 'lucide-react';

type HandbookTab = 'quickstart' | 'tour' | 'masm' | 'debugging' | 'devices';

export const HandbookModal: React.FC = () => {
  const { t } = useI18n();
  const isHandbookOpen = useUIStore((s) => s.isHandbookOpen);
  const setIsHandbookOpen = useUIStore((s) => s.setIsHandbookOpen);
  const [activeTab, setActiveTab] = useState<HandbookTab>('quickstart');

  if (!isHandbookOpen) return null;

  const TABS: Array<{ id: HandbookTab; label: string; icon: React.ReactNode }> = [
    { id: 'quickstart', label: t('handbook.tabs.quickstart'), icon: <Sparkles size={15} /> },
    { id: 'tour', label: t('handbook.tabs.tour'), icon: <Cpu size={15} /> },
    { id: 'masm', label: t('handbook.tabs.masm'), icon: <BookOpen size={15} /> },
    { id: 'debugging', label: t('handbook.tabs.debugging'), icon: <Terminal size={15} /> },
    { id: 'devices', label: t('handbook.tabs.devices'), icon: <Tv size={15} /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl max-w-4xl w-full h-[90vh] flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-slate-950 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-sky-600/30 shrink-0">
              <BookOpen size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight flex items-center gap-2 truncate">
                <span>{t('handbook.title')}</span>
                <span dir="ltr" className="hidden sm:inline-block text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-950 text-sky-400 border border-sky-800 font-semibold">
                  {t('handbook.version')}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {t('handbook.subtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsHandbookOpen(false)}
            title={t('handbook.closeTitle')}
            aria-label={t('handbook.closeTitle')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-3 sm:px-6 py-2 bg-slate-950/60 border-b border-slate-800/80 overflow-x-auto shrink-0 scrollbar-none text-xs">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-sm font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Handbook Content Area */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6 text-slate-300 text-xs sm:text-sm leading-relaxed">
          {/* TAB 1: QUICK START */}
          {activeTab === 'quickstart' && (
            <div className="space-y-6">
              <div className="bg-sky-950/40 border border-sky-500/30 rounded-xl p-4 sm:p-5 text-sky-100">
                <h3 className="text-base font-bold text-sky-400 mb-2 flex items-center gap-2">
                  <Sparkles size={18} />
                  <span>{t('handbook.t1.welcomeTitle')}</span>
                </h3>
                <p className="text-slate-300 leading-relaxed text-xs sm:text-sm">
                  {t('handbook.t1.welcomeBody')}
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-sky-500 text-slate-950 font-extrabold flex items-center justify-center text-xs">1</span>
                  <span>{t('handbook.t1.stepsTitle')}</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-800/60 border border-slate-700/60 rounded-lg p-3">
                    <div className="font-semibold text-slate-100 mb-1 flex items-center gap-1.5">
                      <Code2 size={14} className="text-sky-400" />
                      <span>{t('handbook.t1.s1Title')}</span>
                    </div>
                    <p className="text-slate-400">{t('handbook.t1.s1Body')}</p>
                  </div>
                  <div className="bg-slate-800/60 border border-slate-700/60 rounded-lg p-3">
                    <div className="font-semibold text-slate-100 mb-1 flex items-center gap-1.5">
                      <StepForward size={14} className="text-amber-400" />
                      <span>{t('handbook.t1.s2Title')}</span>
                    </div>
                    <p className="text-slate-400">{t('handbook.t1.s2Body')}</p>
                  </div>
                  <div className="bg-slate-800/60 border border-slate-700/60 rounded-lg p-3">
                    <div className="font-semibold text-slate-100 mb-1 flex items-center gap-1.5">
                      <Cpu size={14} className="text-emerald-400" />
                      <span>{t('handbook.t1.s3Title')}</span>
                    </div>
                    <p className="text-slate-400">{t('handbook.t1.s3Body')}</p>
                  </div>
                  <div className="bg-slate-800/60 border border-slate-700/60 rounded-lg p-3">
                    <div className="font-semibold text-slate-100 mb-1 flex items-center gap-1.5">
                      <Play size={14} className="text-teal-400" />
                      <span>{t('handbook.t1.s4Title')}</span>
                    </div>
                    <p className="text-slate-400">{t('handbook.t1.s4Body')}</p>
                  </div>
                </div>
              </div>

              {/* The 2-Step Restart Flow Feature */}
              <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-2">
                <h4 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <RotateCcw size={16} />
                  <span>{t('handbook.t1.restartTitle')}</span>
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">{t('handbook.t1.restartLead')}</p>
                <div className="space-y-1.5 text-xs text-slate-300">
                  <div className="flex items-start gap-2">
                    <span className="font-bold text-amber-400 shrink-0">{t('handbook.t1.press1Label')}</span>
                    <span>{t('handbook.t1.press1Desc')}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="font-bold text-emerald-400 shrink-0">{t('handbook.t1.press2Label')}</span>
                    <span>{t('handbook.t1.press2Desc')}</span>
                  </div>
                </div>
              </div>

              {/* Standard Starter Code Template */}
              <div>
                <h4 className="text-sm font-bold text-white mb-2">{t('handbook.t1.templateTitle')}</h4>
                <pre dir="ltr" className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 font-mono text-xs text-sky-300 overflow-x-auto leading-relaxed text-left">
{`INCLUDE Irvine32.inc

.data
    val1 DWORD 25
    val2 DWORD 15

.code
main PROC
    mov  eax, val1      ; EAX = 25
    add  eax, val2      ; EAX = 25 + 15 = 40
    call DumpRegs       ; Display registers & flags in console
    exit                ; Terminate execution cleanly
main ENDP
END main`}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 2: IDE & PANELS TOUR */}
          {activeTab === 'tour' && (
            <div className="space-y-6">
              <div className="border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white mb-1">{t('handbook.t2.heading')}</h3>
                <p className="text-slate-400 text-xs">{t('handbook.t2.sub')}</p>
              </div>

              {/* Top Toolbar */}
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-sky-400 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400"></span>
                  <span>{t('handbook.t2.s1Title')}</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 bg-slate-800/60 rounded border border-slate-700/60">
                    <span className="font-semibold text-emerald-400">{t('handbook.t2.tbRunTitle')}</span> {t('handbook.t2.tbRunBody')}
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded border border-slate-700/60">
                    <span className="font-semibold text-sky-400">{t('handbook.t2.tbStepTitle')}</span> {t('handbook.t2.tbStepBody')}
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded border border-slate-700/60">
                    <span className="font-semibold text-amber-400">{t('handbook.t2.tbBackTitle')}</span> {t('handbook.t2.tbBackBody')}
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded border border-slate-700/60">
                    <span className="font-semibold text-rose-400">{t('handbook.t2.tbResetTitle')}</span> {t('handbook.t2.tbResetBody')}
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded border border-slate-700/60">
                    <span className="font-semibold text-teal-400">{t('handbook.t2.tbExTitle')}</span> {t('handbook.t2.tbExBody')}
                  </div>
                  <div className="p-2.5 bg-slate-800/60 rounded border border-slate-700/60">
                    <span className="font-semibold text-amber-300">{t('handbook.t2.tbShareTitle')}</span> {t('handbook.t2.tbShareBody')}
                  </div>
                </div>
              </div>

              {/* Code Editor */}
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-teal-400 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-400"></span>
                  <span>{t('handbook.t2.s2Title')}</span>
                </h4>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-300 ms-2">
                  <li><strong>{t('handbook.t2.ed1Label')}</strong> {t('handbook.t2.ed1Body')}</li>
                  <li><strong>{t('handbook.t2.ed2Label')}</strong> {t('handbook.t2.ed2Body')}</li>
                  <li><strong>{t('handbook.t2.ed3Label')}</strong> {t('handbook.t2.ed3Body')}</li>
                  <li><strong>{t('handbook.t2.ed4Label')}</strong> {t('handbook.t2.ed4Body')}</li>
                </ul>
              </div>

              {/* CPU Registers Panel */}
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                  <span>{t('handbook.t2.s3Title')}</span>
                </h4>
                <p className="text-xs text-slate-400">{t('handbook.t2.regIntro')}</p>
                <div className="bg-slate-800/60 p-3 rounded-lg border border-slate-700/60 text-xs space-y-1.5">
                  <div><strong>{t('handbook.t2.regSubLabel')}</strong> {t('handbook.t2.regSubBody')}</div>
                  <div><strong>{t('handbook.t2.regFmtLabel')}</strong> {t('handbook.t2.regFmtBody')}</div>
                  <div><strong>{t('handbook.t2.regGlowLabel')}</strong> {t('handbook.t2.regGlowBody')}</div>
                </div>
              </div>

              {/* Status Flags Panel */}
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-rose-400 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
                  <span>{t('handbook.t2.s4Title')}</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="p-2 bg-slate-800/60 rounded border border-slate-700/60">
                    <span className="font-bold text-rose-400">{t('handbook.t2.zfLabel')}</span> {t('handbook.t2.zfDesc')}
                  </div>
                  <div className="p-2 bg-slate-800/60 rounded border border-slate-700/60">
                    <span className="font-bold text-amber-400">{t('handbook.t2.cfLabel')}</span> {t('handbook.t2.cfDesc')}
                  </div>
                  <div className="p-2 bg-slate-800/60 rounded border border-slate-700/60">
                    <span className="font-bold text-sky-400">{t('handbook.t2.sfLabel')}</span> {t('handbook.t2.sfDesc')}
                  </div>
                  <div className="p-2 bg-slate-800/60 rounded border border-slate-700/60">
                    <span className="font-bold text-purple-400">{t('handbook.t2.ofLabel')}</span> {t('handbook.t2.ofDesc')}
                  </div>
                  <div className="p-2 bg-slate-800/60 rounded border border-slate-700/60">
                    <span className="font-bold text-teal-400">{t('handbook.t2.pfLabel')}</span> {t('handbook.t2.pfDesc')}
                  </div>
                  <div className="p-2 bg-slate-800/60 rounded border border-slate-700/60">
                    <span className="font-bold text-emerald-400">{t('handbook.t2.afLabel')}</span> {t('handbook.t2.afDesc')}
                  </div>
                </div>
                <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-xs text-sky-300">
                  💡 <strong>{t('handbook.t2.diagBoxLabel')}</strong> {t('handbook.t2.diagBoxBody')}
                </div>
              </div>

              {/* Memory & Stack Panels */}
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-indigo-400 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-400"></span>
                  <span>{t('handbook.t2.s5Title')}</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-800/60 p-3 rounded-lg border border-slate-700/60 space-y-1.5">
                    <h5 className="font-semibold text-slate-100">{t('handbook.t2.memTitle')}</h5>
                    <p className="text-slate-400">{t('handbook.t2.memBody')}</p>
                    <div dir="ltr" className="font-mono text-[11px] text-amber-300 bg-slate-950 p-1 rounded text-left">
                      {t('handbook.t2.memExample')}
                    </div>
                  </div>
                  <div className="bg-slate-800/60 p-3 rounded-lg border border-slate-700/60 space-y-1.5">
                    <h5 className="font-semibold text-slate-100">{t('handbook.t2.stackTitle')}</h5>
                    <p className="text-slate-400">{t('handbook.t2.stackBody')}</p>
                  </div>
                </div>
                <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[11px] text-slate-400">
                  💡 <strong className="text-slate-200">{t('handbook.t2.virtAddrLabel')}</strong> {t('handbook.t2.virtAddrBody')}
                </div>
              </div>

              {/* Console Output */}
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                  <span>{t('handbook.t2.s6Title')}</span>
                </h4>
                <p className="text-xs text-slate-300">{t('handbook.t2.consoleBody')}</p>
              </div>
            </div>
          )}

          {/* TAB 3: MASM & IRVINE32 REFERENCE */}
          {activeTab === 'masm' && (
            <div className="space-y-6">
              <div className="border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white mb-1">{t('handbook.t3.heading')}</h3>
                <p className="text-slate-400 text-xs">{t('handbook.t3.sub')}</p>
              </div>

              {/* Data Types */}
              <div>
                <h4 className="text-sm font-bold text-sky-400 mb-2">{t('handbook.t3.s1Title')}</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start border border-slate-800 rounded">
                    <thead className="bg-slate-950 text-slate-300 font-semibold border-b border-slate-800">
                      <tr>
                        <th className="p-2">{t('handbook.t3.colDir')}</th>
                        <th className="p-2">{t('handbook.t3.colSize')}</th>
                        <th className="p-2">{t('handbook.t3.colEx')}</th>
                        <th className="p-2">{t('handbook.t3.colDesc')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-[11px]">
                      <tr>
                        <td dir="ltr" className="p-2 font-mono text-amber-300 font-bold text-left">BYTE</td>
                        <td className="p-2 text-slate-400">{t('handbook.t3.byteSize')}</td>
                        <td dir="ltr" className="p-2 font-mono text-sky-300 text-left">age BYTE 21</td>
                        <td className="p-2 font-sans text-slate-300">{t('handbook.t3.byteDesc')}</td>
                      </tr>
                      <tr>
                        <td dir="ltr" className="p-2 font-mono text-amber-300 font-bold text-left">WORD</td>
                        <td className="p-2 text-slate-400">{t('handbook.t3.wordSize')}</td>
                        <td dir="ltr" className="p-2 font-mono text-sky-300 text-left">count WORD 1000</td>
                        <td className="p-2 font-sans text-slate-300">{t('handbook.t3.wordDesc')}</td>
                      </tr>
                      <tr>
                        <td dir="ltr" className="p-2 font-mono text-amber-300 font-bold text-left">DWORD</td>
                        <td className="p-2 text-slate-400">{t('handbook.t3.dwordSize')}</td>
                        <td dir="ltr" className="p-2 font-mono text-sky-300 text-left">total DWORD 50000</td>
                        <td className="p-2 font-sans text-slate-300">{t('handbook.t3.dwordDesc')}</td>
                      </tr>
                      <tr>
                        <td dir="ltr" className="p-2 font-mono text-teal-300 font-bold text-left">DUP</td>
                        <td className="p-2 text-slate-400">{t('handbook.t3.dupSize')}</td>
                        <td dir="ltr" className="p-2 font-mono text-sky-300 text-left">arr DWORD 5 DUP(0)</td>
                        <td className="p-2 font-sans text-slate-300">{t('handbook.t3.dupDesc')}</td>
                      </tr>
                      <tr>
                        <td dir="ltr" className="p-2 font-mono text-teal-300 font-bold text-left">OFFSET</td>
                        <td className="p-2 text-slate-400">{t('handbook.t3.offsetSize')}</td>
                        <td dir="ltr" className="p-2 font-mono text-sky-300 text-left">mov edx, OFFSET str</td>
                        <td className="p-2 font-sans text-slate-300">{t('handbook.t3.offsetDesc')}</td>
                      </tr>
                      <tr>
                        <td dir="ltr" className="p-2 font-mono text-purple-300 font-bold text-left">$ / = / EQU / TEXTEQU</td>
                        <td className="p-2 text-slate-400">{t('handbook.t3.constSize')}</td>
                        <td dir="ltr" className="p-2 font-mono text-sky-300 text-left">Len = ($ - list)</td>
                        <td className="p-2 font-sans text-slate-300">{t('handbook.t3.constDesc')}</td>
                      </tr>
                      <tr>
                        <td dir="ltr" className="p-2 font-mono text-purple-300 font-bold text-left">.DATA? / ALIGN / LABEL / COMMENT</td>
                        <td className="p-2 text-slate-400">{t('handbook.t3.layoutSize')}</td>
                        <td dir="ltr" className="p-2 font-mono text-sky-300 text-left">ALIGN 4 / v16 LABEL WORD</td>
                        <td className="p-2 font-sans text-slate-300">{t('handbook.t3.layoutDesc')}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Strict MASM Rules Callout */}
              <div className="bg-amber-950/30 border border-amber-500/40 rounded-lg p-3 text-xs space-y-1">
                <h4 className="font-bold text-amber-300">{t('handbook.t3.strictTitle')}</h4>
                <p className="text-slate-300 leading-relaxed">{t('handbook.t3.strictBody')}</p>
              </div>

              {/* Supported Instructions */}
              <div>
                <h4 className="text-sm font-bold text-amber-400 mb-2">{t('handbook.t3.s2Title')}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-800/60 p-3 rounded border border-slate-700/60 space-y-1">
                    <span className="font-bold text-sky-300">{t('handbook.t3.cDataTitle')}</span>
                    <p dir="ltr" className="font-mono text-[11px] text-slate-300 text-left">MOV, MOVZX, MOVSX, XCHG, PUSH, POP, LEA, LAHF, SAHF</p>
                    <p className="text-slate-400 text-[11px]">{t('handbook.t3.cDataDesc')}</p>
                  </div>
                  <div className="bg-slate-800/60 p-3 rounded border border-slate-700/60 space-y-1">
                    <span className="font-bold text-emerald-300">{t('handbook.t3.cArithTitle')}</span>
                    <p dir="ltr" className="font-mono text-[11px] text-slate-300 text-left">ADD, SUB, ADC, SBB, INC, DEC, NEG, MUL, IMUL, DIV, IDIV, CLC, STC, CMC</p>
                    <p className="text-slate-400 text-[11px]">{t('handbook.t3.cArithDesc')}</p>
                  </div>
                  <div className="bg-slate-800/60 p-3 rounded border border-slate-700/60 space-y-1">
                    <span className="font-bold text-purple-300">{t('handbook.t3.cLogicTitle')}</span>
                    <p dir="ltr" className="font-mono text-[11px] text-slate-300 text-left">AND, OR, XOR, NOT, TEST</p>
                    <p className="text-slate-400 text-[11px]">{t('handbook.t3.cLogicDesc')}</p>
                  </div>
                  <div className="bg-slate-800/60 p-3 rounded border border-slate-700/60 space-y-1">
                    <span className="font-bold text-teal-300">{t('handbook.t3.cShiftTitle')}</span>
                    <p dir="ltr" className="font-mono text-[11px] text-slate-300 text-left">SHL, SHR, SAL, SAR, ROL, ROR, RCL, RCR, SHLD, SHRD</p>
                    <p className="text-slate-400 text-[11px]">{t('handbook.t3.cShiftDesc')}</p>
                  </div>
                  <div className="bg-slate-800/60 p-3 rounded border border-slate-700/60 space-y-1">
                    <span className="font-bold text-rose-300">{t('handbook.t3.cCmpTitle')}</span>
                    <p dir="ltr" className="font-mono text-[11px] text-slate-300 text-left">CMP, JMP, JE, JNE, JG, JL, JA, JB, JP, JNP, JCXZ, JECXZ</p>
                    <p className="text-slate-400 text-[11px]">{t('handbook.t3.cCmpDesc')}</p>
                  </div>
                  <div className="bg-slate-800/60 p-3 rounded border border-slate-700/60 space-y-1">
                    <span className="font-bold text-amber-300">{t('handbook.t3.cLoopTitle')}</span>
                    <p dir="ltr" className="font-mono text-[11px] text-slate-300 text-left">LOOP, LOOPE, LOOPNE, CALL, RET, PROC USES</p>
                    <p className="text-slate-400 text-[11px]">{t('handbook.t3.cLoopDesc')}</p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">{t('handbook.t3.conceptualNote')}</p>
              </div>

              {/* Irvine32 Library Procedures */}
              <div>
                <h4 className="text-sm font-bold text-emerald-400 mb-2">{t('handbook.t3.s3Title')}</h4>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs space-y-2">
                  <div><bdi dir="ltr" className="font-mono font-bold text-sky-300">WriteString:</bdi> {t('handbook.t3.iWriteString')}</div>
                  <div><bdi dir="ltr" className="font-mono font-bold text-sky-300">WriteInt / WriteDec:</bdi> {t('handbook.t3.iWriteInt')}</div>
                  <div><bdi dir="ltr" className="font-mono font-bold text-sky-300">WriteHex / WriteBin / WriteHexB / WriteBinB:</bdi> {t('handbook.t3.iWriteHex')}</div>
                  <div><bdi dir="ltr" className="font-mono font-bold text-sky-300">WriteChar:</bdi> {t('handbook.t3.iWriteChar')}</div>
                  <div><bdi dir="ltr" className="font-mono font-bold text-sky-300">Crlf:</bdi> {t('handbook.t3.iCrlf')}</div>
                  <div><bdi dir="ltr" className="font-mono font-bold text-sky-300">ReadInt / ParseDecimal32 / ParseInteger32:</bdi> {t('handbook.t3.iReadInt')}</div>
                  <div><bdi dir="ltr" className="font-mono font-bold text-sky-300">ReadString / IsDigit:</bdi> {t('handbook.t3.iReadString')}</div>
                  <div><bdi dir="ltr" className="font-mono font-bold text-sky-300">Str_length / Str_compare / Str_copy / Str_trim / Str_ucase:</bdi> {t('handbook.t3.iStrings')}</div>
                  <div><bdi dir="ltr" className="font-mono font-bold text-sky-300">DumpRegs:</bdi> {t('handbook.t3.iDumpRegs')}</div>
                  <div><bdi dir="ltr" className="font-mono font-bold text-sky-300">DumpMem:</bdi> {t('handbook.t3.iDumpMem')}</div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DEBUGGING GUIDE */}
          {activeTab === 'debugging' && (
            <div className="space-y-6">
              <div className="border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white mb-1">{t('handbook.t4.heading')}</h3>
                <p className="text-slate-400 text-xs">{t('handbook.t4.sub')}</p>
              </div>

              <div className="space-y-3">
                <div className="bg-slate-800/60 p-3.5 rounded-lg border border-slate-700/60 space-y-1">
                  <h4 className="font-bold text-sky-400 text-xs sm:text-sm flex items-center gap-1.5">
                    <CheckCircle size={15} />
                    <span>{t('handbook.t4.tech1Title')}</span>
                  </h4>
                  <p className="text-xs text-slate-300">{t('handbook.t4.tech1Body')}</p>
                </div>

                <div className="bg-slate-800/60 p-3.5 rounded-lg border border-slate-700/60 space-y-1">
                  <h4 className="font-bold text-amber-400 text-xs sm:text-sm flex items-center gap-1.5">
                    <StepBack size={15} />
                    <span>{t('handbook.t4.tech2Title')}</span>
                  </h4>
                  <p className="text-xs text-slate-300">{t('handbook.t4.tech2Body')}</p>
                </div>

                <div className="bg-slate-800/60 p-3.5 rounded-lg border border-slate-700/60 space-y-1">
                  <h4 className="font-bold text-teal-400 text-xs sm:text-sm flex items-center gap-1.5">
                    <RotateCcw size={15} />
                    <span>{t('handbook.t4.tech3Title')}</span>
                  </h4>
                  <p className="text-xs text-slate-300">{t('handbook.t4.tech3Body')}</p>
                </div>

                <div className="bg-slate-800/60 p-3.5 rounded-lg border border-slate-700/60 space-y-1">
                  <h4 className="font-bold text-rose-400 text-xs sm:text-sm flex items-center gap-1.5">
                    <Info size={15} />
                    <span>{t('handbook.t4.tech4Title')}</span>
                  </h4>
                  <p className="text-xs text-slate-300">{t('handbook.t4.tech4Body')}</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: DEVICES & PRESENTATION */}
          {activeTab === 'devices' && (
            <div className="space-y-6">
              <div className="border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white mb-1">{t('handbook.t5.heading')}</h3>
                <p className="text-slate-400 text-xs">{t('handbook.t5.sub')}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-800/60 p-3.5 rounded-lg border border-slate-700/60 space-y-1.5">
                  <h4 className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Tv size={15} />
                    <span>{t('handbook.t5.tvTitle')}</span>
                  </h4>
                  <p className="text-slate-400">{t('handbook.t5.tvBody')}</p>
                </div>

                <div className="bg-slate-800/60 p-3.5 rounded-lg border border-slate-700/60 space-y-1.5">
                  <h4 className="font-bold text-sky-300 flex items-center gap-1.5">
                    <Layers size={15} />
                    <span>{t('handbook.t5.mobileTitle')}</span>
                  </h4>
                  <p className="text-slate-400">{t('handbook.t5.mobileBody')}</p>
                </div>

                <div className="bg-slate-800/60 p-3.5 rounded-lg border border-slate-700/60 space-y-1.5">
                  <h4 className="font-bold text-teal-300 flex items-center gap-1.5">
                    <Share2 size={15} />
                    <span>{t('handbook.t5.shareTitle')}</span>
                  </h4>
                  <p className="text-slate-400">{t('handbook.t5.shareBody')}</p>
                </div>

                <div className="bg-slate-800/60 p-3.5 rounded-lg border border-slate-700/60 space-y-1.5">
                  <h4 className="font-bold text-rose-300 flex items-center gap-1.5">
                    <RotateCcw size={15} />
                    <span>{t('handbook.t5.resetTitle')}</span>
                  </h4>
                  <p className="text-slate-400">{t('handbook.t5.resetBody')}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-t border-slate-800 bg-slate-950 shrink-0 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>{t('handbook.footerBrand')}</span>
          </div>
          <button
            onClick={() => setIsHandbookOpen(false)}
            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold transition"
          >
            {t('handbook.footerCta')}
          </button>
        </div>
      </div>
    </div>
  );
};
