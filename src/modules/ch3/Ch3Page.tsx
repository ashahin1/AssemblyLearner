// COE224: Module 3 - MASM Program Anatomy & Directives (Chapter 3)

import React, { useState } from 'react';
import { OpenInPlayground } from '../shared/OpenInPlayground';
import { ArrowLeft, Code2, Database, CheckCircle2, XCircle, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChapterQuiz, QuizQuestion } from '../shared/ChapterQuiz';
import { INSTRUCTIONS, ALL_REGISTERS, DIRECTIVES } from '../../engine/constants';
import { TranslateParams, TranslationKey, useI18n } from '../../i18n';

const ch3Questions: QuizQuestion[] = [
  {
    id: 'ch3-q1',
    question: 'Why does the MASM instruction "mov eax, A5h" fail to assemble with an error?',
    options: [
      'Hexadecimal constants starting with a letter (A–F) must begin with a leading zero (0A5h) so MASM does not confuse them with identifiers',
      'The 32-bit register EAX cannot accept an 8-bit immediate value',
      'The "h" suffix must always be uppercase "H"',
      'A5h is a reserved keyword in IA-32 assembly'
    ],
    correctIndex: 0,
    explanation: 'In MASM, numeric literals starting with a letter (A–F) MUST begin with a leading digit 0 (e.g., 0A5h). Otherwise, the assembler interprets the token as a variable or label identifier and raises an "undefined symbol" error.'
  },
  {
    id: 'ch3-q2',
    question: 'How many total bytes of memory are allocated by the data definition "arr DWORD 10 DUP(0)"?',
    options: ['40 bytes', '10 bytes', '20 bytes', '4 bytes'],
    correctIndex: 0,
    explanation: 'A DWORD is 4 bytes. 10 DUP(0) allocates 10 consecutive DWORD elements: 10 × 4 bytes = 40 bytes total.'
  },
  {
    id: 'ch3-q3',
    question: 'Why must strings printed using Irvine32\'s WriteString procedure terminate with ", 0"?',
    options: [
      'WriteString relies on a null-terminator (byte value 0) to know where the string ends in memory',
      'The trailing 0 resets the EFLAGS Zero Flag before printing',
      'Windows console output requires a carriage return byte represented by 0',
      'Without 0, the assembler refuses to compile BYTE definitions containing quotation marks'
    ],
    correctIndex: 0,
    explanation: 'WriteString expects EDX to point to a null-terminated string (C-style string). It continues reading and printing characters sequentially until it encounters byte 00h.'
  },
  {
    id: 'ch3-q4',
    question: 'What is the fundamental difference between an Assembler Directive (.data, DWORD, PROC) and an Instruction (MOV, ADD, CALL)?',
    options: [
      'Directives guide the assembler during compilation and generate no runtime machine code directly, whereas Instructions translate to CPU machine code executed at runtime',
      'Directives execute in CPU Protected Mode while Instructions run in Real Mode',
      'Directives can only be used inside the .code segment',
      'There is no difference; directives and instructions are compiled identically into machine code'
    ],
    correctIndex: 0,
    explanation: 'Directives (like .data, DWORD, PROC, ENDP) are instructions for MASM itself during assembly time to structure memory and segments. Instructions (like MOV, ADD) are translated directly into binary opcodes executed by the CPU hardware.'
  },
  {
    id: 'ch3-q5',
    question: 'Given "list DWORD 10, 20, 30, 40" immediately followed by "ListCount = ($ - list) / 4", what value does ListCount evaluate to?',
    options: ['4', '16', '1', '40'],
    correctIndex: 0,
    explanation: 'The location counter "$" marks the current byte offset right after list (16 bytes past list). Thus ($ - list) = 16, and dividing by 4 bytes/DWORD yields 4 elements.'
  },
  {
    id: 'ch3-q6',
    question: 'Which statement accurately compares symbolic constants defined with "=" versus "EQU" in MASM?',
    options: [
      'Numeric constants defined with "=" can be redefined later in the source file, whereas EQU constants cannot be redefined',
      'EQU constants can only hold numeric values while "=" can hold arbitrary strings',
      '"=" allocates 4 bytes in .data while EQU allocates 1 byte',
      'Both "=" and EQU are forbidden inside the .data segment'
    ],
    correctIndex: 0,
    explanation: 'MASM treats "=" as a redefinable numeric equate (e.g., COUNT = COUNT + 1), while EQU creates a permanent symbolic constant that triggers an error if redefined.'
  }
];

interface TokenValidationResult {
  kind: 'empty' | 'trap' | 'valid' | 'invalid';
  valid: boolean;
  categoryKey: TranslationKey;
  reasonKey: TranslationKey;
  reasonParams?: TranslateParams;
  reservedKindKey?: TranslationKey;
}

function validateMasmToken(raw: string): TokenValidationResult {
  const token = raw.trim();
  if (!token) {
    return {
      kind: 'empty',
      valid: false,
      categoryKey: 'chapters.ch3.val.catEmpty',
      reasonKey: 'chapters.ch3.val.reasonEmpty',
    };
  }

  // Check 1: Missing leading zero hex literal trap (starts with A-F, ends with h/H)
  if (/^[a-fA-F][0-9a-fA-F]*[hH]$/.test(token)) {
    return {
      kind: 'trap',
      valid: false,
      categoryKey: 'chapters.ch3.val.catHexTrap',
      reasonKey: 'chapters.ch3.val.reasonHexTrap',
      reasonParams: { fixed: `0${token}`, token },
    };
  }

  // Check 2: Valid numeric literal
  if (/^[0-9][0-9a-fA-F]*[hH]$/.test(token)) {
    return {
      kind: 'valid',
      valid: true,
      categoryKey: 'chapters.ch3.val.catValidHex',
      reasonKey: 'chapters.ch3.val.reasonValidHex',
      reasonParams: { token },
    };
  }
  if (/^[01]+[bB]$/.test(token)) {
    return {
      kind: 'valid',
      valid: true,
      categoryKey: 'chapters.ch3.val.catValidBin',
      reasonKey: 'chapters.ch3.val.reasonValidBin',
      reasonParams: { token },
    };
  }
  if (/^[+-]?[0-9]+[dD]?$/.test(token)) {
    return {
      kind: 'valid',
      valid: true,
      categoryKey: 'chapters.ch3.val.catValidDec',
      reasonKey: 'chapters.ch3.val.reasonValidDec',
      reasonParams: { token },
    };
  }

  // Check 3: Reserved word check
  const lower = token.toLowerCase();
  const isInstruction = (INSTRUCTIONS as readonly string[]).includes(lower);
  const isRegister = (ALL_REGISTERS as readonly string[]).includes(lower);
  const isDirective = (DIRECTIVES as readonly string[]).includes(lower) || (DIRECTIVES as readonly string[]).includes('.' + lower);

  if (isInstruction || isRegister || isDirective) {
    const reservedKindKey: TranslationKey = isInstruction
      ? 'chapters.ch3.val.kindInstr'
      : isRegister
      ? 'chapters.ch3.val.kindReg'
      : 'chapters.ch3.val.kindDir';
    return {
      kind: 'invalid',
      valid: false,
      categoryKey: 'chapters.ch3.val.catReserved',
      reasonKey: 'chapters.ch3.val.reasonReserved',
      reasonParams: { token },
      reservedKindKey,
    };
  }

  // Check 4: Identifier naming rules
  if (/^[0-9]/.test(token)) {
    return {
      kind: 'invalid',
      valid: false,
      categoryKey: 'chapters.ch3.val.catStartsDigit',
      reasonKey: 'chapters.ch3.val.reasonStartsDigit',
      reasonParams: { token },
    };
  }

  if (/^[a-zA-Z_@?$][a-zA-Z0-9_@?$]{0,246}$/.test(token)) {
    return {
      kind: 'valid',
      valid: true,
      categoryKey: 'chapters.ch3.val.catValidId',
      reasonKey: 'chapters.ch3.val.reasonValidId',
      reasonParams: { token },
    };
  }

  return {
    kind: 'invalid',
    valid: false,
    categoryKey: 'chapters.ch3.val.catInvalidChars',
    reasonKey: 'chapters.ch3.val.reasonInvalidChars',
    reasonParams: { token },
  };
}

export const Ch3Page: React.FC = () => {
  const { t, tNodes } = useI18n();
  const [selectedSection, setSelectedSection] = useState<string>('data');
  const [testToken, setTestToken] = useState<string>('FFh');
  const [locTypeSize, setLocTypeSize] = useState<1 | 2 | 4>(4);
  const [locCount, setLocCount] = useState<number>(5);
  const [dataKindTab, setDataKindTab] = useState<'data' | 'dataUninit'>('data');

  const validationResult = validateMasmToken(testToken);
  const effectiveReasonParams = validationResult.reservedKindKey
    ? { ...validationResult.reasonParams, kind: t(validationResult.reservedKindKey) }
    : validationResult.reasonParams;

  const sectionsInfo: Record<string, { title: string; desc: string; tip: string }> = {
    include: {
      title: t('chapters.ch3.sections.includeTitle'),
      desc: t('chapters.ch3.sections.includeDesc'),
      tip: t('chapters.ch3.sections.includeTip'),
    },
    data: {
      title: t('chapters.ch3.sections.dataTitle'),
      desc: t('chapters.ch3.sections.dataDesc'),
      tip: t('chapters.ch3.sections.dataTip'),
    },
    code: {
      title: t('chapters.ch3.sections.codeTitle'),
      desc: t('chapters.ch3.sections.codeDesc'),
      tip: t('chapters.ch3.sections.codeTip'),
    },
    proc: {
      title: t('chapters.ch3.sections.procTitle'),
      desc: t('chapters.ch3.sections.procDesc'),
      tip: t('chapters.ch3.sections.procTip'),
    },
    exit: {
      title: t('chapters.ch3.sections.exitTitle'),
      desc: t('chapters.ch3.sections.exitDesc'),
      tip: t('chapters.ch3.sections.exitTip'),
    },
  };

  const sampleCode = `INCLUDE Irvine32.inc

.data
    val1 BYTE 10h
    val2 WORD 1000h
    val3 DWORD 100000h
    arr  DWORD 5 DUP(0)
    str1 BYTE "COE224 Assembly", 0

.code
main PROC
    mov eax, val3
    call WriteHex
    call Crlf
    exit
main ENDP
END main
`;

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <Link to="/chapters" className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:underline mb-2">
            <ArrowLeft size={13} className="rtl:rotate-180" />
            <span>{t('chapters.backToChapters')}</span>
          </Link>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>{t('chapters.ch3.title')}</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {t('chapters.ch3.subtitle')}
          </p>
        </div>
        <OpenInPlayground code={sampleCode} />
      </div>

      {/* Widget 1: Code Dissector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-3">
          <div className="flex items-center gap-2 text-sky-400 font-bold text-sm border-b border-slate-800 pb-2">
            <Code2 size={18} />
            <span>{t('chapters.ch3.w1Title')}</span>
          </div>

          <div dir="ltr" className="bg-slate-950 p-4 rounded-lg font-mono text-xs space-y-2 border border-slate-800 select-none text-left">
            <div
              onClick={() => setSelectedSection('include')}
              className={`p-1.5 rounded cursor-pointer transition border ${
                selectedSection === 'include'
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                  : 'hover:bg-slate-900 border-transparent text-slate-400'
              }`}
            >
              INCLUDE Irvine32.inc
            </div>

            <div
              onClick={() => setSelectedSection('data')}
              className={`p-2 rounded cursor-pointer transition border space-y-1 ${
                selectedSection === 'data'
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'hover:bg-slate-900 border-transparent text-slate-400'
              }`}
            >
              <span className="font-bold text-emerald-400">.data</span>
              <div className="pl-4 space-y-0.5 text-slate-300">
                <div>myVar DWORD 12345678h</div>
                <div>greeting BYTE "Welcome", 0</div>
              </div>
            </div>

            <div
              onClick={() => setSelectedSection('code')}
              className={`p-2 rounded cursor-pointer transition border space-y-1 ${
                selectedSection === 'code'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'hover:bg-slate-900 border-transparent text-slate-400'
              }`}
            >
              <span className="font-bold text-amber-400">.code</span>
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedSection('proc');
                }}
                className={`pl-4 p-1 rounded border my-1 ${
                  selectedSection === 'proc'
                    ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                    : 'border-transparent text-slate-300'
                }`}
              >
                <div>main PROC</div>
                <div className="pl-4 py-1 space-y-0.5">
                  <div>mov eax, myVar</div>
                  <div>call WriteInt</div>
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSection('exit');
                    }}
                    className={`inline-block px-1 rounded border ${
                      selectedSection === 'exit'
                        ? 'bg-rose-500/20 border-rose-400 text-rose-300 font-bold'
                        : 'border-transparent text-rose-400 font-semibold'
                    }`}
                  >
                    exit
                  </div>
                </div>
                <div>main ENDP</div>
              </div>
              <div className="text-slate-500">END main</div>
            </div>
          </div>
        </div>

        {/* Section Info Card */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sky-400 font-bold text-sm border-b border-slate-800 pb-2">
              <Database size={18} />
              <span>{t('chapters.ch3.sectionDetails')}</span>
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-bold text-white">
                {sectionsInfo[selectedSection]?.title}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {sectionsInfo[selectedSection]?.desc}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-amber-300">
              <strong>{t('chapters.ch3.tipPrefix')}</strong> {sectionsInfo[selectedSection]?.tip}
            </div>
          </div>
        </div>
      </div>

      {/* Widget 2: MASM Identifier & Literal Validator */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2 text-teal-400 font-bold text-sm">
            <ShieldAlert size={18} />
            <span>{t('chapters.ch3.w2Title')}</span>
          </div>
          <span className="text-xs text-slate-400">{t('chapters.ch3.w2Sub')}</span>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-slate-400">{t('chapters.ch3.quickCases')}</span>
          {[
            { label: t('chapters.ch3.pTrap'), val: 'FFh' },
            { label: t('chapters.ch3.pValidHex'), val: '0FFh' },
            { label: 'myVar_1', val: 'myVar_1' },
            { label: t('chapters.ch3.pDigit'), val: '1stCount' },
            { label: t('chapters.ch3.pMov'), val: 'mov' },
            { label: '@loop_label', val: '@loop_label' },
          ].map((preset) => (
            <button
              key={preset.val}
              onClick={() => setTestToken(preset.val)}
              className={`px-2.5 py-1 text-xs rounded border transition ${
                testToken === preset.val
                  ? 'bg-teal-500/20 border-teal-400 text-teal-300 font-bold'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Input Field */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-slate-950 p-4 rounded-lg border border-slate-800">
          <label className="text-xs text-slate-400 whitespace-nowrap">
            {t('chapters.ch3.inputLabel')}
          </label>
          <input
            dir="ltr"
            type="text"
            value={testToken}
            onChange={(e) => setTestToken(e.target.value)}
            placeholder={t('chapters.ch3.inputPlaceholder')}
            className="flex-1 px-3 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono text-sm focus:border-teal-500 focus:outline-none text-left"
          />
        </div>

        {/* Diagnostic Result Card */}
        <div className={`p-4 rounded-xl border space-y-3 transition-colors ${
          validationResult.valid
            ? 'bg-emerald-950/20 border-emerald-500/50 text-emerald-200'
            : validationResult.kind === 'trap'
            ? 'bg-amber-950/30 border-amber-500/60 text-amber-200'
            : 'bg-rose-950/20 border-rose-500/50 text-rose-200'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {validationResult.valid ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
              )}
              <span className="font-bold text-sm tracking-wide">
                {t(validationResult.categoryKey)}
              </span>
            </div>
            <span className={`px-2.5 py-0.5 rounded text-xs font-bold uppercase ${
              validationResult.valid
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
            }`}>
              {validationResult.valid ? t('chapters.ch3.badgeValid') : t('chapters.ch3.badgeError')}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-200 font-sans">
            {tNodes(validationResult.reasonKey, effectiveReasonParams)}
          </p>
        </div>
      </div>

      {/* Widget 3: Location Counter ($), Symbolic Constants (=, EQU, TEXTEQU) & Build Pipeline (Ch 3.3–3.5) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
            <Database size={18} />
            <span>{t('chapters.ch3.w3Title')}</span>
          </div>
          <div dir="ltr" className="flex items-center gap-1.5 text-xs font-mono">
            {([
              { size: 1 as const, label: 'BYTE (1)' },
              { size: 2 as const, label: 'WORD (2)' },
              { size: 4 as const, label: 'DWORD (4)' },
            ]).map((item) => (
              <button
                key={item.size}
                onClick={() => setLocTypeSize(item.size)}
                className={`px-2.5 py-1 rounded border transition ${
                  locTypeSize === item.size
                    ? 'bg-sky-500/20 border-sky-400 text-sky-300 font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Interactive $ Counter */}
          <div className="lg:col-span-6 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 font-semibold">{t('chapters.ch3.locCountLabel')}</span>
              <input
                dir="ltr"
                type="range"
                min={1}
                max={12}
                value={locCount}
                onChange={(e) => setLocCount(Number(e.target.value))}
                className="w-32"
              />
            </div>

            <div dir="ltr" className="p-3 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[11px] text-slate-200 space-y-1 text-left">
              <div>
                list {locTypeSize === 1 ? 'BYTE' : locTypeSize === 2 ? 'WORD' : 'DWORD'} {locCount} DUP(0)
              </div>
              <div className="text-sky-300">ListBytes = ($ - list) ; = {locCount * locTypeSize} bytes</div>
              <div className="text-emerald-300">ListCount = ($ - list) / {locTypeSize} ; = {locCount} elements</div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">$ - list</span>
                <span dir="ltr" className="font-mono text-lg font-bold text-sky-400">{locCount * locTypeSize}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">($ - list) / TYPE</span>
                <span dir="ltr" className="font-mono text-lg font-bold text-emerald-400">{locCount}</span>
              </div>
            </div>
          </div>

          {/* Symbolic Constants & .DATA vs .DATA? & Signed/Multi-word Types */}
          <div className="lg:col-span-6 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-400">{t('chapters.ch3.constTitle')}</span>
              <div dir="ltr" className="flex gap-1">
                <button
                  onClick={() => setDataKindTab('data')}
                  className={`px-2 py-0.5 rounded font-mono border ${
                    dataKindTab === 'data'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  .DATA
                </button>
                <button
                  onClick={() => setDataKindTab('dataUninit')}
                  className={`px-2 py-0.5 rounded font-mono border ${
                    dataKindTab === 'dataUninit'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  .DATA?
                </button>
              </div>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              {dataKindTab === 'data' ? tNodes('chapters.ch3.dataSegDesc') : tNodes('chapters.ch3.dataUninitDesc')}
            </p>

            <div className="grid grid-cols-3 gap-2 font-mono text-[11px]" dir="ltr">
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <span className="text-sky-300 font-bold block">=</span>
                <span className="text-slate-400 text-[10px] font-sans">{t('chapters.ch3.eqRule')}</span>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <span className="text-rose-300 font-bold block">EQU</span>
                <span className="text-slate-400 text-[10px] font-sans">{t('chapters.ch3.equRule')}</span>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <span className="text-emerald-300 font-bold block">TEXTEQU</span>
                <span className="text-slate-400 text-[10px] font-sans">{t('chapters.ch3.textequRule')}</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">{tNodes('chapters.ch3.typesAndPipeline')}</p>
          </div>
        </div>
      </div>

      {/* Chapter 3 Quiz */}
      <ChapterQuiz chapter={3} questions={ch3Questions} />
    </div>
  );
};
