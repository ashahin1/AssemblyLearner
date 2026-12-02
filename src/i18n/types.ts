// COE224: Assembly Language Studio - Offline Localization Schema Types

import type { enEngine } from './en/engine';
import type { enHandbook } from './en/handbook';
import type { enModules } from './en/modules';
import type { enChapters1to4 } from './en/chapters1to4';
import type { enChapters5to7 } from './en/chapters5to7';

export type AppLanguage = 'en' | 'ar';

export type TranslateParams = Record<string, string | number>;

export interface TooltipTranslation {
  name: string;
  description: string;
  flagsAffected: string;
  tip: string;
}

export type TooltipOpcode =
  | 'mov'
  | 'movzx'
  | 'movsx'
  | 'xchg'
  | 'add'
  | 'sub'
  | 'cmp'
  | 'inc'
  | 'dec'
  | 'neg'
  | 'push'
  | 'pop'
  | 'call'
  | 'ret'
  | 'jmp'
  | 'loop'
  | 'shl'
  | 'shr'
  | 'mul'
  | 'div'
  | 'adc'
  | 'sbb'
  | 'rcl'
  | 'rcr'
  | 'shld'
  | 'shrd'
  | 'clc'
  | 'stc'
  | 'cmc'
  | 'lahf'
  | 'sahf'
  | 'jcxz'
  | 'jecxz'
  | 'jp'
  | 'jnp'
  | 'cbw'
  | 'cwd'
  | 'cdq'
  | 'loope'
  | 'loopne';

export interface TranslationSchema {
  documentTitle: string;
  common: {
    languageToggleLabel: string;
    languageToggleTitle: string;
  };
  errorBoundary: {
    heading: string;
    message: string;
    unknownError: string;
    reloadStudio: string;
    resetAndReload: string;
  };
  header: {
    brandTitle: string;
    brandSubtitle: string;
    navIdeFull: string;
    navIdeShort: string;
    navIdeTitle: string;
    navModulesFull: string;
    navModulesShort: string;
    navModulesTitle: string;
    navHandbookFull: string;
    navHandbookShort: string;
    navHandbookTitle: string;
    tvMode: string;
    tvModeEnterTitle: string;
    tvModeExitTitle: string;
    zoomOutTitle: string;
    zoomResetTitle: string;
    zoomInTitle: string;
    fullscreenEnterTitle: string;
    fullscreenExitTitle: string;
    switchToLightTitle: string;
    switchToDarkTitle: string;
  };
  toolbar: {
    run: string;
    restartAndRun: string;
    restart: string;
    pause: string;
    step: string;
    back: string;
    reset: string;
    lectureExamples: string;
    interactiveModules: string;
    share: string;
    copiedLink: string;
    handbook: string;
    settings: string;
    runTitleDirty: string;
    runTitleHalted: string;
    runTitleDefault: string;
    stepTitleDirty: string;
    stepTitleHalted: string;
    stepTitleDefault: string;
    backTitleStale: string;
    backTitleStart: string;
    backTitleDefault: string;
    resetTitle: string;
    examplesTitle: string;
    shareTitle: string;
    handbookTitle: string;
    settingsTitle: string;
  };
  playground: {
    tabs: {
      editor: string;
      registers: string;
      memory: string;
      console: string;
    };
  };
  editor: {
    subtitle: string;
    halted: string;
    finished: string;
    haltedTitle: string;
    modified: string;
    clickRestart: string;
    modifiedTitle: string;
    decreaseFontTitle: string;
    increaseFontTitle: string;
    lineLabel: string;
    frozen: string;
    lineTitle: string;
    lineFrozenTitle: string;
    errorsBadgeSingle: string;
    errorsBadgePlural: string;
    errorsDrawerHeader: string;
    tooltipChapter: string;
    tooltipFlagsLabel: string;
    tooltipTipLabel: string;
  };
  tooltips: Record<TooltipOpcode, TooltipTranslation>;
  panels: {
    registers: {
      title: string;
      formatTooltips: {
        hex: string;
        unsigned: string;
        signed: string;
        binary: string;
      };
      sub16: string;
      high8: string;
      low8: string;
      names: {
        eax: string;
        ebx: string;
        ecx: string;
        edx: string;
        esi: string;
        edi: string;
        ebp: string;
        esp: string;
      };
    };
    flags: {
      title: string;
      descriptions: {
        ZF: string;
        CF: string;
        SF: string;
        OF: string;
        PF: string;
        AF: string;
      };
      whyChanged: string;
      noChanges: string;
    };
    memory: {
      title: string;
      unitByteTitle: string;
      unitWordTitle: string;
      unitDwordTitle: string;
      emptyState: string;
      colAddress: string;
      colValue: string;
      colAscii: string;
    };
    stack: {
      title: string;
      growsDownward: string;
      slotsInfo: string;
    };
    console: {
      title: string;
      waitingForInput: string;
      clearTitle: string;
      emptyPlaceholder: string;
      inputPlaceholder: string;
      inputTypes: {
        int: string;
        dec: string;
        hex: string;
        char: string;
        string: string;
      };
    };
    timeline: {
      title: string;
      stepCounter: string;
      stepBack: string;
      stepBackTitle: string;
    };
  };
  settings: {
    title: string;
    languageLabel: string;
    languageDescription: string;
    englishOption: string;
    arabicOption: string;
    tvScalingTitle: string;
    tvScalingDesc: string;
    scaleCompact: string;
    scaleDefault: string;
    scaleTvRecommended: string;
    scaleHuge: string;
    presets: {
      p100: string;
      p115: string;
      p125: string;
      p140: string;
      p160: string;
      p180: string;
    };
    editorFontTitle: string;
    runSpeedTitle: string;
    runSpeedUnit: string;
    speedFast: string;
    speedSlow: string;
    registerFormatTitle: string;
    registerFormats: {
      hex: string;
      unsigned: string;
      signed: string;
      binary: string;
    };
    themeTitle: string;
    darkMode: string;
    lightMode: string;
    handbookTitle: string;
    handbookDesc: string;
    openGuide: string;
    cleanSlateTitle: string;
    factoryDefaults: string;
    cleanSlateDesc: string;
    resetAllButton: string;
    confirmResetWarning: string;
    confirmResetYes: string;
    cancel: string;
  };
  examplesMenu: {
    title: string;
    chapterLabel: string;
    fixBugTitle: string;
    subtitles: {
      ch3: string;
      ch4: string;
      ch5: string;
      ch6: string;
      ch7: string;
      ch8: string;
    };
  };
  engine: typeof enEngine;
  handbook: typeof enHandbook;
  openInPlayground: typeof enModules.openInPlayground;
  modulesIndex: typeof enModules.modulesIndex;
  quizUi: typeof enModules.quizUi;
  examples: typeof enModules.examples;
  quizzes: typeof enModules.quizzes;
  chapters: typeof enChapters1to4 & typeof enChapters5to7;
}

type DotPaths<T> = {
  [K in keyof T & string]: T[K] extends string
    ? K
    : T[K] extends readonly any[]
    ? never
    : T[K] extends Record<string, any>
    ? `${K}.${DotPaths<T[K]>}`
    : never;
}[keyof T & string];

export type TranslationKey = DotPaths<TranslationSchema>;
