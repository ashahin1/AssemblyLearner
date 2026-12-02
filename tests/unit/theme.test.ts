// COE224: Assembly Language Studio - Light/Dark Theme CSS Coverage Guard Tests

import { describe, it, expect } from 'vitest';

const sourceModules = (import.meta as any).glob(['/src/**/*.ts', '/src/**/*.tsx'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const scannedEntries = Object.entries(sourceModules).filter(
  ([file]) => !file.includes('/src/i18n/') && !file.includes('/src/examples/') && !file.includes('/src/assets/')
);

async function loadGlobalsCss(): Promise<string> {
  const fsMod = 'node:' + 'fs';
  const pathMod = 'node:' + 'path';
  const fs = await import(/* @vite-ignore */ fsMod);
  const path = await import(/* @vite-ignore */ pathMod);
  const cwd = (globalThis as any).process.cwd();
  return fs.readFileSync(path.join(cwd, 'src', 'styles', 'globals.css'), 'utf8');
}

describe('Light Theme CSS Coverage', () => {
  it('loads globals.css and source files for theme verification', async () => {
    const css = await loadGlobalsCss();
    expect(css.length).toBeGreaterThan(100);
    expect(scannedEntries.length).toBeGreaterThan(20);
  });

  it('covers every dark slate/pastel-950/900 background and hover surface in globals.css', async () => {
    const css = await loadGlobalsCss();
    const darkBgRegex =
      /(?<![a-zA-Z0-9:-])(?:hover:|disabled:hover:)?bg-(?:slate-(?:700|800|850|900|950)|(?:sky|emerald|teal|amber|rose|purple|indigo)-(?:900|950))(?:\/\d{1,3})?\b/g;

    const missing: string[] = [];
    for (const [file, content] of scannedEntries) {
      for (const match of content.matchAll(darkBgRegex)) {
        const cls = match[0];
        const escaped = cls.replace(/:/g, '\\:').replace(/\//g, '\\/');
        if (!css.includes(escaped)) {
          missing.push(`${file} -> ${cls}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it('covers pastel 100/200/300/400 text classes used across UI panels and chapters', async () => {
    const css = await loadGlobalsCss();
    const pastelTextRegex =
      /(?<![a-zA-Z0-9:-])(?:hover:|group-hover:)?text-(?:white|slate-[1-5]00|(?:sky|cyan|teal|emerald|amber|rose|purple|indigo)-(?:100|200|300|400))(?:\/\d{1,3})?\b/g;

    const missing: string[] = [];
    for (const [file, content] of scannedEntries) {
      for (const match of content.matchAll(pastelTextRegex)) {
        const cls = match[0];
        const escaped = cls.replace(/:/g, '\\:').replace(/\//g, '\\/');
        if (!css.includes(escaped)) {
          missing.push(`${file} -> ${cls}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it('overrides CodeMirror gutters including cm-breakpoint-gutter and cm-execution-gutter in light mode', async () => {
    const css = await loadGlobalsCss();
    expect(css).toContain('html:not(.dark) .cm-breakpoint-gutter');
    expect(css).toContain('html:not(.dark) .cm-execution-gutter');
    expect(css).toContain('html:not(.dark) .cm-editor');
  });
});
