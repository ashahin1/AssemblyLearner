// COE224: Assembly Language Studio - Stage A Localization & BiDi Tests

import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { dictionaries, translate, tNodes } from '../../src/i18n/translate';
import { INSTRUCTION_TOOLTIPS } from '../../src/editor/tooltips';
import { applyLanguageToDocument, useUIStore } from '../../src/store/uiStore';
import { PersistenceManager } from '../../src/store/persistence';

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
    expect(opcodes.length).toBe(20);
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
