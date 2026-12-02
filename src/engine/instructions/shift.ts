// COE224: Assembly Language Studio - Shift Instructions (Ch 7)
// SHL, SHR, SAL, SAR

import { CPU } from '../cpu';
import { MemoryManager } from '../memory';
import { Operand, FlagDiagnostic } from '../types';
import { FlagEngine } from '../flags';
import { DataTransferInstructions } from './dataTransfer';

export class ShiftInstructions {
  static shl(dest: Operand, countOp: Operand, cpu: CPU, memory: MemoryManager): FlagDiagnostic[] {
    return this.executeShift(dest, countOp, 'SHL', cpu, memory);
  }

  static sal(dest: Operand, countOp: Operand, cpu: CPU, memory: MemoryManager): FlagDiagnostic[] {
    return this.executeShift(dest, countOp, 'SHL', cpu, memory);
  }

  static shr(dest: Operand, countOp: Operand, cpu: CPU, memory: MemoryManager): FlagDiagnostic[] {
    return this.executeShift(dest, countOp, 'SHR', cpu, memory);
  }

  static sar(dest: Operand, countOp: Operand, cpu: CPU, memory: MemoryManager): FlagDiagnostic[] {
    return this.executeShift(dest, countOp, 'SAR', cpu, memory);
  }

  static shld(
    dest: Operand,
    src: Operand,
    countOp: Operand,
    cpu: CPU,
    memory: MemoryManager
  ): FlagDiagnostic[] {
    return this.executeDoubleShift('SHLD', dest, src, countOp, cpu, memory);
  }

  static shrd(
    dest: Operand,
    src: Operand,
    countOp: Operand,
    cpu: CPU,
    memory: MemoryManager
  ): FlagDiagnostic[] {
    return this.executeDoubleShift('SHRD', dest, src, countOp, cpu, memory);
  }

  private static executeDoubleShift(
    type: 'SHLD' | 'SHRD',
    dest: Operand,
    src: Operand,
    countOp: Operand,
    cpu: CPU,
    memory: MemoryManager
  ): FlagDiagnostic[] {
    const destVal = DataTransferInstructions.getOperandValue(dest, cpu, memory);
    const srcVal = DataTransferInstructions.getOperandValue(src, cpu, memory);
    const count = (DataTransferInstructions.getOperandValue(countOp, cpu, memory) & 0x1f) >>> 0;
    if (count === 0) return [];

    const size = dest.size === 2 ? 2 : 4;
    const bits = size * 8;
    const mask = size === 2 ? 0xffff : 0xffffffff;
    const signBit = size === 2 ? 0x8000 : 0x80000000;
    const bigMask = BigInt(mask);
    const d = BigInt(destVal & mask);
    const s = BigInt(srcVal & mask);
    const effCount = count > bits ? bits : count;

    let result = destVal & mask;
    let cf: 0 | 1 = 0;

    if (type === 'SHLD') {
      cf = Number((d >> BigInt(bits - effCount)) & 1n) as 0 | 1;
      const highPart = d << BigInt(effCount);
      const fillPart = effCount === bits ? s : s >> BigInt(bits - effCount);
      result = Number((highPart | fillPart) & bigMask) >>> 0;
    } else {
      cf = Number((d >> BigInt(effCount - 1)) & 1n) as 0 | 1;
      const lowPart = d >> BigInt(effCount);
      const fillPart = effCount === bits ? s : s << BigInt(bits - effCount);
      result = Number((lowPart | fillPart) & bigMask) >>> 0;
    }

    const oldFlags = cpu.getFlags();
    const zf: 0 | 1 = result === 0 ? 1 : 0;
    const sf: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
    const pf = FlagEngine.computePF(result);
    const of: 0 | 1 =
      count === 1 ? ((destVal & signBit) !== (result & signBit) ? 1 : 0) : oldFlags.OF;

    cpu.setState({
      ...cpu.getState(),
      flags: { ...oldFlags, CF: cf, OF: of, ZF: zf, SF: sf, PF: pf },
    });
    DataTransferInstructions.setOperandValue(dest, result, cpu, memory);

    const diagnostics: FlagDiagnostic[] = [
      {
        flag: 'CF',
        oldValue: oldFlags.CF,
        newValue: cf,
        reason: `CF=${cf}: Last bit shifted out of operand was ${cf}.`,
        reasonKey: 'engine.flags.shiftCf',
        reasonParams: { val: cf },
      },
    ];
    if (count === 1 && of !== oldFlags.OF) {
      diagnostics.push({
        flag: 'OF',
        oldValue: oldFlags.OF,
        newValue: of,
        reason: `OF=${of}: Overflow flag for single-bit ${type}.`,
        reasonKey: 'engine.flags.shiftOf',
        reasonParams: { val: of, op: type },
      });
    }
    if (zf !== oldFlags.ZF) {
      diagnostics.push({
        flag: 'ZF',
        oldValue: oldFlags.ZF,
        newValue: zf,
        reason: `ZF=${zf}: Shift result is ${zf === 1 ? 'zero' : 'non-zero'}.`,
        reasonKey: zf === 1 ? 'engine.flags.shiftZfSet' : 'engine.flags.shiftZfCleared',
      });
    }
    if (sf !== oldFlags.SF) {
      diagnostics.push({
        flag: 'SF',
        oldValue: oldFlags.SF,
        newValue: sf,
        reason: `SF=${sf}: Most significant bit of shift result is ${sf}.`,
        reasonKey: 'engine.flags.shiftSf',
        reasonParams: { val: sf },
      });
    }

    return diagnostics;
  }

  private static executeShift(
    dest: Operand,
    countOp: Operand,
    type: 'SHL' | 'SHR' | 'SAR',
    cpu: CPU,
    memory: MemoryManager
  ): FlagDiagnostic[] {
    const destVal = DataTransferInstructions.getOperandValue(dest, cpu, memory);
    const count = (DataTransferInstructions.getOperandValue(countOp, cpu, memory) & 0x1f) >>> 0;
    if (count === 0) return []; // 0 count does not alter flags

    const size = dest.size ?? 4;
    const mask = size === 1 ? 0xff : size === 2 ? 0xffff : 0xffffffff;
    const signBit = size === 1 ? 0x80 : size === 2 ? 0x8000 : 0x80000000;
    const bits = size * 8;

    let result = destVal & mask;
    let cf: 0 | 1 = 0;
    let of: 0 | 1 = 0;

    if (type === 'SHL') {
      // Last bit shifted out
      if (count <= bits) {
        cf = ((result >> (bits - count)) & 1) as (0 | 1);
      }
      result = (result << count) & mask;
      if (count === 1) {
        // OF is set if MSB changed
        const msb = (result & signBit) !== 0;
        of = (msb !== (cf === 1)) ? 1 : 0;
      }
    } else if (type === 'SHR') {
      if (count <= bits) {
        cf = ((result >> (count - 1)) & 1) as (0 | 1);
      }
      result = (result >>> count) & mask;
      if (count === 1) {
        // OF is MSB of original operand
        of = ((destVal & signBit) !== 0) ? 1 : 0;
      }
    } else if (type === 'SAR') {
      // Arithmetic shift right preserves sign bit
      const isNegative = (destVal & signBit) !== 0;
      if (count <= bits) {
        cf = ((result >> (count - 1)) & 1) as (0 | 1);
      }
      if (isNegative) {
        // Sign extend
        result = (result >>> count) | (~0 << (bits - count)) & mask;
      } else {
        result = (result >>> count) & mask;
      }
      if (count === 1) {
        of = 0; // OF is always 0 for 1-bit SAR
      }
    }

    result = result >>> 0;
    const zf: 0 | 1 = result === 0 ? 1 : 0;
    const sf: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
    const pf = FlagEngine.computePF(result);

    const oldFlags = cpu.getFlags();
    const newFlags = {
      ...oldFlags,
      CF: cf,
      OF: of,
      ZF: zf,
      SF: sf,
      PF: pf,
    };
    cpu.setState({ ...cpu.getState(), flags: newFlags });
    DataTransferInstructions.setOperandValue(dest, result, cpu, memory);

    const diagnostics: FlagDiagnostic[] = [
      {
        flag: 'CF',
        oldValue: oldFlags.CF,
        newValue: cf,
        reason: `CF=${cf}: Last bit shifted out of operand was ${cf}.`,
        reasonKey: 'engine.flags.shiftCf',
        reasonParams: { val: cf },
      },
    ];

    if (count === 1) {
      diagnostics.push({
        flag: 'OF',
        oldValue: oldFlags.OF,
        newValue: of,
        reason: `OF=${of}: Overflow flag for single-bit ${type}.`,
        reasonKey: 'engine.flags.shiftOf',
        reasonParams: { val: of, op: type },
      });
    }

    if (zf !== oldFlags.ZF) {
      diagnostics.push({
        flag: 'ZF',
        oldValue: oldFlags.ZF,
        newValue: zf,
        reason: `ZF=${zf}: Shift result is ${zf === 1 ? 'zero' : 'non-zero'}.`,
        reasonKey: zf === 1 ? 'engine.flags.shiftZfSet' : 'engine.flags.shiftZfCleared',
      });
    }

    if (sf !== oldFlags.SF) {
      diagnostics.push({
        flag: 'SF',
        oldValue: oldFlags.SF,
        newValue: sf,
        reason: `SF=${sf}: Most significant bit of shift result is ${sf}.`,
        reasonKey: 'engine.flags.shiftSf',
        reasonParams: { val: sf },
      });
    }

    return diagnostics;
  }
}
