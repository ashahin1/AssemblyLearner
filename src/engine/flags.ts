// COE224: Assembly Language Studio - EFLAGS Computation & Diagnostic Engine

import { Flags, FlagDiagnostic } from './types';

const DEFAULT_FLAGS: Flags = { CF: 0, PF: 0, AF: 0, ZF: 0, SF: 0, OF: 0, DF: 0 };

export class FlagEngine {
  /**
   * Computes Parity Flag: 1 if lowest 8 bits of result contain even number of 1s, else 0.
   */
  static computePF(val: number): 0 | 1 {
    let byte = val & 0xff;
    let count = 0;
    while (byte > 0) {
      count += byte & 1;
      byte >>= 1;
    }
    return count % 2 === 0 ? 1 : 0;
  }

  /**
   * Computes flags for ADD operation: dest + src = result
   */
  static computeAddFlags(
    dest: number,
    src: number,
    size: 1 | 2 | 4,
    oldFlags: Flags = DEFAULT_FLAGS
  ): { flags: Flags; diagnostics: FlagDiagnostic[] } {
    const mask = size === 1 ? 0xff : size === 2 ? 0xffff : 0xffffffff;
    const signBit = size === 1 ? 0x80 : size === 2 ? 0x8000 : 0x80000000;
    const maxVal = mask;

    const uDest = (dest & mask) >>> 0;
    const uSrc = (src & mask) >>> 0;

    const rawResult = uDest + uSrc;
    const result = (rawResult & mask) >>> 0;

    const zf: 0 | 1 = result === 0 ? 1 : 0;
    const sf: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
    const cf: 0 | 1 = rawResult > maxVal ? 1 : 0;

    // OF = (dest sign == src sign) && (dest sign != result sign)
    const destSign = (uDest & signBit) !== 0;
    const srcSign = (uSrc & signBit) !== 0;
    const resSign = (result & signBit) !== 0;
    const of: 0 | 1 = destSign === srcSign && destSign !== resSign ? 1 : 0;

    const pf = this.computePF(result);
    const af: 0 | 1 = ((uDest & 0x0f) + (uSrc & 0x0f) > 0x0f) ? 1 : 0;

    const newFlags: Flags = {
      ...oldFlags,
      ZF: zf,
      SF: sf,
      CF: cf,
      OF: of,
      PF: pf,
      AF: af,
    };

    const diagnostics = this.generateDiagnostics('ADD', oldFlags, newFlags, {
      dest: uDest,
      src: uSrc,
      result,
      size,
    });

    return { flags: newFlags, diagnostics };
  }

  /**
   * Computes flags for ADC operation: dest + src + oldFlags.CF = result
   */
  static computeAdcFlags(
    dest: number,
    src: number,
    size: 1 | 2 | 4,
    oldFlags: Flags = DEFAULT_FLAGS
  ): { flags: Flags; diagnostics: FlagDiagnostic[]; result: number } {
    const mask = size === 1 ? 0xff : size === 2 ? 0xffff : 0xffffffff;
    const signBit = size === 1 ? 0x80 : size === 2 ? 0x8000 : 0x80000000;
    const maxVal = mask;
    const carryIn = oldFlags.CF;

    const uDest = (dest & mask) >>> 0;
    const uSrc = (src & mask) >>> 0;

    const rawResult = uDest + uSrc + carryIn;
    const result = (rawResult & mask) >>> 0;

    const zf: 0 | 1 = result === 0 ? 1 : 0;
    const sf: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
    const cf: 0 | 1 = rawResult > maxVal ? 1 : 0;

    const destSign = (uDest & signBit) !== 0;
    const srcSign = (uSrc & signBit) !== 0;
    const resSign = (result & signBit) !== 0;
    const of: 0 | 1 = destSign === srcSign && destSign !== resSign ? 1 : 0;

    const pf = this.computePF(result);
    const af: 0 | 1 = ((uDest & 0x0f) + (uSrc & 0x0f) + carryIn > 0x0f) ? 1 : 0;

    const newFlags: Flags = {
      ...oldFlags,
      ZF: zf,
      SF: sf,
      CF: cf,
      OF: of,
      PF: pf,
      AF: af,
    };

    const diagnostics = this.generateDiagnostics('ADC', oldFlags, newFlags, {
      dest: uDest,
      src: uSrc,
      result,
      size,
    });

    return { flags: newFlags, diagnostics, result };
  }

  /**
   * Computes flags for SBB operation: dest - src - oldFlags.CF = result
   */
  static computeSbbFlags(
    dest: number,
    src: number,
    size: 1 | 2 | 4,
    oldFlags: Flags = DEFAULT_FLAGS
  ): { flags: Flags; diagnostics: FlagDiagnostic[]; result: number } {
    const mask = size === 1 ? 0xff : size === 2 ? 0xffff : 0xffffffff;
    const signBit = size === 1 ? 0x80 : size === 2 ? 0x8000 : 0x80000000;
    const borrowIn = oldFlags.CF;

    const uDest = (dest & mask) >>> 0;
    const uSrc = (src & mask) >>> 0;

    const rawResult = uDest - uSrc - borrowIn;
    const result = (rawResult & mask) >>> 0;

    const zf: 0 | 1 = result === 0 ? 1 : 0;
    const sf: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
    const cf: 0 | 1 = uDest < uSrc + borrowIn ? 1 : 0;

    // Signed range check for two's complement overflow
    const toSigned = (v: number) => ((v & signBit) !== 0 ? v - (mask + 1) : v);
    const signedDiff = toSigned(uDest) - toSigned(uSrc) - borrowIn;
    const minSigned = -signBit;
    const maxSigned = signBit - 1;
    const of: 0 | 1 = signedDiff < minSigned || signedDiff > maxSigned ? 1 : 0;

    const pf = this.computePF(result);
    const af: 0 | 1 = ((uDest & 0x0f) < ((uSrc & 0x0f) + borrowIn)) ? 1 : 0;

    const newFlags: Flags = {
      ...oldFlags,
      ZF: zf,
      SF: sf,
      CF: cf,
      OF: of,
      PF: pf,
      AF: af,
    };

    const diagnostics = this.generateDiagnostics('SBB', oldFlags, newFlags, {
      dest: uDest,
      src: uSrc,
      result,
      size,
    });

    return { flags: newFlags, diagnostics, result };
  }

  /**
   * Computes flags for SUB or CMP operation: dest - src = result
   */
  static computeSubFlags(
    dest: number,
    src: number,
    size: 1 | 2 | 4,
    oldFlags: Flags = DEFAULT_FLAGS,
    isCmp: boolean = false,
    opNameOverride?: string
  ): { flags: Flags; diagnostics: FlagDiagnostic[] } {
    const mask = size === 1 ? 0xff : size === 2 ? 0xffff : 0xffffffff;
    const signBit = size === 1 ? 0x80 : size === 2 ? 0x8000 : 0x80000000;

    const uDest = (dest & mask) >>> 0;
    const uSrc = (src & mask) >>> 0;

    const rawResult = uDest - uSrc;
    const result = (rawResult & mask) >>> 0;

    const zf: 0 | 1 = result === 0 ? 1 : 0;
    const sf: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
    const cf: 0 | 1 = uDest < uSrc ? 1 : 0; // unsigned borrow

    // OF = (dest sign != src sign) && (dest sign != result sign)
    const destSign = (uDest & signBit) !== 0;
    const srcSign = (uSrc & signBit) !== 0;
    const resSign = (result & signBit) !== 0;
    const of: 0 | 1 = destSign !== srcSign && destSign !== resSign ? 1 : 0;

    const pf = this.computePF(result);
    const af: 0 | 1 = ((uDest & 0x0f) < (uSrc & 0x0f)) ? 1 : 0;

    const newFlags: Flags = {
      ...oldFlags,
      ZF: zf,
      SF: sf,
      CF: cf,
      OF: of,
      PF: pf,
      AF: af,
    };

    const opName = opNameOverride ?? (isCmp ? 'CMP' : 'SUB');
    const diagnostics = this.generateDiagnostics(opName, oldFlags, newFlags, {
      dest: uDest,
      src: uSrc,
      result,
      size,
    });

    return { flags: newFlags, diagnostics };
  }

  /**
   * Computes flags for INC or DEC operation (Note: INC/DEC do NOT alter CF!)
   */
  static computeIncDecFlags(
    dest: number,
    isInc: boolean,
    size: 1 | 2 | 4,
    oldFlags: Flags = DEFAULT_FLAGS
  ): { flags: Flags; diagnostics: FlagDiagnostic[] } {
    const mask = size === 1 ? 0xff : size === 2 ? 0xffff : 0xffffffff;
    const signBit = size === 1 ? 0x80 : size === 2 ? 0x8000 : 0x80000000;

    const uDest = (dest & mask) >>> 0;
    const rawResult = isInc ? uDest + 1 : uDest - 1;
    const result = (rawResult & mask) >>> 0;

    const zf: 0 | 1 = result === 0 ? 1 : 0;
    const sf: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;

    // OF on INC: was 0x7F... and became 0x80...
    // OF on DEC: was 0x80... and became 0x7F...
    let of: 0 | 1 = 0;
    if (isInc) {
      const maxSigned = signBit - 1;
      of = uDest === maxSigned ? 1 : 0;
    } else {
      of = uDest === signBit ? 1 : 0;
    }

    const pf = this.computePF(result);

    const newFlags: Flags = {
      ...oldFlags,
      ZF: zf,
      SF: sf,
      OF: of,
      PF: pf,
      // CF remains unchanged in INC / DEC!
    };

    const diagnostics = this.generateDiagnostics(isInc ? 'INC' : 'DEC', oldFlags, newFlags, {
      dest: uDest,
      src: 1,
      result,
      size,
    });

    return { flags: newFlags, diagnostics };
  }

  /**
   * Computes flags for bitwise logic operations (AND, OR, XOR, TEST): clears CF and OF!
   */
  static computeLogicFlags(
    result: number,
    size: 1 | 2 | 4,
    oldFlags: Flags = DEFAULT_FLAGS,
    opName: string = 'LOGIC'
  ): { flags: Flags; diagnostics: FlagDiagnostic[] } {
    const mask = size === 1 ? 0xff : size === 2 ? 0xffff : 0xffffffff;
    const signBit = size === 1 ? 0x80 : size === 2 ? 0x8000 : 0x80000000;
    const res = (result & mask) >>> 0;

    const newFlags: Flags = {
      ...oldFlags,
      CF: 0,
      OF: 0,
      ZF: res === 0 ? 1 : 0,
      SF: (res & signBit) !== 0 ? 1 : 0,
      PF: this.computePF(res),
    };

    const diagnostics = this.generateDiagnostics(opName, oldFlags, newFlags, {
      dest: result,
      src: 0,
      result: res,
      size,
    });

    return { flags: newFlags, diagnostics };
  }

  private static generateDiagnostics(
    op: string,
    oldF: Flags,
    newF: Flags,
    ctx: { dest: number; src: number; result: number; size: 1 | 2 | 4 }
  ): FlagDiagnostic[] {
    const list: FlagDiagnostic[] = [];

    // ZF explanation
    if (newF.ZF !== oldF.ZF) {
      const hexRes = `${ctx.result.toString(16).toUpperCase()}h`;
      list.push({
        flag: 'ZF',
        oldValue: oldF.ZF,
        newValue: newF.ZF,
        reason:
          newF.ZF === 1
            ? `ZF=1: The result of ${op} was zero (0).`
            : `ZF=0: The result of ${op} was non-zero (${hexRes}).`,
        reasonKey: newF.ZF === 1 ? 'engine.flags.zfSet' : 'engine.flags.zfCleared',
        reasonParams: newF.ZF === 1 ? { op } : { op, result: hexRes },
      });
    }

    // CF explanation
    if (newF.CF !== oldF.CF) {
      if (op === 'ADD' || op === 'ADC') {
        list.push({
          flag: 'CF',
          oldValue: oldF.CF,
          newValue: newF.CF,
          reason:
            newF.CF === 1
              ? `CF=1: Unsigned carry occurred — the sum exceeded the maximum ${ctx.size * 8}-bit range.`
              : `CF=0: No unsigned carry occurred.`,
          reasonKey: newF.CF === 1 ? 'engine.flags.cfAddSet' : 'engine.flags.cfAddCleared',
          reasonParams: newF.CF === 1 ? { bits: ctx.size * 8 } : undefined,
        });
      } else if (op === 'SUB' || op === 'SBB' || op === 'CMP') {
        const destHex = `${ctx.dest.toString(16).toUpperCase()}h`;
        const srcHex = `${ctx.src.toString(16).toUpperCase()}h`;
        list.push({
          flag: 'CF',
          oldValue: oldF.CF,
          newValue: newF.CF,
          reason:
            newF.CF === 1
              ? `CF=1: Unsigned borrow occurred — destination (${destHex}) was smaller than source (${srcHex}).`
              : `CF=0: No unsigned borrow occurred (destination ≥ source).`,
          reasonKey: newF.CF === 1 ? 'engine.flags.cfSubSet' : 'engine.flags.cfSubCleared',
          reasonParams: newF.CF === 1 ? { dest: destHex, src: srcHex } : undefined,
        });
      } else {
        list.push({
          flag: 'CF',
          oldValue: oldF.CF,
          newValue: newF.CF,
          reason: `CF set to ${newF.CF} by ${op}.`,
          reasonKey: 'engine.flags.cfGeneric',
          reasonParams: { val: newF.CF, op },
        });
      }
    }

    // OF explanation
    if (newF.OF !== oldF.OF) {
      list.push({
        flag: 'OF',
        oldValue: oldF.OF,
        newValue: newF.OF,
        reason:
          newF.OF === 1
            ? `OF=1: Signed 2's complement overflow occurred — the operation generated an invalid signed result.`
            : `OF=0: No signed overflow occurred.`,
        reasonKey: newF.OF === 1 ? 'engine.flags.ofSet' : 'engine.flags.ofCleared',
      });
    }

    // SF explanation
    if (newF.SF !== oldF.SF) {
      list.push({
        flag: 'SF',
        oldValue: oldF.SF,
        newValue: newF.SF,
        reason:
          newF.SF === 1
            ? `SF=1: Most Significant Bit is 1 (negative in signed 2's complement).`
            : `SF=0: Most Significant Bit is 0 (positive or zero).`,
        reasonKey: newF.SF === 1 ? 'engine.flags.sfSet' : 'engine.flags.sfCleared',
      });
    }

    return list;
  }
}
