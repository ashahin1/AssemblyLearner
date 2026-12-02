// COE224: Assembly Language Studio - Basic Arithmetic Instructions (Ch 4)
// ADD, SUB, CMP, INC, DEC, NEG

import { CPU } from '../cpu';
import { MemoryManager } from '../memory';
import { Operand, FlagDiagnostic } from '../types';
import { FlagEngine } from '../flags';
import { DataTransferInstructions } from './dataTransfer';

export class ArithmeticInstructions {
  static add(dest: Operand, src: Operand, cpu: CPU, memory: MemoryManager): FlagDiagnostic[] {
    const destVal = DataTransferInstructions.getOperandValue(dest, cpu, memory);
    const srcVal = DataTransferInstructions.getOperandValue(src, cpu, memory);
    const size = dest.size ?? 4;

    const { flags, diagnostics } = FlagEngine.computeAddFlags(destVal, srcVal, size, cpu.getFlags());
    cpu.setState({ ...cpu.getState(), flags });

    const mask = size === 1 ? 0xff : size === 2 ? 0xffff : 0xffffffff;
    const result = ((destVal + srcVal) & mask) >>> 0;
    DataTransferInstructions.setOperandValue(dest, result, cpu, memory);

    return diagnostics;
  }

  static sub(dest: Operand, src: Operand, cpu: CPU, memory: MemoryManager): FlagDiagnostic[] {
    const destVal = DataTransferInstructions.getOperandValue(dest, cpu, memory);
    const srcVal = DataTransferInstructions.getOperandValue(src, cpu, memory);
    const size = dest.size ?? 4;

    const { flags, diagnostics } = FlagEngine.computeSubFlags(destVal, srcVal, size, cpu.getFlags(), false);
    cpu.setState({ ...cpu.getState(), flags });

    const mask = size === 1 ? 0xff : size === 2 ? 0xffff : 0xffffffff;
    const result = ((destVal - srcVal) & mask) >>> 0;
    DataTransferInstructions.setOperandValue(dest, result, cpu, memory);

    return diagnostics;
  }

  static cmp(dest: Operand, src: Operand, cpu: CPU, memory: MemoryManager): FlagDiagnostic[] {
    const destVal = DataTransferInstructions.getOperandValue(dest, cpu, memory);
    const srcVal = DataTransferInstructions.getOperandValue(src, cpu, memory);
    const size = dest.size ?? 4;

    // CMP performs subtraction, updates flags, but does NOT write result to destination!
    const { flags, diagnostics } = FlagEngine.computeSubFlags(destVal, srcVal, size, cpu.getFlags(), true);
    cpu.setState({ ...cpu.getState(), flags });

    return diagnostics;
  }

  static inc(dest: Operand, cpu: CPU, memory: MemoryManager): FlagDiagnostic[] {
    const destVal = DataTransferInstructions.getOperandValue(dest, cpu, memory);
    const size = dest.size ?? 4;

    const { flags, diagnostics } = FlagEngine.computeIncDecFlags(destVal, true, size, cpu.getFlags());
    cpu.setState({ ...cpu.getState(), flags });

    const mask = size === 1 ? 0xff : size === 2 ? 0xffff : 0xffffffff;
    const result = ((destVal + 1) & mask) >>> 0;
    DataTransferInstructions.setOperandValue(dest, result, cpu, memory);

    return diagnostics;
  }

  static dec(dest: Operand, cpu: CPU, memory: MemoryManager): FlagDiagnostic[] {
    const destVal = DataTransferInstructions.getOperandValue(dest, cpu, memory);
    const size = dest.size ?? 4;

    const { flags, diagnostics } = FlagEngine.computeIncDecFlags(destVal, false, size, cpu.getFlags());
    cpu.setState({ ...cpu.getState(), flags });

    const mask = size === 1 ? 0xff : size === 2 ? 0xffff : 0xffffffff;
    const result = ((destVal - 1) & mask) >>> 0;
    DataTransferInstructions.setOperandValue(dest, result, cpu, memory);

    return diagnostics;
  }

  static neg(dest: Operand, cpu: CPU, memory: MemoryManager): FlagDiagnostic[] {
    const destVal = DataTransferInstructions.getOperandValue(dest, cpu, memory);
    const size = dest.size ?? 4;

    // NEG is 0 - dest
    const { flags, diagnostics } = FlagEngine.computeSubFlags(0, destVal, size, cpu.getFlags(), false);
    // NEG sets CF=1 for any non-zero value, and CF=0 if dest was 0
    flags.CF = destVal === 0 ? 0 : 1;
    cpu.setState({ ...cpu.getState(), flags });

    const mask = size === 1 ? 0xff : size === 2 ? 0xffff : 0xffffffff;
    const result = ((-destVal) & mask) >>> 0;
    DataTransferInstructions.setOperandValue(dest, result, cpu, memory);

    return diagnostics;
  }

  static adc(dest: Operand, src: Operand, cpu: CPU, memory: MemoryManager): FlagDiagnostic[] {
    const destVal = DataTransferInstructions.getOperandValue(dest, cpu, memory);
    const srcVal = DataTransferInstructions.getOperandValue(src, cpu, memory);
    const size = dest.size ?? 4;

    const { flags, diagnostics, result } = FlagEngine.computeAdcFlags(destVal, srcVal, size, cpu.getFlags());
    cpu.setState({ ...cpu.getState(), flags });
    DataTransferInstructions.setOperandValue(dest, result, cpu, memory);

    return diagnostics;
  }

  static sbb(dest: Operand, src: Operand, cpu: CPU, memory: MemoryManager): FlagDiagnostic[] {
    const destVal = DataTransferInstructions.getOperandValue(dest, cpu, memory);
    const srcVal = DataTransferInstructions.getOperandValue(src, cpu, memory);
    const size = dest.size ?? 4;

    const { flags, diagnostics, result } = FlagEngine.computeSbbFlags(destVal, srcVal, size, cpu.getFlags());
    cpu.setState({ ...cpu.getState(), flags });
    DataTransferInstructions.setOperandValue(dest, result, cpu, memory);

    return diagnostics;
  }

  static clc(cpu: CPU): FlagDiagnostic[] {
    const oldFlags = cpu.getFlags();
    cpu.setState({ ...cpu.getState(), flags: { ...oldFlags, CF: 0 } });
    if (oldFlags.CF === 0) return [];
    return [
      {
        flag: 'CF',
        oldValue: oldFlags.CF,
        newValue: 0,
        reason: 'CF=0: Carry Flag explicitly cleared by CLC.',
        reasonKey: 'engine.flags.cfClearedExplicit',
      },
    ];
  }

  static stc(cpu: CPU): FlagDiagnostic[] {
    const oldFlags = cpu.getFlags();
    cpu.setState({ ...cpu.getState(), flags: { ...oldFlags, CF: 1 } });
    if (oldFlags.CF === 1) return [];
    return [
      {
        flag: 'CF',
        oldValue: oldFlags.CF,
        newValue: 1,
        reason: 'CF=1: Carry Flag explicitly set by STC.',
        reasonKey: 'engine.flags.cfSetExplicit',
      },
    ];
  }

  static cmc(cpu: CPU): FlagDiagnostic[] {
    const oldFlags = cpu.getFlags();
    const newCf: 0 | 1 = oldFlags.CF === 1 ? 0 : 1;
    cpu.setState({ ...cpu.getState(), flags: { ...oldFlags, CF: newCf } });
    return [
      {
        flag: 'CF',
        oldValue: oldFlags.CF,
        newValue: newCf,
        reason: `CF=${newCf}: Carry Flag complemented (toggled) by CMC.`,
        reasonKey: 'engine.flags.cfToggled',
        reasonParams: { val: newCf },
      },
    ];
  }

  static lahf(cpu: CPU): FlagDiagnostic[] {
    const f = cpu.getFlags();
    // Low byte of EFLAGS: SF(7), ZF(6), 0(5), AF(4), 0(3), PF(2), 1(1), CF(0)
    const ahVal = (f.SF << 7) | (f.ZF << 6) | (f.AF << 4) | (f.PF << 2) | 0x02 | f.CF;
    cpu.setRegister('ah', ahVal);
    return [];
  }

  static sahf(cpu: CPU): FlagDiagnostic[] {
    const ahVal = cpu.getRegister('ah');
    const oldFlags = cpu.getFlags();
    const newFlags = {
      ...oldFlags,
      SF: ((ahVal >> 7) & 1) as 0 | 1,
      ZF: ((ahVal >> 6) & 1) as 0 | 1,
      AF: ((ahVal >> 4) & 1) as 0 | 1,
      PF: ((ahVal >> 2) & 1) as 0 | 1,
      CF: (ahVal & 1) as 0 | 1,
    };
    cpu.setState({ ...cpu.getState(), flags: newFlags });

    const diagnostics: FlagDiagnostic[] = [];
    for (const flagName of ['CF', 'PF', 'AF', 'ZF', 'SF'] as const) {
      if (newFlags[flagName] !== oldFlags[flagName]) {
        diagnostics.push({
          flag: flagName,
          oldValue: oldFlags[flagName],
          newValue: newFlags[flagName],
          reason: `${flagName}=${newFlags[flagName]}: Restored from AH register by SAHF.`,
          reasonKey: 'engine.flags.sahfRestored',
          reasonParams: { flag: flagName, val: newFlags[flagName] },
        });
      }
    }
    return diagnostics;
  }
}
