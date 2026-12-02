import React, { useEffect, useRef, useState } from 'react';
import { EditorState, Compartment, StateEffect, StateField, RangeSet } from '@codemirror/state';
import { EditorView, lineNumbers, hoverTooltip, gutter, GutterMarker, Decoration, type DecorationSet } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { keymap } from '@codemirror/view';
import { AlertTriangle } from 'lucide-react';
import { masmLanguage } from './masmLanguage';
import { INSTRUCTION_TOOLTIPS } from './tooltips';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { useCPUStore } from '../store/cpuStore';
import { useUIStore } from '../store/uiStore';
import { PersistenceManager } from '../store/persistence';
import { getDictionary, resolveDiagnosticText, translate, TooltipOpcode, useI18n } from '../i18n';

export type ExecutionLinePayload =
  | number
  | null
  | { line: number | null; isStale?: boolean };

export const setExecutionLineEffect = StateEffect.define<ExecutionLinePayload>();
export const setBreakpointsEffect = StateEffect.define<Set<number>>();

class BreakpointGutterMarker extends GutterMarker {
  toDOM() {
    const span = document.createElement('span');
    span.className = 'cm-breakpoint-gutter-marker';
    span.textContent = '●';
    return span;
  }
}

const breakpointMarkerInstance = new BreakpointGutterMarker();

const breakpointGutterField = StateField.define<RangeSet<GutterMarker>>({
  create() {
    return RangeSet.empty;
  },
  update(markers, tr) {
    markers = markers.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(setBreakpointsEffect)) {
        const bpSet = effect.value;
        const sortedLines = Array.from(bpSet).sort((a, b) => a - b);
        const ranges: Array<{ from: number; to: number; value: GutterMarker }> = [];
        for (const lineNum of sortedLines) {
          if (lineNum >= 1 && lineNum <= tr.state.doc.lines) {
            try {
              const line = tr.state.doc.line(lineNum);
              ranges.push(breakpointMarkerInstance.range(line.from));
            } catch {}
          }
        }
        return RangeSet.of(ranges, true);
      }
    }
    return markers;
  },
});

const breakpointGutter = gutter({
  class: 'cm-breakpoint-gutter',
  markers: (view) => view.state.field(breakpointGutterField),
  initialSpacer: () => breakpointMarkerInstance,
  domEventHandlers: {
    mousedown(view, line) {
      const lineNum = view.state.doc.lineAt(line.from).number;
      useCPUStore.getState().toggleBreakpoint(lineNum);
      return true;
    },
  },
});

function parseExecutionLineEffect(val: ExecutionLinePayload): { lineNum: number | null; isStale: boolean } {
  if (val === null || val === undefined) {
    return { lineNum: null, isStale: false };
  }
  if (typeof val === 'number') {
    return { lineNum: val, isStale: false };
  }
  return { lineNum: val.line, isStale: !!val.isStale };
}

class ExecutionGutterMarker extends GutterMarker {
  constructor(readonly isStale: boolean = false) {
    super();
  }
  toDOM() {
    const span = document.createElement('span');
    span.className = this.isStale
      ? 'cm-execution-gutter-marker cm-execution-gutter-marker-stale'
      : 'cm-execution-gutter-marker';
    span.textContent = '▶';
    return span;
  }
}

const executionGutterMarkerInstance = new ExecutionGutterMarker(false);
const executionGutterMarkerStaleInstance = new ExecutionGutterMarker(true);

const executionGutterField = StateField.define<RangeSet<GutterMarker>>({
  create() {
    return RangeSet.empty;
  },
  update(markers, tr) {
    markers = markers.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(setExecutionLineEffect)) {
        const { lineNum, isStale } = parseExecutionLineEffect(effect.value);
        if (!lineNum || lineNum <= 0 || lineNum > tr.state.doc.lines) {
          return RangeSet.empty;
        }
        try {
          const line = tr.state.doc.line(lineNum);
          const marker = isStale ? executionGutterMarkerStaleInstance : executionGutterMarkerInstance;
          return RangeSet.of([marker.range(line.from)]);
        } catch {
          return RangeSet.empty;
        }
      }
    }
    return markers;
  },
});

const executionGutter = gutter({
  class: 'cm-execution-gutter',
  markers: (view) => view.state.field(executionGutterField),
  initialSpacer: () => executionGutterMarkerInstance,
});

const executionLineField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    decorations = decorations.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(setExecutionLineEffect)) {
        const { lineNum, isStale } = parseExecutionLineEffect(effect.value);
        if (!lineNum || lineNum <= 0 || lineNum > tr.state.doc.lines) {
          return Decoration.none;
        }
        try {
          const line = tr.state.doc.line(lineNum);
          return Decoration.set([
            Decoration.line({
              class: isStale ? 'cm-execution-line cm-execution-line-stale' : 'cm-execution-line',
            }).range(line.from),
          ]);
        } catch {
          return Decoration.none;
        }
      }
    }
    return decorations;
  },
  provide: (f) => EditorView.decorations.from(f),
});

const masmHighlightStyle = HighlightStyle.define([
  { tag: tags.keyword, class: 'cm-keyword' },
  { tag: tags.atom, class: 'cm-atom' },
  { tag: tags.number, class: 'cm-number' },
  { tag: tags.string, class: 'cm-string' },
  { tag: tags.comment, class: 'cm-comment' },
  { tag: tags.typeName, class: 'cm-typeName' },
  { tag: tags.labelName, class: 'cm-variable-2' },
  { tag: tags.variableName, class: 'cm-variable' },
]);

interface EditorPanelProps {
  initialCode: string;
  onCodeChange: (code: string) => void;
}

export const EditorPanel: React.FC<EditorPanelProps> = ({ initialCode, onCodeChange }) => {
  const { lang, dir, t, tNodes } = useI18n();
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const fontSizeCompartment = useRef(new Compartment());
  const [activeCode, setActiveCode] = useState(initialCode);

  const currentExecutionLine = useCPUStore((s) => s.currentExecutionLine);
  const breakpoints = useCPUStore((s) => s.breakpoints);
  const assemblyErrors = useCPUStore((s) => s.assemblyErrors);
  const isHalted = useCPUStore((s) => s.isHalted);
  const isCodeDirty = useCPUStore((s) => s.isCodeDirty);
  const currentStepIndex = useCPUStore((s) => s.currentStepIndex);
  const fontSize = useUIStore((s) => s.fontSize);
  const setFontSize = useUIStore((s) => s.setFontSize);

  const isStaleSession = isCodeDirty && currentStepIndex > 0;

  // Setup CodeMirror Tooltip Extension
  const tooltipExtension = hoverTooltip((view, pos) => {
    const { from, text } = view.state.doc.lineAt(pos);
    const lineText = text;
    const col = pos - from;

    // Extract word at hover position
    const currentWordMatch = lineText.slice(col).match(/^[a-zA-Z0-9_]+/);
    const beforeWordMatch = lineText.slice(0, col).match(/[a-zA-Z0-9_]+$/);

    const fullWord = (beforeWordMatch ? beforeWordMatch[0] : '') + (currentWordMatch ? currentWordMatch[0] : '');
    const lower = fullWord.toLowerCase();

    if (lower in INSTRUCTION_TOOLTIPS) {
      const baseInfo = INSTRUCTION_TOOLTIPS[lower];
      return {
        pos: pos - (beforeWordMatch ? beforeWordMatch[0].length : 0),
        end: pos + (currentWordMatch ? currentWordMatch[0].length : 0),
        above: true,
        create() {
          const lang = useUIStore.getState().language;
          const dict = getDictionary(lang);
          const localizedInfo = dict.tooltips[lower as TooltipOpcode] ?? baseInfo;

          const dom = document.createElement('div');
          dom.dir = lang === 'ar' ? 'rtl' : 'ltr';
          dom.style.textAlign = lang === 'ar' ? 'right' : 'left';
          dom.className = 'bg-slate-900 border border-sky-500/40 text-slate-100 p-2.5 rounded-lg shadow-2xl text-xs max-w-xs z-50 font-sans';

          const headerDiv = document.createElement('div');
          headerDiv.className = 'font-bold text-sky-400 mb-1 flex items-center justify-between gap-2';
          const titleSpan = document.createElement('span');
          titleSpan.textContent = localizedInfo.name;
          const chapterSpan = document.createElement('span');
          chapterSpan.className = 'text-[10px] px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800 shrink-0';
          chapterSpan.textContent = translate(lang, 'editor.tooltipChapter', { chapter: baseInfo.chapter });
          headerDiv.append(titleSpan, chapterSpan);

          const descP = document.createElement('p');
          descP.className = 'text-slate-300 mb-1.5 leading-relaxed';
          descP.textContent = localizedInfo.description;

          const syntaxDiv = document.createElement('div');
          syntaxDiv.dir = 'ltr';
          syntaxDiv.className = 'bg-slate-950 p-1 rounded text-slate-400 mb-1 font-mono text-[11px] text-left';
          baseInfo.syntax.forEach((line) => {
            const lineEl = document.createElement('div');
            lineEl.textContent = line;
            syntaxDiv.appendChild(lineEl);
          });

          const flagsDiv = document.createElement('div');
          flagsDiv.className = 'text-[11px] text-amber-400 font-medium mb-1';
          const flagsLabel = document.createElement('strong');
          flagsLabel.textContent = dict.editor.tooltipFlagsLabel + ' ';
          const flagsVal = document.createElement('bdi');
          flagsVal.dir = 'ltr';
          flagsVal.textContent = localizedInfo.flagsAffected;
          flagsDiv.append(flagsLabel, flagsVal);

          const tipDiv = document.createElement('div');
          tipDiv.className = 'text-[11px] text-emerald-400 italic';
          const tipLabel = document.createElement('strong');
          tipLabel.textContent = dict.editor.tooltipTipLabel + ' ';
          const tipText = document.createTextNode(localizedInfo.tip);
          tipDiv.append(tipLabel, tipText);

          dom.append(headerDiv, descP, syntaxDiv, flagsDiv, tipDiv);
          return { dom };
        },
      };
    }
    return null;
  });

  // Dark Theme CodeMirror styling
  const customTheme = EditorView.theme({
    '&': {
      backgroundColor: '#090d16',
      color: '#f8fafc',
      height: '100%',
      fontSize: 'var(--editor-font-size, 14px)',
      fontFamily: "'JetBrains Mono', Consolas, monospace",
    },
    '.cm-scroller': {
      overflow: 'auto',
      height: '100%',
    },
    '.cm-content': {
      caretColor: '#38bdf8',
      padding: '12px 0',
    },
    '.cm-line': {
      padding: '0 12px',
      lineHeight: '1.6',
    },
    '.cm-gutters': {
      backgroundColor: '#070a12',
      color: '#475569',
      borderRight: '1px solid #1e293b',
      paddingRight: '6px',
    },
    '.cm-activeLineGutter': {
      backgroundColor: '#1e293b',
      color: '#38bdf8',
    },
    '.cm-activeLine': {
      backgroundColor: '#131d31',
    },
    // Breakpoint Gutter
    '.cm-breakpoint-gutter': {
      width: '18px',
      backgroundColor: '#070a12',
      cursor: 'pointer',
    },
    '.cm-breakpoint-gutter .cm-gutterElement': {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '0',
      cursor: 'pointer',
    },
    '.cm-breakpoint-gutter-marker': {
      color: '#ef4444',
      fontSize: '11px',
      lineHeight: '1',
      filter: 'drop-shadow(0 0 4px rgba(239, 68, 68, 0.8))',
    },
    // Debug Execution Line & Gutter Arrow
    '.cm-execution-line': {
      backgroundColor: 'rgba(234, 179, 8, 0.20) !important',
      borderLeft: '3px solid #f59e0b !important',
    },
    '.cm-execution-line-stale': {
      backgroundColor: 'rgba(234, 179, 8, 0.08) !important',
      borderLeft: '3px dashed #f59e0b !important',
      opacity: '0.65',
    },
    '.cm-execution-gutter': {
      width: '18px',
      backgroundColor: '#070a12',
    },
    '.cm-execution-gutter .cm-gutterElement': {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '0 2px',
      cursor: 'default',
    },
    '.cm-execution-gutter-marker': {
      color: '#f59e0b',
      fontSize: '11px',
      lineHeight: '1',
      fontWeight: 'bold',
      filter: 'drop-shadow(0 0 4px rgba(245, 158, 11, 0.6))',
    },
    '.cm-execution-gutter-marker-stale': {
      color: '#d97706',
      opacity: '0.5',
      filter: 'none',
    },
    // Syntax Token Colors
    '.cm-keyword': { color: '#38bdf8', fontWeight: 'bold' },
    '.cm-atom': { color: '#2dd4bf', fontWeight: '600' }, // Registers
    '.cm-number': { color: '#4ade80' },
    '.cm-string': { color: '#fb923c' },
    '.cm-comment': { color: '#64748b', fontStyle: 'italic' },
    '.cm-typeName': { color: '#c084fc', fontWeight: 'bold' },
    '.cm-variable-2': { color: '#facc15', fontWeight: 'bold' }, // Labels
  });

  useEffect(() => {
    if (!editorRef.current) return;

    const startState = EditorState.create({
      doc: activeCode,
      extensions: [
        breakpointGutterField,
        breakpointGutter,
        executionGutterField,
        executionGutter,
        executionLineField,
        lineNumbers({
          domEventHandlers: {
            mousedown(view, line) {
              const lineNum = view.state.doc.lineAt(line.from).number;
              useCPUStore.getState().toggleBreakpoint(lineNum);
              return true;
            },
          },
        }),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        masmLanguage,
        syntaxHighlighting(masmHighlightStyle),
        tooltipExtension,
        customTheme,
        fontSizeCompartment.current.of(
          EditorView.theme({
            '&': { fontSize: `${fontSize}px` },
            '.cm-scroller': { fontSize: `${fontSize}px` },
            '.cm-content': { fontSize: `${fontSize}px` },
            '.cm-line': { fontSize: `${fontSize}px` },
            '.cm-gutters': { fontSize: `${fontSize}px` },
          })
        ),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const newCode = update.state.doc.toString();
            setActiveCode(newCode);
            onCodeChange(newCode);
            useCPUStore.getState().checkCodeDirty(newCode);
            PersistenceManager.saveCode(newCode);
          }
        }),
      ],
    });

    const view = new EditorView({
      state: startState,
      parent: editorRef.current,
    });

    viewRef.current = view;

    view.dispatch({
      effects: setBreakpointsEffect.of(useCPUStore.getState().breakpoints),
    });

    if (currentExecutionLine) {
      view.dispatch({
        effects: setExecutionLineEffect.of({
          line: currentExecutionLine,
          isStale: isStaleSession,
        }),
      });
    }

    return () => {
      view.destroy();
    };
  }, []);

  // Update external code if changed (e.g. from examples menu or share URL)
  useEffect(() => {
    if (viewRef.current && initialCode !== viewRef.current.state.doc.toString()) {
      viewRef.current.dispatch({
        changes: {
          from: 0,
          to: viewRef.current.state.doc.length,
          insert: initialCode,
        },
      });
    }
  }, [initialCode]);

  // Update measurement and re-render line heights when font size changes
  useEffect(() => {
    if (viewRef.current) {
      viewRef.current.dispatch({
        effects: fontSizeCompartment.current.reconfigure(
          EditorView.theme({
            '&': { fontSize: `${fontSize}px` },
            '.cm-scroller': { fontSize: `${fontSize}px` },
            '.cm-content': { fontSize: `${fontSize}px` },
            '.cm-line': { fontSize: `${fontSize}px` },
            '.cm-gutters': { fontSize: `${fontSize}px` },
          })
        ),
      });
      viewRef.current.requestMeasure();
    }
  }, [fontSize]);

  // Update execution line highlight and auto-scroll when debugging
  useEffect(() => {
    if (!viewRef.current) return;
    const view = viewRef.current;

    view.dispatch({
      effects: setExecutionLineEffect.of({
        line: currentExecutionLine,
        isStale: isStaleSession,
      }),
    });

    if (currentExecutionLine && currentExecutionLine > 0 && currentExecutionLine <= view.state.doc.lines) {
      try {
        const line = view.state.doc.line(currentExecutionLine);
        view.dispatch({
          effects: EditorView.scrollIntoView(line.from, { y: 'center' }),
        });
      } catch {}
    }
  }, [currentExecutionLine, isStaleSession]);

  // Sync breakpoints to editor gutter
  useEffect(() => {
    if (!viewRef.current) return;
    viewRef.current.dispatch({
      effects: setBreakpointsEffect.of(breakpoints),
    });
  }, [breakpoints]);

  return (
    <div className="relative h-full flex flex-col bg-slate-950 border border-slate-800 rounded-lg overflow-hidden shadow-xl">
      {/* Code Editor Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-900/80 border-b border-slate-800 text-xs text-slate-400 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-500 animate-pulse shrink-0"></span>
          <span dir="ltr" className="font-semibold text-slate-200 truncate font-mono">main.asm</span>
          <span dir="ltr" className="text-[11px] text-slate-500 hidden sm:inline shrink-0">{t('editor.subtitle')}</span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] shrink-0">
          {/* Program Finished (Halted) Badge */}
          {isHalted && !isCodeDirty && !currentExecutionLine && (
            <span
              title={t('editor.haltedTitle')}
              className="px-1.5 sm:px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 text-[10px] sm:text-[11px] shrink-0"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>{t('editor.halted')}</span>
              <span className="hidden md:inline">{t('editor.finished')}</span>
            </span>
          )}

          {/* Stale Code Notification Badge */}
          {isStaleSession && (
            <span
              title={t('editor.modifiedTitle')}
              className="px-1.5 sm:px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 text-[10px] sm:text-[11px] font-medium shrink-0 animate-pulse"
            >
              <AlertTriangle size={12} className="text-amber-400 shrink-0" />
              <span>{t('editor.modified')}</span>
              <span className="hidden md:inline">{t('editor.clickRestart')}</span>
            </span>
          )}

          {/* Quick Font Size Controls for Classroom TV / Lectern */}
          <div dir="ltr" className="flex items-center bg-slate-800/90 border border-slate-700/60 rounded px-1.5 py-0.5 text-[10px] gap-1 shrink-0">
            <button
              onClick={() => setFontSize(fontSize - 2)}
              disabled={fontSize <= 12}
              title={t('editor.decreaseFontTitle')}
              className="text-slate-400 hover:text-white disabled:opacity-30 font-bold px-0.5 transition"
            >
              A-
            </button>
            <span className="font-mono text-sky-400 font-semibold px-0.5">{fontSize}px</span>
            <button
              onClick={() => setFontSize(fontSize + 2)}
              disabled={fontSize >= 32}
              title={t('editor.increaseFontTitle')}
              className="text-slate-400 hover:text-white disabled:opacity-30 font-bold px-0.5 transition"
            >
              A+
            </button>
          </div>

          {currentExecutionLine && (
            <span
              title={isStaleSession ? t('editor.lineFrozenTitle') : t('editor.lineTitle', { line: currentExecutionLine })}
              className={`px-1.5 sm:px-2 py-0.5 rounded border flex items-center gap-1 text-[10px] sm:text-[11px] shrink-0 ${
                isStaleSession
                  ? 'bg-amber-500/10 text-amber-300/80 border-amber-500/20'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isStaleSession ? 'bg-amber-400/50' : 'bg-amber-400'}`}></span>
              <span>{tNodes('editor.lineLabel', { line: currentExecutionLine })}</span>
              {isStaleSession && <span className="text-[9px] text-amber-400/70 hidden lg:inline">{t('editor.frozen')}</span>}
            </span>
          )}
          {assemblyErrors.length > 0 && (
            <span className="px-1.5 sm:px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 font-medium shrink-0">
              {assemblyErrors.length === 1
                ? tNodes('editor.errorsBadgeSingle')
                : tNodes('editor.errorsBadgePlural', { count: assemblyErrors.length })}
            </span>
          )}
        </div>
      </div>

      {/* Editor Body */}
      <div
        dir="ltr"
        className="relative flex-1 min-h-0 overflow-hidden"
        ref={editorRef}
        style={{ '--editor-font-size': `${fontSize}px` } as React.CSSProperties}
      />

      {/* Assembly Errors Footer if present */}
      {assemblyErrors.length > 0 && (
        <div dir={dir} className="bg-rose-950/95 border-t border-rose-800 p-2.5 text-xs text-rose-200 max-h-48 overflow-y-auto space-y-2">
          <div className="font-semibold text-rose-400 flex items-center justify-between pb-1 border-b border-rose-900/60 sticky top-0 bg-rose-950/95">
            <span>{tNodes('editor.errorsDrawerHeader', { count: assemblyErrors.length })}</span>
          </div>
          {assemblyErrors.map((err, idx) => {
            const msgText = resolveDiagnosticText(
              lang,
              err.message,
              err.messageKey,
              err.messageParams,
              err.causeKey,
              err.causeParams
            );
            const sugText = err.suggestion
              ? resolveDiagnosticText(lang, err.suggestion, err.suggestionKey, err.suggestionParams)
              : err.suggestionKey
              ? resolveDiagnosticText(lang, '', err.suggestionKey, err.suggestionParams)
              : undefined;

            return (
              <div key={idx} className="bg-rose-900/30 p-2 rounded border border-rose-800/40">
                <div className="font-semibold text-rose-300 flex items-center gap-1.5 flex-wrap">
                  <span className="px-1.5 py-0.5 rounded bg-rose-900 text-rose-200 text-[10px]">
                    {tNodes('editor.lineLabel', { line: err.line })}
                  </span>
                  <span dir={err.messageKey ? dir : 'ltr'} className="font-sans text-[11px]">
                    {msgText}
                  </span>
                </div>
                {sugText && (
                  <div dir={err.suggestionKey ? dir : 'ltr'} className="text-amber-300 mt-1 italic text-[11px] font-sans">
                    💡 {sugText}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
