// COE224: Module 5 - Stack Operations & Procedures (Chapter 5)

import React, { useState } from 'react';
import { OpenInPlayground } from '../shared/OpenInPlayground';
import { ArrowLeft, Layers, ArrowDown, RefreshCw, Repeat, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChapterQuiz, QuizQuestion } from '../shared/ChapterQuiz';
import { useI18n } from '../../i18n';

const ch5Questions: QuizQuestion[] = [
  {
    id: 'ch5-q1',
    question: 'When executing a 32-bit "push eax" instruction, how does the Stack Pointer (ESP) register change?',
    options: [
      'ESP is decremented by 4 (ESP = ESP - 4)',
      'ESP is incremented by 4 (ESP = ESP + 4)',
      'ESP is decremented by 1 (ESP = ESP - 1)',
      'ESP remains completely unchanged'
    ],
    correctIndex: 0,
    explanation: 'In IA-32 protected mode, the stack grows downwards toward lower memory addresses. Pushing a 32-bit DWORD decrements ESP by 4 bytes before writing the data to [ESP].'
  },
  {
    id: 'ch5-q2',
    question: 'In what ordering discipline are values retrieved from the runtime stack using POP?',
    options: [
      'LIFO (Last-In, First-Out)',
      'FIFO (First-In, First-Out)',
      'Sorted ascending numerical order',
      'Random direct-offset access'
    ],
    correctIndex: 0,
    explanation: 'The runtime stack operates strictly on the Last-In, First-Out (LIFO) discipline: the most recently pushed item is at the top of the stack and is retrieved by the next POP.'
  },
  {
    id: 'ch5-q3',
    question: 'When the CPU executes a "CALL" instruction to invoke a procedure, what value is automatically pushed onto the stack?',
    options: [
      'The return address (address of the instruction immediately following the CALL)',
      'The contents of all 8 general-purpose registers (EAX through EDI)',
      'The current state of the EFLAGS register',
      'The base address of the procedure\'s local stack frame'
    ],
    correctIndex: 0,
    explanation: 'CALL automatically pushes the current EIP (the return address of the subsequent instruction) onto the stack before setting EIP to the target procedure address. The RET instruction pops this return address back into EIP.'
  },
  {
    id: 'ch5-q4',
    question: 'What machine instructions does the MASM assembler automatically generate for "MyProc PROC USES ebx esi"?',
    options: [
      'push ebx then push esi at the procedure entry; pop esi then pop ebx before RET',
      'push ebx then push esi at the procedure entry; pop ebx then pop esi before RET',
      'mov ebx, 0 and mov esi, 0',
      'cmp ebx, esi'
    ],
    correctIndex: 0,
    explanation: 'The USES clause automatically pushes the specified registers in left-to-right order (EBX, then ESI), and pops them in reverse LIFO order (ESI, then EBX) before every RET instruction in the procedure.'
  },
  {
    id: 'ch5-q5',
    question: 'Suppose main calls Sub1, which then calls Sub2. What return address sits at the very top of the stack [ESP] while executing inside Sub2?',
    options: [
      'The return address back into Sub1 (so Sub2 RET returns to Sub1 first)',
      'The return address back into main',
      'Both return addresses merged into EBP',
      'Zero until RET executes'
    ],
    correctIndex: 0,
    explanation: 'Nested CALLs stack return addresses in LIFO order: main pushes its return address first, then Sub1 calls Sub2 pushing Sub1\'s return address on top at [ESP].'
  },
  {
    id: 'ch5-q6',
    question: 'Which Irvine32 procedure checks whether AL holds an ASCII decimal digit (\'0\'..\'9\') and reports the result in the Zero Flag (ZF = 1)?',
    options: ['IsDigit', 'WriteInt', 'Str_compare', 'ParseDecimal32'],
    correctIndex: 0,
    explanation: 'IsDigit inspects AL and sets ZF = 1 when AL is between 30h (\'0\') and 39h (\'9\'), or clears ZF = 0 otherwise.'
  }
];

const IRVINE_REF_ITEMS = [
  { name: 'WriteString', cat: 'io', inp: 'EDX = OFFSET str', out: 'Console text', flags: '—' },
  { name: 'WriteInt / WriteHex / WriteBin', cat: 'io', inp: 'EAX = value', out: 'Console number', flags: '—' },
  { name: 'WriteHexB / WriteBinB', cat: 'io', inp: 'EAX = val, EBX = 1|2|4', out: 'Fixed-width hex/bin', flags: '—' },
  { name: 'DumpRegs / DumpMem', cat: 'io', inp: 'ESI, ECX, EBX (mem)', out: 'CPU/Memory dump', flags: '—' },
  { name: 'IsDigit', cat: 'num', inp: 'AL = ASCII byte', out: 'ZF = 1 if digit', flags: 'ZF' },
  { name: 'ParseDecimal32 / ParseInteger32', cat: 'num', inp: 'EDX = ptr, ECX = len', out: 'EAX = int value', flags: 'CF, OF' },
  { name: 'Str_length', cat: 'str', inp: 'EDX = OFFSET str', out: 'EAX = length', flags: '—' },
  { name: 'Str_copy', cat: 'str', inp: 'ESI = src, EDI = dst', out: 'Copies to dst', flags: '—' },
  { name: 'Str_compare', cat: 'str', inp: 'ESI = s1, EDI = s2', out: 'Lexicographic CMP', flags: 'ZF, CF' },
  { name: 'Str_trim / Str_ucase', cat: 'str', inp: 'EDX = str, AL = delim', out: 'Modified in-place', flags: '—' },
] as const;

export const Ch5Page: React.FC = () => {
  const { t, tNodes } = useI18n();
  const [stack, setStack] = useState<number[]>([0x00000000, 0x00000000]);
  const [espOffset, setEspOffset] = useState<number>(0); // 0 = empty stack, negative = pushed
  const [poppedVal, setPoppedVal] = useState<number | null>(null);

  // Widget 2 State: String Reversal & PROC USES
  const [revInput, setRevInput] = useState<string>('COE224');
  const [revStep, setRevStep] = useState<number>(0);
  const [usesEcxEnabled, setUsesEcxEnabled] = useState<boolean>(false);

  // Widget 3: Nested Calls Stack Depth & Irvine32 Reference (Ch 5.2.3, 5.4)
  const [nestStep, setNestStep] = useState<number>(0);
  const [irvineQuery, setIrvineQuery] = useState<string>('');
  const [irvineCat, setIrvineCat] = useState<'all' | 'io' | 'str' | 'num'>('all');

  const filteredIrvine = IRVINE_REF_ITEMS.filter((item) => {
    const matchesCat = irvineCat === 'all' || item.cat === irvineCat;
    const q = irvineQuery.trim().toLowerCase();
    const matchesQ = !q || item.name.toLowerCase().includes(q) || item.inp.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  // String reversal derived values
  const cleanStr = revInput.slice(0, 6);
  const n = cleanStr.length;
  const maxRevSteps = n * 2;
  const clampedStep = Math.min(revStep, maxRevSteps);

  // Pushing phase: steps 1..n
  // Popping phase: steps n+1..2n
  let currentRevStack: string[] = [];
  let currentOutputStr = '';

  if (clampedStep <= n) {
    currentRevStack = cleanStr.slice(0, clampedStep).split('').reverse();
    currentOutputStr = '';
  } else {
    const popCount = clampedStep - n;
    currentRevStack = cleanStr.slice(0, n - popCount).split('').reverse();
    currentOutputStr = cleanStr.split('').reverse().slice(0, popCount).join('');
  }

  const baseAddress = 0x0012fff0;
  const currentEsp = baseAddress - stack.length * 4;

  const pushVal = (val: number) => {
    setStack([val, ...stack]);
    setEspOffset(espOffset - 4);
    setPoppedVal(null);
  };

  const popVal = () => {
    if (stack.length === 0) return;
    const [top, ...rest] = stack;
    setStack(rest);
    setEspOffset(espOffset + 4);
    setPoppedVal(top);
  };

  const resetStack = () => {
    setStack([0x00000000, 0x00000000]);
    setEspOffset(0);
    setPoppedVal(null);
  };

  const sampleCode = `INCLUDE Irvine32.inc

.code
main PROC
    mov eax, 10h
    mov ebx, 20h

    ; Push values onto stack (ESP decreases by 4 each time)
    push eax
    push ebx

    ; Call subroutine (pushes return address)
    call SwapAndDisplay

    exit
main ENDP

SwapAndDisplay PROC
    pop edx    ; Pop return address temporarily
    pop eax    ; gets 20h
    pop ebx    ; gets 10h
    push edx   ; restore return address
    call DumpRegs
    ret
SwapAndDisplay ENDP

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
            <span>{t('chapters.ch5.title')}</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {t('chapters.ch5.subtitle')}
          </p>
        </div>
        <OpenInPlayground code={sampleCode} />
      </div>

      {/* Widget 1: Interactive Stack Column */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
            <Layers size={18} />
            <span>{t('chapters.ch5.w1Title')}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => pushVal(Math.floor(Math.random() * 0xffff))}
              className="px-3 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition"
            >
              {t('chapters.ch5.pushRandom')}
            </button>
            <button
              onClick={() => pushVal(0x10)}
              className="px-3 py-1 rounded bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition"
            >
              {t('chapters.ch5.push10h')}
            </button>
            <button
              onClick={popVal}
              disabled={stack.length === 0}
              className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-semibold transition"
            >
              {t('chapters.ch5.popBtn')}
            </button>
            <button
              onClick={resetStack}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
            >
              <RefreshCw size={13} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start text-xs">
          {/* Stack Visualizer (LTR locked for addresses and pointers) */}
          <div className="md:col-span-7 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-sans pb-1 border-b border-slate-800">
              <span className="flex items-center gap-1">
                <ArrowDown size={12} className="text-amber-400" />
                <span>{t('chapters.ch5.growsDown')}</span>
              </span>
              <span dir="ltr" className="font-mono">ESP: {currentEsp.toString(16).toUpperCase()}h</span>
            </div>

            <div dir="ltr" className="space-y-1.5 py-2 font-mono">
              {stack.map((val, idx) => {
                const isEsp = idx === 0;
                const slotAddr = baseAddress - (stack.length - idx) * 4;

                return (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-lg border transition flex items-center justify-between ${
                      isEsp
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-bold scale-[1.01]'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500">
                        {slotAddr.toString(16).toUpperCase()}h
                      </span>
                      {isEsp && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-500 text-white text-[9px] font-bold">
                          ← ESP
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-bold text-amber-300">
                      {val.toString(16).toUpperCase().padStart(8, '0')}h
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Explanation & Popped value */}
          <div className="md:col-span-5 space-y-4 font-sans text-xs">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <span className="font-bold text-slate-300 block">{t('chapters.ch5.lastAction')}</span>
              {poppedVal !== null ? (
                <div className="text-emerald-400 text-sm font-bold">
                  {tNodes('chapters.ch5.poppedMsg', { hex: `${poppedVal.toString(16).toUpperCase().padStart(8, '0')}h` })}
                </div>
              ) : (
                <div className="text-slate-400 text-xs italic">
                  {t('chapters.ch5.emptyActionMsg')}
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1.5 text-slate-300 text-[11px] leading-relaxed">
              <p className="font-semibold text-amber-300">{t('chapters.ch5.examCallTitle')}</p>
              <p>{t('chapters.ch5.examCallIntro')}</p>
              <ol className="list-decimal ps-4 space-y-1 text-slate-400">
                <li>
                  <code dir="ltr" className="font-mono text-white">push EIP</code> ({t('chapters.ch5.examCallStep1')})
                </li>
                <li>
                  <code dir="ltr" className="font-mono text-white">jmp MyProc</code> ({t('chapters.ch5.examCallStep2')})
                </li>
              </ol>
              <p>{t('chapters.ch5.examCallRet')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Widget 2: String Reversal Stack Animator & PROC USES Bug Comparison */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
            <Repeat size={18} />
            <span>{t('chapters.ch5.w2Title')}</span>
          </div>
          <span className="text-xs text-slate-400">{t('chapters.ch5.w2Sub')}</span>
        </div>

        {/* Part 1: String Reversal Stepper */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wide">
                {t('chapters.ch5.part1Title')}
              </span>
              <input
                dir="ltr"
                type="text"
                maxLength={6}
                value={revInput}
                onChange={(e) => {
                  setRevInput(e.target.value);
                  setRevStep(0);
                }}
                className="w-24 px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-sky-300 font-mono text-center font-bold text-xs uppercase"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setRevStep(Math.max(0, clampedStep - 1))}
                disabled={clampedStep === 0}
                className="px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200"
              >
                {t('chapters.ch5.backBtn')}
              </button>
              <button
                onClick={() => setRevStep(clampedStep < maxRevSteps ? clampedStep + 1 : 0)}
                className="px-3 py-1 text-xs rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition"
              >
                {clampedStep < maxRevSteps
                  ? tNodes('chapters.ch5.nextStep', { next: clampedStep + 1, max: maxRevSteps })
                  : t('chapters.ch5.resetStepper')}
              </button>
            </div>
          </div>

          {/* Stepper Visualisation Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Source String */}
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
              <span className="text-slate-400 block text-[11px] font-sans">{t('chapters.ch5.srcChars')}</span>
              <div dir="ltr" className="flex gap-1.5 justify-center font-mono">
                {cleanStr.split('').map((char, i) => {
                  const isPushed = clampedStep > i;
                  const isCurrent = clampedStep === i + 1;
                  return (
                    <div
                      key={i}
                      className={`w-8 h-9 rounded flex items-center justify-center font-bold text-sm border transition ${
                        isCurrent
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300 scale-105'
                          : isPushed
                          ? 'bg-slate-950/80 border-slate-800 text-slate-500'
                          : 'bg-slate-950 border-slate-700 text-white'
                      }`}
                    >
                      {char}
                    </div>
                  );
                })}
              </div>
              <span className="text-[10px] text-slate-500 text-center block font-sans">
                {clampedStep <= n ? tNodes('chapters.ch5.pushingChars', { step: clampedStep }) : t('chapters.ch5.allPushed')}
              </span>
            </div>

            {/* Stack Visualizer */}
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
              <span className="text-slate-400 block text-[11px] font-sans">{t('chapters.ch5.runtimeStack')}</span>
              <div dir="ltr" className="flex flex-col-reverse gap-1 items-center min-h-[90px] justify-start py-1 font-mono">
                {currentRevStack.length === 0 ? (
                  <span className="text-slate-600 italic text-[11px] font-sans my-auto">{t('chapters.ch5.stackEmpty')}</span>
                ) : (
                  currentRevStack.map((char, idx) => (
                    <div
                      key={idx}
                      className="w-32 py-1 rounded bg-indigo-950/60 border border-indigo-500/40 text-indigo-300 font-bold text-center text-xs flex items-center justify-between px-3"
                    >
                      <span className="text-[10px] text-indigo-400">char '{char}'</span>
                      <span className="text-[10px] text-slate-500">
                        {idx === currentRevStack.length - 1 ? '← ESP' : ''}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Output String */}
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
              <span className="text-slate-400 block text-[11px] font-sans">{t('chapters.ch5.poppedOutput')}</span>
              <div dir="ltr" className="flex gap-1.5 justify-center font-mono">
                {cleanStr.split('').map((_, i) => {
                  const char = currentOutputStr[i];
                  return (
                    <div
                      key={i}
                      className={`w-8 h-9 rounded flex items-center justify-center font-bold text-sm border transition ${
                        char
                          ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-300'
                          : 'bg-slate-950 border-dashed border-slate-800 text-slate-700'
                      }`}
                    >
                      {char || '·'}
                    </div>
                  );
                })}
              </div>
              <span className="text-[10px] text-slate-500 text-center block font-sans">
                {clampedStep > n ? t('chapters.ch5.poppingReverse') : t('chapters.ch5.waitingPop')}
              </span>
            </div>
          </div>
        </div>

        {/* Part 2: Corrupted ECX Loop Counter Bug */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wide">
                {t('chapters.ch5.part2Title')}
              </span>
            </div>
            <button
              onClick={() => setUsesEcxEnabled(!usesEcxEnabled)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition border ${
                usesEcxEnabled
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-rose-500/20 border-rose-400 text-rose-300'
              }`}
            >
              {usesEcxEnabled ? t('chapters.ch5.modeSafe') : t('chapters.ch5.modeBug')}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {/* Outer Caller */}
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
              <span className="text-sky-400 font-bold block font-sans text-[11px]">
                {t('chapters.ch5.callerMain')}
              </span>
              <pre dir="ltr" className="font-mono text-slate-300 leading-relaxed text-[11px] text-left overflow-x-auto">
{`mov ecx, 3          ; Outer loop count = 3
OuterLoop:
    call InnerProc  ; calls subroutine
    loop OuterLoop  ; decrements ECX and repeats`}
              </pre>
            </div>

            {/* Inner Subroutine */}
            <div className={`p-3 rounded-lg border space-y-1.5 ${
              usesEcxEnabled
                ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/20 border-rose-500/40 text-rose-200'
            }`}>
              <span className="font-bold block font-sans text-[11px] flex items-center justify-between">
                <span>{usesEcxEnabled ? t('chapters.ch5.innerSafeTitle') : t('chapters.ch5.innerBugTitle')}</span>
                <span className="text-[10px] uppercase font-bold">
                  {usesEcxEnabled ? t('chapters.ch5.safeBadge') : t('chapters.ch5.trapBadge')}
                </span>
              </span>
              <pre dir="ltr" className="font-mono text-slate-300 leading-relaxed text-[11px] text-left overflow-x-auto">
{usesEcxEnabled ? (
`InnerProc PROC USES ecx
    ; MASM auto generates: push ecx
    mov ecx, 10
L2: loop L2         ; ECX becomes 0
    ; MASM auto generates: pop ecx (restores 3!)
    ret
InnerProc ENDP`
) : (
`InnerProc PROC
    mov ecx, 10     ; Overwrites caller's ECX!
L2: loop L2         ; ECX decrements to 0
    ret             ; Returns with ECX = 0!
InnerProc ENDP      ; main's loop decrements 0 -> FFFFFFFFh!`
)}
              </pre>
            </div>
          </div>

          <div className={`p-3 rounded-lg text-xs leading-relaxed border ${
            usesEcxEnabled
              ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-950/30 border-rose-500/30 text-rose-300'
          }`}>
            {usesEcxEnabled ? (
              <p>
                <strong>{t('chapters.ch5.protectedPrefix')}</strong> {t('chapters.ch5.protectedText')}
              </p>
            ) : (
              <p>
                <strong>{t('chapters.ch5.fatalPrefix')}</strong> {t('chapters.ch5.fatalText')}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Widget 3: Nested Calls Visualizer (Ch 5.2.3) & Irvine32 Cheatsheet (Ch 5.4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Nested Calls Stack Depth */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-sky-400 font-bold text-sm">{t('chapters.ch5.w3NestTitle')}</span>
            <button
              onClick={() => setNestStep((s) => (s < 4 ? s + 1 : 0))}
              className="px-3 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
            >
              {nestStep < 4 ? t('chapters.ch5.nestNextBtn') : t('chapters.ch5.resetStepper')}
            </button>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">{t('chapters.ch5.nestActiveProc')}</span>
              <span dir="ltr" className="font-mono font-bold text-emerald-300 px-2 py-0.5 rounded bg-emerald-950/30 border border-emerald-500/40">
                {nestStep === 0 || nestStep === 4 ? 'main' : nestStep === 2 ? 'Sub2' : 'Sub1'}
              </span>
            </div>

            <div dir="ltr" className="font-mono space-y-1 pt-1">
              <div className="text-[10px] text-slate-500 uppercase">Return Address Stack ([ESP] top first):</div>
              {nestStep === 0 || nestStep === 4 ? (
                <div className="p-2 rounded bg-slate-900 border border-dashed border-slate-700 text-slate-500 text-center">
                  (Main frame — no child return addresses)
                </div>
              ) : (
                <>
                  {nestStep === 2 && (
                    <div className="p-2 rounded bg-amber-950/30 border border-amber-500/40 text-amber-300 flex justify-between">
                      <span>ret → Sub1 (00401025h)</span>
                      <span className="text-[10px]">← ESP</span>
                    </div>
                  )}
                  <div className="p-2 rounded bg-sky-950/30 border border-sky-500/40 text-sky-300 flex justify-between">
                    <span>ret → main (0040100Ah)</span>
                    <span className="text-[10px]">{nestStep !== 2 ? '← ESP' : ''}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <p className="text-[11px] text-slate-300 leading-relaxed">
            {tNodes(`chapters.ch5.nestStep${nestStep}` as 'chapters.ch5.nestStep0')}
          </p>
        </div>

        {/* Searchable Irvine32 Reference Card */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <span className="text-emerald-400 font-bold text-sm">{t('chapters.ch5.w3IrvineTitle')}</span>
            <div className="flex flex-wrap gap-1 text-xs">
              {(['all', 'io', 'str', 'num'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setIrvineCat(cat)}
                  className={`px-2 py-0.5 rounded border transition ${
                    irvineCat === cat
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {t(`chapters.ch5.irvineCats.${cat}`)}
                </button>
              ))}
            </div>
          </div>

          <input
            dir="ltr"
            type="text"
            value={irvineQuery}
            onChange={(e) => setIrvineQuery(e.target.value)}
            placeholder={t('chapters.ch5.irvineSearchPlaceholder')}
            className="w-full px-3 py-1.5 rounded bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none text-left"
          />

          <div dir="ltr" className="max-h-56 overflow-y-auto space-y-1.5 pr-1 text-xs font-mono">
            {filteredIrvine.map((proc) => (
              <div
                key={proc.name}
                className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]"
              >
                <span className="font-bold text-sky-300">{proc.name}</span>
                <span className="text-slate-400">{proc.inp}</span>
                <span className="text-emerald-300">{proc.out}</span>
                <span className="text-amber-300">{proc.flags}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chapter 5 Quiz */}
      <ChapterQuiz chapter={5} questions={ch5Questions} />
    </div>
  );
};
