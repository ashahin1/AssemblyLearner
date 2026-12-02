// COE224: Module 7 - Bit Shifts, Rotations & Integer Arithmetic (Chapter 7)

import React, { useState } from 'react';
import { OpenInPlayground } from '../shared/OpenInPlayground';
import { ArrowLeft, Repeat, ArrowRight, Divide, Binary, Calculator } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChapterQuiz, QuizQuestion } from '../shared/ChapterQuiz';
import { useI18n } from '../../i18n';

const ch7Questions: QuizQuestion[] = [
  {
    id: 'ch7-q1',
    question: 'How does SAR (Shift Arithmetic Right) differ from SHR (Shift Logical Right) when operating on a negative number?',
    options: [
      'SAR duplicates the sign bit (MSB) into vacated positions on the left to preserve the negative sign, whereas SHR always inserts zeros',
      'SAR shifts bits to the left while SHR shifts to the right',
      'SAR does not affect the Carry Flag (CF)',
      'SAR performs division by 3 instead of division by 2'
    ],
    correctIndex: 0,
    explanation: 'SAR preserves the number\'s sign by filling newly emptied high-order bits with copies of the existing sign bit (Bit 7 or Bit 31). This allows arithmetic division of negative integers by powers of 2. SHR always shifts in 0s, turning negative numbers into large positive numbers.'
  },
  {
    id: 'ch7-q2',
    question: 'What is the exact mathematical effect of executing the assembly instruction "shl eax, 3"?',
    options: [
      'Multiplies EAX by 8 (EAX × 2^3)',
      'Divides EAX by 8',
      'Adds 3 to the contents of EAX',
      'Multiplies EAX by 3'
    ],
    correctIndex: 0,
    explanation: 'Each left shift by 1 bit multiplies the integer value by 2. Shifting left by n bits multiplies by 2^n. Thus, SHL EAX, 3 multiplies EAX by 2^3 = 8.'
  },
  {
    id: 'ch7-q3',
    question: 'Why must the CDQ instruction be executed immediately before "idiv ebx" when dividing a 32-bit signed integer in EAX?',
    options: [
      'CDQ sign-extends EAX across EDX to form the mandatory 64-bit signed dividend in EDX:EAX',
      'CDQ clears the EFLAGS register to prevent divide overflow traps',
      'CDQ checks whether the divisor EBX is zero',
      'CDQ converts decimal ASCII characters into binary machine integers'
    ],
    correctIndex: 0,
    explanation: '32-bit IDIV expects a 64-bit dividend in the register pair EDX:EAX. If EAX contains a negative number, EDX must be filled with FFFFFFFFh (-1); if positive, EDX must be 00000000h. CDQ automatically copies EAX\'s sign bit across all 32 bits of EDX.'
  },
  {
    id: 'ch7-q4',
    question: 'After executing a 32-bit integer division ("div ebx" or "idiv ebx"), which register holds the remainder?',
    options: [
      'EDX',
      'EAX',
      'EBX',
      'ECX'
    ],
    correctIndex: 0,
    explanation: 'For a 32-bit DIV/IDIV, the quotient is stored in EAX, and the remainder is stored in EDX.'
  },
  {
    id: 'ch7-q5',
    question: 'When adding two 64-bit integers in register pairs (EDX:EAX + EBX:ECX), which instruction adds the upper 32 bits together with any carry from the lower addition?',
    options: ['ADC EDX, EBX', 'ADD EDX, EBX', 'INC EDX', 'SHLD EDX, EBX, 1'],
    correctIndex: 0,
    explanation: 'After ADD EAX, ECX sets CF on 32-bit unsigned overflow, ADC EDX, EBX computes EDX = EDX + EBX + CF to propagate the carry cleanly into the upper 32 bits.'
  },
  {
    id: 'ch7-q6',
    question: 'How does RCL (Rotate Carry Left) differ from ROL (Rotate Left) on an 8-bit register?',
    options: [
      'RCL includes the Carry Flag as a 9th bit inside the rotation ring, shifting old CF into bit 0 and old MSB into CF',
      'RCL inserts zero bits into bit 0 instead of rotating',
      'RCL modifies all general-purpose registers simultaneously',
      'RCL multiplies the register value by 10'
    ],
    correctIndex: 0,
    explanation: 'ROL copies MSB into both LSB and CF within an 8-bit circle, while RCL chains CF directly between MSB and LSB as an extra 9th bit.'
  }
];

export const Ch7Page: React.FC = () => {
  const { t, tNodes } = useI18n();
  const [val, setVal] = useState<number>(0b10010110); // 96h = 150
  const [shiftOp, setShiftOp] = useState<'shl' | 'shr' | 'sar' | 'rol' | 'ror' | 'rcl' | 'rcr'>('shl');
  const [count, setCount] = useState<number>(1);
  const [cfIn, setCfIn] = useState<0 | 1>(1);
  const [adcStep, setAdcStep] = useState<number>(0);

  // Bit calculation
  const bits8 = (val & 0xff).toString(2).padStart(8, '0').split('');

  // Result calculation
  let res = val & 0xff;
  let cf = 0;
  if (shiftOp === 'shl') {
    cf = ((res >> (8 - count)) & 1) || 0;
    res = (res << count) & 0xff;
  } else if (shiftOp === 'shr') {
    cf = ((res >> (count - 1)) & 1) || 0;
    res = (res >> count) & 0xff;
  } else if (shiftOp === 'sar') {
    const signBit = res & 0x80;
    for (let i = 0; i < count; i++) {
      cf = res & 1;
      res = ((res >> 1) | signBit) & 0xff;
    }
  } else if (shiftOp === 'rol') {
    for (let i = 0; i < count; i++) {
      const msb = (res >> 7) & 1;
      res = ((res << 1) | msb) & 0xff;
      cf = msb;
    }
  } else if (shiftOp === 'ror') {
    for (let i = 0; i < count; i++) {
      const lsb = res & 1;
      res = ((res >> 1) | (lsb << 7)) & 0xff;
      cf = lsb;
    }
  } else if (shiftOp === 'rcl') {
    cf = cfIn;
    for (let i = 0; i < count; i++) {
      const msb = (res >> 7) & 1;
      res = ((res << 1) | cf) & 0xff;
      cf = msb;
    }
  } else if (shiftOp === 'rcr') {
    cf = cfIn;
    for (let i = 0; i < count; i++) {
      const lsb = res & 1;
      res = ((res >> 1) | (cf << 7)) & 0xff;
      cf = lsb;
    }
  }

  const resBits8 = res.toString(2).padStart(8, '0').split('');

  // Multiplier / Divider test (Unsigned vs Signed mode)
  const [isSignedMulDiv, setIsSignedMulDiv] = useState<boolean>(false);
  const [mulA, setMulA] = useState<number>(50);
  const [mulB, setMulB] = useState<number>(4);

  // Unsigned Multiply
  const fullMulProdUnsigned = BigInt(mulA >>> 0) * BigInt(mulB >>> 0);
  const mulLowUnsigned = Number(fullMulProdUnsigned & BigInt(0xffffffff)) >>> 0;
  const mulHighUnsigned = Number((fullMulProdUnsigned >> BigInt(32)) & BigInt(0xffffffff)) >>> 0;

  // Signed Multiply (IMUL)
  const fullMulProdSigned = BigInt(mulA | 0) * BigInt(mulB | 0);
  const mulLowSigned = Number(BigInt.asIntN(32, fullMulProdSigned));
  const mulHighSigned = Number(BigInt.asIntN(32, fullMulProdSigned >> BigInt(32)));
  const mulLowSignedHex = ((mulLowSigned & 0xffffffff) >>> 0).toString(16).toUpperCase().padStart(8, '0') + 'h';
  const mulHighSignedHex = ((mulHighSigned & 0xffffffff) >>> 0).toString(16).toUpperCase().padStart(8, '0') + 'h';

  // Division
  const [divNum, setDivNum] = useState<number>(200);
  const [divDen, setDivDen] = useState<number>(6);

  // Unsigned Division (DIV)
  const divQuotUnsigned = Math.floor((divNum >>> 0) / ((divDen >>> 0) || 1));
  const divRemUnsigned = (divNum >>> 0) % ((divDen >>> 0) || 1);

  // Signed Division (IDIV with CDQ)
  const sDivNum = divNum | 0;
  const sDivDen = (divDen | 0) || 1;
  const cdqEdx = sDivNum < 0 ? -1 : 0;
  const cdqEdxHex = ((cdqEdx & 0xffffffff) >>> 0).toString(16).toUpperCase().padStart(8, '0') + 'h';
  const divQuotSigned = Math.trunc(sDivNum / sDivDen);
  const divRemSigned = sDivNum % sDivDen;

  // Widget 3: 16-Bit MS-DOS Date Extractor
  const [dosYear, setDosYear] = useState<number>(2026);
  const [dosMonth, setDosMonth] = useState<number>(10);
  const [dosDay, setDosDay] = useState<number>(20);

  const yearOffset = Math.max(0, Math.min(127, dosYear - 1980));
  const cleanMonth = Math.max(1, Math.min(12, dosMonth));
  const cleanDay = Math.max(1, Math.min(31, dosDay));
  const packedDX = (((yearOffset & 0x7f) << 9) | ((cleanMonth & 0x0f) << 5) | (cleanDay & 0x1f)) & 0xffff;
  const dxHex = packedDX.toString(16).toUpperCase().padStart(4, '0') + 'h';
  const dxBin16 = packedDX.toString(2).padStart(16, '0');
  const yearBits = dxBin16.slice(0, 7);
  const monthBits = dxBin16.slice(7, 11);
  const dayBits = dxBin16.slice(11, 16);

  const sampleCode = `INCLUDE Irvine32.inc

.code
main PROC
    ; Bit shifting (multiply by 8)
    mov eax, 15
    shl eax, 3       ; 15 * 8 = 120
    call WriteInt
    call Crlf

    ; Rotate right by 1
    mov al, 96h
    ror al, 1
    call DumpRegs

    ; 32-bit Multiply
    mov eax, 1000
    mov ebx, 500
    mul ebx          ; EDX:EAX = 500,000

    ; 32-bit Divide
    mov edx, 0       ; clear high dividend
    mov ebx, 7
    div ebx          ; EAX = Quotient, EDX = Remainder
    call DumpRegs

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
            <span>{t('chapters.ch7.title')}</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {t('chapters.ch7.subtitle')}
          </p>
        </div>
        <OpenInPlayground code={sampleCode} />
      </div>

      {/* Widget 1: Interactive Shift / Rotate Barrel */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
            <Repeat size={18} />
            <span>{t('chapters.ch7.w1Title')}</span>
          </div>
          <div dir="ltr" className="flex flex-wrap items-center gap-2 text-xs">
            {(['shl', 'shr', 'sar', 'rol', 'ror', 'rcl', 'rcr'] as const).map((op) => (
              <button
                key={op}
                onClick={() => setShiftOp(op)}
                className={`px-2.5 py-1 rounded font-mono font-bold uppercase transition ${
                  shiftOp === op
                    ? 'bg-sky-600 text-white shadow'
                    : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {op}
              </button>
            ))}
            {(shiftOp === 'rcl' || shiftOp === 'rcr') && (
              <button
                onClick={() => setCfIn(cfIn ? 0 : 1)}
                className={`px-2.5 py-1 rounded font-mono font-bold border transition ${
                  cfIn
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-slate-950 border-slate-700 text-slate-400'
                }`}
              >
                {t('chapters.ch7.cfInBtn')}: {cfIn}
              </button>
            )}
          </div>
        </div>

        {/* Input byte & shift count */}
        <div className="flex items-center justify-center gap-6 text-xs py-2">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-sans">{t('chapters.ch7.inputAl')}</span>
            <input
              dir="ltr"
              type="number"
              min="0"
              max="255"
              value={val}
              onChange={(e) => setVal(Math.min(255, Math.max(0, parseInt(e.target.value) || 0)))}
              className="w-16 px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-sky-300 font-mono font-bold text-center"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-sans">{t('chapters.ch7.shiftCount')}</span>
            <input
              dir="ltr"
              type="number"
              min="1"
              max="7"
              value={count}
              onChange={(e) => setCount(Math.min(7, Math.max(1, parseInt(e.target.value) || 1)))}
              className="w-12 px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-teal-300 font-mono font-bold text-center"
            />
          </div>
        </div>

        {/* Bit Visualizer Before vs After (Strictly LTR for Bit 7 -> Bit 0 orientation) */}
        <div className="space-y-4 p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs">
          <div>
            <span className="text-slate-500 font-sans block mb-1 text-[11px]">
              {tNodes('chapters.ch7.beforeLabel', { op: shiftOp.toUpperCase(), count })}
            </span>
            <div dir="ltr" className="flex justify-center items-center gap-2 font-mono">
              {bits8.map((b, idx) => (
                <div key={idx} className="w-9 h-11 rounded bg-slate-900 border border-slate-700 flex items-center justify-center text-sm font-bold text-slate-300">
                  {b}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 text-sky-400 font-sans text-xs">
            <ArrowRight size={16} className="rtl:rotate-180" />
            <span>{tNodes('chapters.ch7.executingLabel', { op: shiftOp.toUpperCase(), count })}</span>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1 text-[11px] font-sans">
              <span className="text-slate-500">{t('chapters.ch7.resultAl')}</span>
              <span className="text-amber-400 font-bold">{tNodes('chapters.ch7.cfLabel', { cf })}</span>
            </div>
            <div dir="ltr" className="flex justify-center items-center gap-2 font-mono">
              {resBits8.map((b, idx) => (
                <div key={idx} className="w-9 h-11 rounded bg-sky-950/40 border border-sky-500/50 flex items-center justify-center text-sm font-bold text-sky-300">
                  {b}
                </div>
              ))}
              <div className="w-9 h-11 rounded bg-amber-950/40 border border-amber-500 flex flex-col items-center justify-center text-[10px] text-amber-300 font-bold ml-2">
                <span>CF</span>
                <span>{cf}</span>
              </div>
            </div>
          </div>

          {shiftOp === 'sar' && (
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 font-sans leading-relaxed">
              <strong>{t('chapters.ch7.sarTitle')}</strong>{' '}
              {tNodes('chapters.ch7.sarBody', { signBit: (val & 0x80) ? t('chapters.ch7.sarNeg') : t('chapters.ch7.sarPos') })}
            </div>
          )}
        </div>
      </div>

      {/* Widget 2: MUL & DIV Visualizer (Unsigned vs Signed Toggle) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2 text-teal-400 font-bold text-sm">
            <Calculator size={18} />
            <span>{t('chapters.ch7.w2Title')}</span>
          </div>
          <button
            onClick={() => setIsSignedMulDiv(!isSignedMulDiv)}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition border ${
              isSignedMulDiv
                ? 'bg-purple-500/20 border-purple-400 text-purple-300'
                : 'bg-teal-500/20 border-teal-400 text-teal-300'
            }`}
          >
            {isSignedMulDiv ? t('chapters.ch7.modeSigned') : t('chapters.ch7.modeUnsigned')}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Multiplication Card */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-bold text-teal-400 font-sans text-sm flex items-center gap-1.5">
                <Repeat size={16} />
                <span>{isSignedMulDiv ? t('chapters.ch7.mulSignedTitle') : t('chapters.ch7.mulUnsignedTitle')}</span>
              </span>
              <span className="text-[10px] text-slate-500 font-sans">
                {isSignedMulDiv ? t('chapters.ch7.mulSignedSub') : t('chapters.ch7.mulUnsignedSub')}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-300">
              <span className="font-sans">{t('chapters.ch7.multiplicand')}</span>
              <input
                dir="ltr"
                type="number"
                value={mulA}
                onChange={(e) => setMulA(parseInt(e.target.value) || 0)}
                className="w-28 px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-right text-sky-300 font-bold"
              />
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-sans">{t('chapters.ch7.multiplier')}</span>
              <input
                dir="ltr"
                type="number"
                value={mulB}
                onChange={(e) => setMulB(parseInt(e.target.value) || 0)}
                className="w-28 px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-right text-teal-300 font-bold"
              />
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5 pt-2">
              <span className="text-[10px] text-slate-400 font-sans block">{t('chapters.ch7.mulPairLabel')}</span>
              <div dir="ltr" className="flex items-center justify-between font-mono text-xs font-bold text-amber-300">
                <span>EDX: {isSignedMulDiv ? `${mulHighSignedHex} (${mulHighSigned})` : mulHighUnsigned}</span>
                <span>EAX: {isSignedMulDiv ? `${mulLowSignedHex} (${mulLowSigned})` : mulLowUnsigned}</span>
              </div>
            </div>
          </div>

          {/* Division Card */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-bold text-amber-400 font-sans text-sm flex items-center gap-1.5">
                <Divide size={16} />
                <span>{isSignedMulDiv ? t('chapters.ch7.divSignedTitle') : t('chapters.ch7.divUnsignedTitle')}</span>
              </span>
              <span className="text-[10px] text-slate-500 font-sans">
                {isSignedMulDiv ? t('chapters.ch7.divSignedSub') : t('chapters.ch7.divUnsignedSub')}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-300">
              <span className="font-sans">{t('chapters.ch7.dividend')}</span>
              <input
                dir="ltr"
                type="number"
                value={divNum}
                onChange={(e) => setDivNum(parseInt(e.target.value) || 0)}
                className="w-28 px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-right text-sky-300 font-bold"
              />
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-sans">{t('chapters.ch7.divisor')}</span>
              <input
                dir="ltr"
                type="number"
                value={divDen}
                onChange={(e) => setDivDen(parseInt(e.target.value) || 1)}
                className="w-28 px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-right text-teal-300 font-bold"
              />
            </div>

            {isSignedMulDiv && (
              <div className="p-2 rounded bg-purple-950/30 border border-purple-500/30 text-[11px] text-purple-200 font-sans">
                <strong>{t('chapters.ch7.cdqLabel')}</strong>{' '}
                {tNodes('chapters.ch7.cdqBody', { hex: cdqEdxHex, dec: cdqEdx })}
              </div>
            )}

            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5 pt-2">
              <span className="text-[10px] text-slate-400 font-sans block">{t('chapters.ch7.divPairLabel')}</span>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-emerald-400">
                  {tNodes('chapters.ch7.quotient', { val: isSignedMulDiv ? divQuotSigned : divQuotUnsigned })}
                </span>
                <span className="text-amber-400">
                  {tNodes('chapters.ch7.remainder', { val: isSignedMulDiv ? divRemSigned : divRemUnsigned })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Widget 3: 16-Bit MS-DOS File Date Stamp Bitfield Extractor */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
            <Binary size={18} />
            <span>{t('chapters.ch7.w3Title')}</span>
          </div>
          <span className="text-xs text-slate-400">{t('chapters.ch7.w3Sub')}</span>
        </div>

        {/* Date Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
          <div>
            <label className="text-slate-400 block mb-1 font-sans">{t('chapters.ch7.yearLabel')}</label>
            <input
              dir="ltr"
              type="number"
              min="1980"
              max="2107"
              value={dosYear}
              onChange={(e) => setDosYear(Math.min(2107, Math.max(1980, parseInt(e.target.value) || 1980)))}
              className="w-full px-3 py-1.5 rounded bg-slate-900 border border-purple-500/50 font-mono text-purple-300 font-bold"
            />
            <span className="text-[10px] text-slate-500 font-sans mt-0.5 block">
              {tNodes('chapters.ch7.yearNote', { offset: yearOffset })}
            </span>
          </div>

          <div>
            <label className="text-slate-400 block mb-1 font-sans">{t('chapters.ch7.monthLabel')}</label>
            <input
              dir="ltr"
              type="number"
              min="1"
              max="12"
              value={dosMonth}
              onChange={(e) => setDosMonth(Math.min(12, Math.max(1, parseInt(e.target.value) || 1)))}
              className="w-full px-3 py-1.5 rounded bg-slate-900 border border-teal-500/50 font-mono text-teal-300 font-bold"
            />
            <span className="text-[10px] text-slate-500 font-sans mt-0.5 block">
              {tNodes('chapters.ch7.monthNote', { val: cleanMonth })}
            </span>
          </div>

          <div>
            <label className="text-slate-400 block mb-1 font-sans">{t('chapters.ch7.dayLabel')}</label>
            <input
              dir="ltr"
              type="number"
              min="1"
              max="31"
              value={dosDay}
              onChange={(e) => setDosDay(Math.min(31, Math.max(1, parseInt(e.target.value) || 1)))}
              className="w-full px-3 py-1.5 rounded bg-slate-900 border border-sky-500/50 font-mono text-sky-300 font-bold"
            />
            <span className="text-[10px] text-slate-500 font-sans mt-0.5 block">
              {tNodes('chapters.ch7.dayNote', { val: cleanDay })}
            </span>
          </div>
        </div>

        {/* 16-Bit Packed Visual Strip */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
          <div className="flex items-center justify-between text-slate-400 font-sans">
            <span>{t('chapters.ch7.packedDxLabel')} <strong dir="ltr" className="text-amber-300 font-mono">{dxHex}</strong></span>
            <span>{t('chapters.ch7.binary16Label')}</span>
          </div>

          {/* Color-coded Bitfield (Strictly LTR: Bits 15..0 left to right) */}
          <div dir="ltr" className="overflow-x-auto pb-1 font-mono">
            <div className="flex items-center gap-1 justify-center min-w-[500px]">
              {/* Year: Bits 15-9 */}
              <div className="flex flex-col items-center">
                <span className="text-[10px] text-purple-400 font-bold mb-1 font-sans">{t('chapters.ch7.stripYear')}</span>
                <div className="flex gap-1 p-1 rounded bg-purple-950/40 border border-purple-500/40">
                  {yearBits.split('').map((b, i) => (
                    <span key={i} className="w-6 h-7 rounded bg-slate-900 flex items-center justify-center font-bold text-purple-300 text-xs">
                      {b}
                    </span>
                  ))}
                </div>
              </div>

              {/* Month: Bits 8-5 */}
              <div className="flex flex-col items-center">
                <span className="text-[10px] text-teal-400 font-bold mb-1 font-sans">{t('chapters.ch7.stripMonth')}</span>
                <div className="flex gap-1 p-1 rounded bg-teal-950/40 border border-teal-500/40">
                  {monthBits.split('').map((b, i) => (
                    <span key={i} className="w-6 h-7 rounded bg-slate-900 flex items-center justify-center font-bold text-teal-300 text-xs">
                      {b}
                    </span>
                  ))}
                </div>
              </div>

              {/* Day: Bits 4-0 */}
              <div className="flex flex-col items-center">
                <span className="text-[10px] text-sky-400 font-bold mb-1 font-sans">{t('chapters.ch7.stripDay')}</span>
                <div className="flex gap-1 p-1 rounded bg-sky-950/40 border border-sky-500/40">
                  {dayBits.split('').map((b, i) => (
                    <span key={i} className="w-6 h-7 rounded bg-slate-900 flex items-center justify-center font-bold text-sky-300 text-xs">
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Extraction Assembly Instructions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
            <div className="p-3 rounded-lg bg-slate-900 border border-sky-500/30 space-y-1">
              <span className="text-sky-400 font-bold block">{t('chapters.ch7.extDayTitle')}</span>
              <pre dir="ltr" className="font-mono text-slate-300 text-[11px] leading-relaxed text-left">
{`mov ax, dx
and al, 00011111b
; AL = ${cleanDay}`}
              </pre>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-teal-500/30 space-y-1">
              <span className="text-teal-400 font-bold block">{t('chapters.ch7.extMonthTitle')}</span>
              <pre dir="ltr" className="font-mono text-slate-300 text-[11px] leading-relaxed text-left">
{`mov ax, dx
shr ax, 5
and al, 00001111b
; AL = ${cleanMonth}`}
              </pre>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-purple-500/30 space-y-1">
              <span className="text-purple-400 font-bold block">{t('chapters.ch7.extYearTitle')}</span>
              <pre dir="ltr" className="font-mono text-slate-300 text-[11px] leading-relaxed text-left">
{`mov ax, dx
shr ax, 9
add ax, 1980
; AX = ${dosYear}`}
              </pre>
            </div>
          </div>
        </div>
      </div>

      {/* Widget 4: 64-Bit Extended Arithmetic (ADC/SBB, SHLD/SHRD) & ASCII/BCD Reference (Ch 7.1.9, 7.4–7.6) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-amber-400 font-bold text-sm">{t('chapters.ch7.w4ExtTitle')}</span>
            <button
              onClick={() => setAdcStep((s) => (s < 2 ? s + 1 : 0))}
              className="px-3 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
            >
              {adcStep < 2 ? t('chapters.ch7.w4StepBtn') : t('chapters.ch7.w4ResetBtn')}
            </button>
          </div>

          <div dir="ltr" className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs space-y-2">
            <div className="text-slate-400">Operand A = 00000001 : FFFFFFFFh &nbsp;|&nbsp; Operand B = 00000002 : 00000005h</div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className={`p-2 rounded border ${adcStep >= 2 ? 'bg-emerald-950/30 border-emerald-500/40' : 'bg-slate-900 border-slate-800'}`}>
                <span className="text-[10px] text-slate-400 block">EDX (High 32)</span>
                <span className="font-bold text-emerald-300">{adcStep >= 2 ? '00000004h' : '00000001h'}</span>
              </div>
              <div className={`p-2 rounded border ${adcStep >= 1 ? 'bg-sky-950/30 border-sky-500/40' : 'bg-slate-900 border-slate-800'}`}>
                <span className="text-[10px] text-slate-400 block">EAX (Low 32)</span>
                <span className="font-bold text-sky-300">{adcStep >= 1 ? '00000004h' : 'FFFFFFFFh'}</span>
              </div>
              <div className={`p-2 rounded border ${adcStep >= 1 ? 'bg-amber-950/30 border-amber-500/40' : 'bg-slate-900 border-slate-800'}`}>
                <span className="text-[10px] text-slate-400 block">Carry (CF)</span>
                <span className="font-bold text-amber-300">{adcStep === 1 ? '1 (into ADC)' : '0'}</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            {tNodes(`chapters.ch7.w4Step${adcStep}Desc` as 'chapters.ch7.w4Step0Desc')}
          </p>
        </div>

        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-3">
          <div className="text-purple-400 font-bold text-sm border-b border-slate-800 pb-2">
            {t('chapters.ch7.w4RefTitle')}
          </div>
          <div className="space-y-2 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <span dir="ltr" className="font-mono font-bold text-sky-300 block">SHLD / SHRD • CLC / STC / CMC</span>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{tNodes('chapters.ch7.w4DoubleNote')}</p>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <span dir="ltr" className="font-mono font-bold text-amber-300 block">AAA / AAS / AAM / AAD • DAA / DAS</span>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{tNodes('chapters.ch7.w4BcdNote')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Chapter 7 Quiz */}
      <ChapterQuiz chapter={7} questions={ch7Questions} />
    </div>
  );
};
