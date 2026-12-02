// COE224: Assembly Language Studio - Public i18n Hook & Re-exports

import { useUIStore } from '../store/uiStore';
import { AppLanguage, TranslateParams, TranslationKey } from './types';
import { getDictionary, tNodes as renderNodes, translate } from './translate';

export * from './types';
export * from './translate';

export function useI18n() {
  const lang = useUIStore((s) => s.language);
  const isRtl = lang === 'ar';
  const dir: 'rtl' | 'ltr' = isRtl ? 'rtl' : 'ltr';
  const dict = getDictionary(lang);

  const t = (key: TranslationKey, params?: TranslateParams): string =>
    translate(lang, key, params);

  const tNodes = (key: TranslationKey, params?: TranslateParams) =>
    renderNodes(lang, key, params);

  return {
    lang,
    isRtl,
    dir,
    dict,
    t,
    tNodes,
  };
}

export type { AppLanguage };
