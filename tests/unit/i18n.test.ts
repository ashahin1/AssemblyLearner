// COE224: Assembly Language Studio - Stage A/B/C Localization, Diagnostics & BiDi Tests

import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { dictionaries, translate, tNodes, renderBidiText, resolveDiagnosticText } from '../../src/i18n/translate';
import { INSTRUCTION_TOOLTIPS } from '../../src/editor/tooltips';
import { CODE_EXAMPLES } from '../../src/examples';
import { applyLanguageToDocument, useUIStore } from '../../src/store/uiStore';
import { PersistenceManager } from '../../src/store/persistence';
import { Lexer } from '../../src/engine/lexer';
import { Parser } from '../../src/engine/parser';
import { FlagEngine } from '../../src/engine/flags';
import { CPU } from '../../src/engine/cpu';
import { MemoryManager } from '../../src/engine/memory';
import { HistoryManager } from '../../src/engine/history';
import { ProgramRunner } from '../../src/engine/runner';
import { Flags } from '../../src/engine/types';

function collectLeafEntries(obj: Record<string, any>, prefix = ''): Array<[string, string]> {
  const entries: Array<[string, string]> = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      entries.push([path, v]);
    } else if (v && typeof v === 'object') {
      entries.push(...collectLeafEntries(v, path));
    }
  }
  return entries;
}

function extractPlaceholders(str: string): string[] {
  return Array.from(str.matchAll(/\{([a-zA-Z0-9_]+)\}/g), (m) => m[1]).sort();
}

describe('i18n Stage A: Dictionaries, BiDi Isolation & UI Store', () => {
  const originalLocalStorage = (globalThis as any).localStorage;

  afterEach(() => {
    if (originalLocalStorage === undefined) {
      delete (globalThis as any).localStorage;
    } else {
      (globalThis as any).localStorage = originalLocalStorage;
    }
    useUIStore.setState({ language: 'en' });
  });

  it('has complete structural key parity and non-empty strings between en and ar', () => {
    const enEntries = collectLeafEntries(dictionaries.en);
    const arEntries = collectLeafEntries(dictionaries.ar);

    const enMap = new Map(enEntries);
    const arMap = new Map(arEntries);

    expect(Array.from(arMap.keys()).sort()).toEqual(Array.from(enMap.keys()).sort());

    for (const [key, arVal] of arEntries) {
      expect(arVal.trim().length, `Arabic key ${key} must not be empty`).toBeGreaterThan(0);
    }
    for (const [key, enVal] of enEntries) {
      expect(enVal.trim().length, `English key ${key} must not be empty`).toBeGreaterThan(0);
    }
  });

  it('preserves exact {placeholder} parameter parity across en and ar', () => {
    const enEntries = collectLeafEntries(dictionaries.en);
    const arMap = new Map(collectLeafEntries(dictionaries.ar));

    for (const [key, enVal] of enEntries) {
      const arVal = arMap.get(key)!;
      expect(
        extractPlaceholders(arVal),
        `Placeholder mismatch for key "${key}"`
      ).toEqual(extractPlaceholders(enVal));
    }
  });

  it('uses Western ASCII digits (0-9) instead of Arabic-Indic numerals in ar dictionary', () => {
    const arEntries = collectLeafEntries(dictionaries.ar);
    const arabicIndicDigits = /[\u0660-\u0669\u06F0-\u06F9]/;

    for (const [key, val] of arEntries) {
      expect(
        arabicIndicDigits.test(val),
        `Arabic key "${key}" contains non-ASCII numerals: ${val}`
      ).toBe(false);
    }
  });

  it('covers every opcode in INSTRUCTION_TOOLTIPS in both en and ar', () => {
    const opcodes = Object.keys(INSTRUCTION_TOOLTIPS);
    expect(opcodes.length).toBe(40);
    for (const op of opcodes) {
      expect((dictionaries.en.tooltips as Record<string, any>)[op]).toBeDefined();
      expect((dictionaries.ar.tooltips as Record<string, any>)[op]).toBeDefined();
    }
  });

  it('isolates interpolated numbers and technical tokens for BiDi correctness', () => {
    expect(translate('en', 'editor.lineLabel', { line: 5 })).toBe('Line 5');
    expect(translate('ar', 'editor.lineLabel', { line: 5 })).toBe('السطر \u20665\u2069');

    const nodes = tNodes('ar', 'panels.timeline.stepCounter', { current: 2, total: 10 });
    expect(Array.isArray(nodes)).toBe(true);
    const bdiNodes = (nodes as React.ReactNode[]).filter(
      (n): n is React.ReactElement => React.isValidElement(n) && n.type === 'bdi'
    );
    expect(bdiNodes).toHaveLength(2);
    expect(bdiNodes[0].props.dir).toBe('ltr');
    expect(bdiNodes[0].props.children).toBe('2');
    expect(bdiNodes[1].props.dir).toBe('ltr');
    expect(bdiNodes[1].props.children).toBe('10');

    const headingNodes = tNodes('ar', 'modulesIndex.chapterHeading', {
      ch: 2,
      title: dictionaries.ar.modulesIndex.chapters.c2Title,
    });
    const headingBdiNodes = (headingNodes as React.ReactNode[]).filter(
      (n): n is React.ReactElement => React.isValidElement(n) && n.type === 'bdi'
    );
    expect(headingBdiNodes).toHaveLength(1);
    expect(headingBdiNodes[0].props.children).toBe('2');
    expect(headingNodes).toContain(dictionaries.ar.modulesIndex.chapters.c2Title);

    const quizNodes = renderBidiText(dictionaries.ar.quizzes['ch1-q2'].question);
    expect(Array.isArray(quizNodes)).toBe(true);
    const quizBdi = (quizNodes as React.ReactNode[]).filter(
      (n): n is React.ReactElement => React.isValidElement(n) && n.type === 'bdi'
    );
    expect(quizBdi).toHaveLength(1);
    expect(quizBdi[0].props.dir).toBe('ltr');
    expect(quizBdi[0].props.children).toBe('-5');
  });

  it('updates documentElement lang, dir, and title via applyLanguageToDocument', () => {
    const mockDoc = {
      documentElement: { lang: 'en', dir: 'ltr' } as unknown as HTMLElement,
      title: '',
    };

    applyLanguageToDocument('ar', mockDoc);
    expect(mockDoc.documentElement.lang).toBe('ar');
    expect(mockDoc.documentElement.dir).toBe('rtl');
    expect(mockDoc.title).toBe(dictionaries.ar.documentTitle);

    applyLanguageToDocument('en', mockDoc);
    expect(mockDoc.documentElement.lang).toBe('en');
    expect(mockDoc.documentElement.dir).toBe('ltr');
    expect(mockDoc.title).toBe(dictionaries.en.documentTitle);
  });

  it('persists coe224_language in uiStore and clears it via PersistenceManager.clearAll', () => {
    const storeMap = new Map<string, string>();
    const storageStub: Storage = {
      get length() {
        return storeMap.size;
      },
      clear: () => storeMap.clear(),
      getItem: (k: string) => (storeMap.has(k) ? storeMap.get(k)! : null),
      key: (idx: number) => Array.from(storeMap.keys())[idx] ?? null,
      removeItem: (k: string) => {
        storeMap.delete(k);
      },
      setItem: (k: string, v: string) => {
        storeMap.set(k, v);
      },
    };
    (globalThis as any).localStorage = storageStub;

    useUIStore.getState().setLanguage('ar');
    expect(useUIStore.getState().language).toBe('ar');
    expect(storageStub.getItem('coe224_language')).toBe('ar');

    useUIStore.getState().toggleLanguage();
    expect(useUIStore.getState().language).toBe('en');
    expect(storageStub.getItem('coe224_language')).toBe('en');

    PersistenceManager.clearAll();
    expect(storageStub.getItem('coe224_language')).toBeNull();
  });
});

describe('i18n Stage B: Engine Errors, Prompts & Flag Diagnostics', () => {
  it('resolves Parser LocalizableError messageKey, causeKey, and suggestionKey in both en and ar', () => {
    const code = `
.data
val1 DWORD 10
val2 DWORD 20
.code
main PROC
    mov val1, val2
    exit
main ENDP
END main
`;
    const tokens = new Lexer(code).tokenize();
    const parsed = new Parser(tokens).assemble();
    expect(parsed.errors.length).toBeGreaterThan(0);

    const err = parsed.errors[0];
    expect(err.messageKey).toBe('engine.errors.memToMem');
    expect(err.suggestionKey).toBe('engine.suggestions.memToMem');

    const arMsg = resolveDiagnosticText('ar', err.message, err.messageKey, err.messageParams, err.causeKey, err.causeParams);
    const arSug = resolveDiagnosticText('ar', err.suggestion || '', err.suggestionKey, err.suggestionParams);
    expect(arMsg).not.toBe(err.message);
    expect(arMsg).not.toContain('engine.');
    expect(arMsg).not.toMatch(/\{[a-zA-Z0-9_]+\}/);
    expect(arSug).not.toBe(err.suggestion);
    expect(arSug).not.toContain('engine.');
  });

  it('resolves Parser expression causeKey nested errors in Arabic', () => {
    const code = `
.data
badVal DWORD UNDEFINED_CONST + 1
.code
main PROC
    exit
main ENDP
END main
`;
    const tokens = new Lexer(code).tokenize();
    const parsed = new Parser(tokens).assemble();
    expect(parsed.errors.length).toBeGreaterThan(0);

    const err = parsed.errors[0];
    expect(err.messageKey).toBeDefined();
    expect(err.causeKey).toBe('engine.errors.exprInvalidToken');
    const arMsg = resolveDiagnosticText('ar', err.message, err.messageKey, err.messageParams, err.causeKey, err.causeParams);
    expect(arMsg).toContain('UNDEFINED_CONST');
    expect(arMsg).not.toContain('engine.');
    expect(arMsg).not.toMatch(/\{[a-zA-Z0-9_]+\}/);
  });

  it('attaches localized reasonKey and reasonParams on FlagEngine diagnostics', () => {
    const initialFlags: Flags = { CF: 0, PF: 0, AF: 0, ZF: 0, SF: 0, OF: 0, DF: 0 };
    const { diagnostics } = FlagEngine.computeAddFlags(0x7fffffff, 1, 4, initialFlags);
    expect(diagnostics.length).toBeGreaterThan(0);

    const ofDiag = diagnostics.find((d) => d.flag === 'OF');
    expect(ofDiag).toBeDefined();
    expect(ofDiag!.reasonKey).toBe('engine.flags.ofSet');

    const enReason = resolveDiagnosticText('en', ofDiag!.reason, ofDiag!.reasonKey, ofDiag!.reasonParams);
    const arReason = resolveDiagnosticText('ar', ofDiag!.reason, ofDiag!.reasonKey, ofDiag!.reasonParams);
    expect(enReason).toContain('overflow');
    expect(arReason).not.toBe(enReason);
    expect(arReason).not.toContain('engine.');
    expect(arReason).not.toMatch(/\{[a-zA-Z0-9_]+\}/);
  });

  it('emits promptKey on WaitMsg and messageKey on runtime division-by-zero', async () => {
    const waitCode = `
.code
main PROC
    call WaitMsg
    exit
main ENDP
END main
`;
    const waitParsed = new Parser(new Lexer(waitCode).tokenize()).assemble();
    expect(waitParsed.errors).toHaveLength(0);

    const cpu1 = new CPU();
    const mem1 = new MemoryManager();
    const hist1 = new HistoryManager();
    let out1 = '';
    const runner1 = new ProgramRunner(waitParsed.instructions, waitParsed.symbols, cpu1, mem1, hist1, (s) => (out1 += s), () => (out1 = ''), () => out1.length);
    const waitStep = await runner1.runGenerator().next();
    expect(waitStep.value?.type).toBe('WAITING_FOR_INPUT');
    if (waitStep.value?.type === 'WAITING_FOR_INPUT') {
      expect(waitStep.value.promptKey).toBe('engine.console.pressAnyKey');
      expect(translate('ar', waitStep.value.promptKey!)).not.toContain('engine.');
    }

    const divZeroCode = `
.code
main PROC
    mov eax, 10
    mov ebx, 0
    div ebx
    exit
main ENDP
END main
`;
    const divParsed = new Parser(new Lexer(divZeroCode).tokenize()).assemble();
    expect(divParsed.errors).toHaveLength(0);

    const cpu2 = new CPU();
    const mem2 = new MemoryManager();
    const hist2 = new HistoryManager();
    let out2 = '';
    const runner2 = new ProgramRunner(divParsed.instructions, divParsed.symbols, cpu2, mem2, hist2, (s) => (out2 += s), () => (out2 = ''), () => out2.length);
    const gen2 = runner2.runGenerator();
    let step = await gen2.next();
    while (!step.done && step.value?.type !== 'ERROR' && step.value?.type !== 'HALTED') {
      step = await gen2.next();
    }
    expect(step.value?.type).toBe('ERROR');
    if (step.value?.type === 'ERROR') {
      expect(step.value.messageKey).toBe('engine.errors.divZero');
      const arRuntimeErr = resolveDiagnosticText(
        'ar',
        step.value.message,
        step.value.messageKey,
        step.value.messageParams
      );
      expect(arRuntimeErr).not.toBe(step.value.message);
      expect(arRuntimeErr).not.toContain('engine.');
    }
  });
});

describe('i18n Stage C: Handbook, Curated Examples, Chapters & Quizzes', () => {
  it('covers every CODE_EXAMPLES entry in both en and ar dictionaries', () => {
    const enExamples = dictionaries.en.examples as Record<string, { title: string; description: string }>;
    const arExamples = dictionaries.ar.examples as Record<string, { title: string; description: string }>;

    expect(Object.keys(enExamples).length).toBe(CODE_EXAMPLES.length);
    for (const ex of CODE_EXAMPLES) {
      expect(enExamples[ex.id], `Missing English example ${ex.id}`).toBeDefined();
      expect(arExamples[ex.id], `Missing Arabic example ${ex.id}`).toBeDefined();
      expect(enExamples[ex.id].title.trim().length).toBeGreaterThan(0);
      expect(arExamples[ex.id].title.trim().length).toBeGreaterThan(0);
      expect(enExamples[ex.id].description.trim().length).toBeGreaterThan(0);
      expect(arExamples[ex.id].description.trim().length).toBeGreaterThan(0);
    }
  });

  it('assembles all non-bug CODE_EXAMPLES cleanly and flags bug-ch4-mem-to-mem strictly', () => {
    expect(CODE_EXAMPLES.length).toBe(19);
    for (const ex of CODE_EXAMPLES) {
      const parsed = new Parser(new Lexer(ex.code).tokenize()).assemble();
      if (ex.id.startsWith('bug-')) {
        if (ex.id === 'bug-ch4-mem-to-mem') {
          expect(parsed.errors.map((e) => e.messageKey)).toEqual([
            'engine.errors.memToMem',
            'engine.errors.hexMissingLeadingZero',
          ]);
        }
      } else {
        expect(parsed.errors, `Unexpected error in ${ex.id}`).toEqual([]);
      }
    }
  });

  it('covers all 42 chapter quiz questions (ch1-q1..ch7-q6) with matching options in en and ar', () => {
    const enQuizzes = dictionaries.en.quizzes as Record<string, { question: string; options: string[]; explanation: string }>;
    const arQuizzes = dictionaries.ar.quizzes as Record<string, { question: string; options: string[]; explanation: string }>;

    const expectedIds: string[] = [];
    for (let ch = 1; ch <= 7; ch++) {
      for (let q = 1; q <= 6; q++) {
        expectedIds.push(`ch${ch}-q${q}`);
      }
    }

    expect(Object.keys(enQuizzes).sort()).toEqual(expectedIds.slice().sort());
    expect(Object.keys(arQuizzes).sort()).toEqual(expectedIds.slice().sort());

    for (const id of expectedIds) {
      const enQ = enQuizzes[id];
      const arQ = arQuizzes[id];
      expect(enQ.options.length).toBeGreaterThanOrEqual(4);
      expect(arQ.options.length).toBe(enQ.options.length);
      expect(enQ.question.trim().length).toBeGreaterThan(0);
      expect(arQ.question.trim().length).toBeGreaterThan(0);
      expect(enQ.explanation.trim().length).toBeGreaterThan(0);
      expect(arQ.explanation.trim().length).toBeGreaterThan(0);
      for (const opt of arQ.options) {
        expect(opt.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('includes all 5 Student Handbook tab keys in both languages', () => {
    const tabKeys = ['quickstart', 'tour', 'masm', 'debugging', 'devices'] as const;
    for (const tab of tabKeys) {
      expect(dictionaries.en.handbook.tabs[tab].trim().length).toBeGreaterThan(0);
      expect(dictionaries.ar.handbook.tabs[tab].trim().length).toBeGreaterThan(0);
    }
  });
});
