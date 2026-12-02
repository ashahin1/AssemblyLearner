// COE224: Assembly Language Studio - Framework-Agnostic Translation & BiDi Formatters

import React from 'react';
import { AppLanguage, TranslateParams, TranslationKey, TranslationSchema } from './types';
import { en } from './en';
import { ar } from './ar';

export type { AppLanguage, TranslateParams, TranslationKey, TranslationSchema };

export const dictionaries: Record<AppLanguage, TranslationSchema> = { en, ar };

export function getDictionary(lang: AppLanguage): TranslationSchema {
  return dictionaries[lang] ?? dictionaries.en;
}

export function resolvePath(dict: TranslationSchema, key: string): string {
  const parts = key.split('.');
  let current: any = dict;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return key;
    }
  }
  return typeof current === 'string' ? current : key;
}

/**
 * Formats a template string with `{param}` substitutions.
 * When `isolateRtl` is true, wraps each substituted value in Unicode LRI/PDI isolates
 * (\u2066...\u2069) so hex numbers, minus signs, and brackets do not scramble inside RTL tooltips/attributes.
 */
export function formatTemplate(
  template: string,
  params?: TranslateParams,
  isolateRtl: boolean = false
): string {
  if (!params) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => {
    if (!(name in params)) return match;
    const val = String(params[name]);
    return isolateRtl ? `\u2066${val}\u2069` : val;
  });
}

/**
 * Plain-string translation helper for HTML attributes (`title`, `placeholder`, `aria-label`),
 * `document.title`, and non-React DOM builders.
 */
export function translate(
  lang: AppLanguage,
  key: TranslationKey | string,
  params?: TranslateParams
): string {
  const dict = getDictionary(lang);
  const template = resolvePath(dict, key);
  return formatTemplate(template, params, lang === 'ar');
}

/**
 * React-node translation helper that isolates every `{param}` inside `<bdi dir="ltr">`
 * with monospace numerals so registers, numbers, and syntax tokens remain readable in RTL prose.
 */
export function tNodes(
  lang: AppLanguage,
  key: TranslationKey | string,
  params?: TranslateParams
): React.ReactNode {
  const dict = getDictionary(lang);
  const template = resolvePath(dict, key);
  if (!params) return template;

  const segments = template.split(/(\{[a-zA-Z0-9_]+\})/g);
  return segments.map((seg, idx) => {
    const match = seg.match(/^\{([a-zA-Z0-9_]+)\}$/);
    if (match && match[1] in params) {
      return React.createElement(
        'bdi',
        { key: idx, dir: 'ltr', className: 'font-mono' },
        String(params[match[1]])
      );
    }
    return seg;
  });
}

export function resolveDiagnosticText(
  lang: AppLanguage,
  fallbackText: string,
  key?: string,
  params?: TranslateParams,
  causeKey?: string,
  causeParams?: TranslateParams
): string {
  if (!key) return fallbackText;
  const effectiveParams: TranslateParams = params ? { ...params } : {};
  if (causeKey) {
    effectiveParams.detail = translate(lang, causeKey, causeParams);
  }
  return translate(lang, key, effectiveParams);
}
