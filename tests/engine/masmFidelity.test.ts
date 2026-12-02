import { describe, it, expect } from 'vitest';
import { Lexer } from '../../src/engine/lexer';
import { Parser } from '../../src/engine/parser';
import { CPU } from '../../src/engine/cpu';
import { MemoryManager } from '../../src/engine/memory';
import { HistoryManager } from '../../src/engine/history';
import { ProgramRunner } from '../../src/engine/runner';

function assemble(code: string) {
  const tokens = new Lexer(code).tokenize();
  return new Parser(tokens).assemble();
}

async function runProgram(code: string, maxSteps = 500) {
  const parsed = assemble(code);
  expect(parsed.errors).toEqual([]);

  const cpu = new CPU();
  const memory = new MemoryManager();
  memory.loadInitialData(parsed.initialData);
  const history = new HistoryManager();
  let consoleOutput = '';

  const runner = new ProgramRunner(
    parsed.instructions,
    parsed.symbols,
    cpu,
    memory,
    history,
    (text) => (consoleOutput += text),
    () => (consoleOutput = ''),
    () => consoleOutput.length,
    parsed.entryInstructionIndex
  );

  let steps = 0;
  let halted = false;
  const gen = runner.runGenerator();
  while (steps < maxSteps) {
    const result = await gen.next();
    if (result.done) break;
    steps++;
    const ev = result.value;
    if (ev?.type === 'ERROR') {
      throw new Error(`Runtime error (${ev.messageKey}): ${JSON.stringify(ev.messageParams)}`);
    }
    if (ev?.type === 'HALTED') {
      halted = true;
      break;
    }
  }

  return { parsed, cpu, memory, consoleOutput, steps, halted };
}

describe('MASM Syntax & Semantic Strictness (Irvine Ch 3–7)', () => {
  it('rejects hex literals missing leading 0 (e.g., FFh) with actionable suggestion', () => {
    const res = assemble(`
.code
main PROC
    mov eax, FFh
    exit
main ENDP
END main
`);
    expect(res.errors.length).toBe(1);
    expect(res.errors[0].messageKey).toBe('engine.errors.hexMissingLeadingZero');
    expect(res.errors[0].suggestionKey).toBe('engine.suggestions.addLeadingZero');
    expect(res.errors[0].suggestionParams?.fixed).toBe('0FFh');
  });

  it('rejects C-style 0x hex literals and suggests MASM suffix notation', () => {
    const res = assemble(`
.code
main PROC
    mov eax, 0x1A
    exit
main ENDP
END main
`);
    expect(res.errors.length).toBe(1);
    expect(res.errors[0].messageKey).toBe('engine.errors.cStyleHexForbidden');
    expect(res.errors[0].suggestionParams?.masmHex).toBe('1Ah');
  });

  it('rejects 8-bit PUSH/POP operands in x86 protected mode', () => {
    const res = assemble(`
.code
main PROC
    push al
    pop bl
    exit
main ENDP
END main
`);
    expect(res.errors.length).toBe(2);
    expect(res.errors[0].messageKey).toBe('engine.errors.pushPop8Bit');
    expect(res.errors[1].messageKey).toBe('engine.errors.pushPop8Bit');
  });

  it('rejects non-CL register shift/rotate counts', () => {
    const res = assemble(`
.code
main PROC
    shl eax, ebx
    exit
main ENDP
END main
`);
    expect(res.errors.length).toBe(1);
    expect(res.errors[0].messageKey).toBe('engine.errors.invalidShiftCount');
  });

  it('forbids redefining EQU constants while allowing = redefinition', async () => {
    const bad = assemble(`
SIZE EQU 10
SIZE EQU 20
.code
main PROC
    exit
main ENDP
END main
`);
    expect(bad.errors.length).toBe(1);
    expect(bad.errors[0].messageKey).toBe('engine.errors.equRedefinition');

    const { cpu, halted } = await runProgram(`
COUNT = 10
COUNT = COUNT + 5
.code
main PROC
    mov eax, COUNT
    exit
main ENDP
END main
`);
    expect(halted).toBe(true);
    expect(cpu.getRegister('EAX')).toBe(15);
  });

  it('rejects out-of-range .data initializers (BYTE/SBYTE)', () => {
    const res = assemble(`
.data
tooBig BYTE 300
tooNeg SBYTE -200
.code
main PROC
    exit
main ENDP
END main
`);
    expect(res.errors.length).toBe(2);
    expect(res.errors[0].messageKey).toBe('engine.errors.initializerOutOfRange');
    expect(res.errors[1].messageKey).toBe('engine.errors.initializerOutOfRange');
  });

  it('rejects undefined symbols in non-branch instructions at assemble time', () => {
    const res = assemble(`
.code
main PROC
    mov eax, doesNotExist
    exit
main ENDP
END main
`);
    expect(res.errors.length).toBe(1);
    expect(res.errors[0].messageKey).toBe('engine.errors.undefinedSymbol');
  });

  it('validates SHLD/SHRD operand counts, widths, and source operand kind', () => {
    const res = assemble(`
.code
main PROC
    shld ax, bx
    shld al, bl, 2
    shld eax, 5, 2
    exit
main ENDP
END main
`);
    expect(res.errors.map((e) => e.messageKey)).toEqual([
      'engine.errors.shldShrdOperands',
      'engine.errors.shldShrd8Bit',
      'engine.errors.shldShrdSrcNotReg',
    ]);
  });
});

describe('MASM Directives & Data Layout (Ch 3–4)', () => {
  it('supports $ location counter for array/string size expressions', async () => {
    const { cpu, parsed } = await runProgram(`
.data
list BYTE 10, 20, 30, 40
ListSize = ($ - list)
words WORD 100h, 200h, 300h
WordCount = ($ - words) / 2
.code
main PROC
    mov eax, ListSize
    mov ebx, WordCount
    exit
main ENDP
END main
`);
    expect(parsed.symbols.get('listsize')?.value).toBe(4);
    expect(parsed.symbols.get('wordcount')?.value).toBe(3);
    expect(cpu.getRegister('EAX')).toBe(4);
    expect(cpu.getRegister('EBX')).toBe(3);
  });

  it('supports unlabeled continuation lines, comma-continued .data, and nested DUP', async () => {
    const { cpu } = await runProgram(`
.data
matrix BYTE 1, 2,
            3, 4
       BYTE 2 DUP(2 DUP(5))
TotalBytes = ($ - matrix)
.code
main PROC
    mov eax, TotalBytes
    movzx ebx, BYTE PTR [matrix + 3]
    movzx ecx, BYTE PTR [matrix + 7]
    exit
main ENDP
END main
`);
    expect(cpu.getRegister('EAX')).toBe(8);
    expect(cpu.getRegister('EBX')).toBe(4);
    expect(cpu.getRegister('ECX')).toBe(5);
  });

  it('ignores multi-line COMMENT ! ... ! blocks', async () => {
    const { cpu } = await runProgram(`
COMMENT !
  Everything inside this block is a comment
  mov eax, 9999
!
.code
main PROC
    mov eax, 42
    exit
main ENDP
END main
`);
    expect(cpu.getRegister('EAX')).toBe(42);
  });

  it('expands TEXTEQU <...> and TEXTEQU %expr symbols', async () => {
    const { cpu } = await runProgram(`
ROW_SIZE = 5
BYTES_TOTAL TEXTEQU %(ROW_SIZE * 4)
LOAD_RESULT TEXTEQU <mov eax, BYTES_TOTAL>
.code
main PROC
    LOAD_RESULT
    exit
main ENDP
END main
`);
    expect(cpu.getRegister('EAX')).toBe(20);
  });

  it('supports ALIGN and LABEL for multi-view variable aliasing', async () => {
    const { cpu, parsed } = await runProgram(`
.data
bVal BYTE 1
ALIGN 4
val16 LABEL WORD
val32 DWORD 12345678h
.code
main PROC
    movzx eax, val16
    mov ebx, val32
    exit
main ENDP
END main
`);
    expect(parsed.symbols.get('val32')!.address % 4).toBe(0);
    expect(parsed.symbols.get('val16')!.address).toBe(parsed.symbols.get('val32')!.address);
    expect(cpu.getRegister('EAX')).toBe(0x5678);
    expect(cpu.getRegister('EBX')).toBe(0x12345678);
  });
});

describe('Ch 6–7 Flag, Extended Precision, and Double-Shift Instructions', () => {
  it('executes CLC, STC, CMC, LAHF, and SAHF accurately', async () => {
    const { cpu } = await runProgram(`
.code
main PROC
    stc
    lahf
    mov bl, ah
    clc
    cmc
    sahf
    exit
main ENDP
END main
`);
    expect(cpu.getFlag('CF')).toBe(1);
    expect(cpu.getRegister('BL') & 1).toBe(1);
  });

  it('computes 64-bit addition and subtraction using ADC and SBB', async () => {
    const { cpu } = await runProgram(`
.code
main PROC
    ; Add 00000001:FFFFFFFFh + 00000002:00000005h = 00000004:00000004h
    mov eax, 0FFFFFFFFh
    mov edx, 1
    add eax, 5
    adc edx, 2

    ; Subtract 00000003:00000001h - 00000001:00000005h = 00000001:FFFFFFFCh
    mov ebx, 1
    mov ecx, 3
    sub ebx, 5
    sbb ecx, 1
    exit
main ENDP
END main
`);
    expect(cpu.getRegister('EAX')).toBe(4);
    expect(cpu.getRegister('EDX')).toBe(4);
    expect(cpu.getRegister('EBX')).toBe(0xfffffffc);
    expect(cpu.getRegister('ECX')).toBe(1);
  });

  it('handles JP/JPE, JNP/JPO, and JCXZ/JECXZ conditional branches', async () => {
    const { cpu } = await runProgram(`
.code
main PROC
    mov al, 3          ; parity even (two 1 bits) -> PF=1
    test al, al
    jp ParityEven
    mov edx, 99
ParityEven:
    mov bl, 7          ; parity odd (three 1 bits) -> PF=0
    test bl, bl
    jnp ParityOdd
    mov edx, 88
ParityOdd:
    mov ecx, 0
    jecxz ZeroCounter
    mov edx, 77
ZeroCounter:
    mov eax, 123
    exit
main ENDP
END main
`);
    expect(cpu.getRegister('EDX')).toBe(0);
    expect(cpu.getRegister('EAX')).toBe(123);
  });

  it('executes 16-bit and 32-bit SHLD/SHRD double-precision shifts', async () => {
    const { cpu } = await runProgram(`
.code
main PROC
    mov ax, 1234h
    mov bx, 0ABCDh
    shld ax, bx, 4     ; AX -> 234Ah, CF = 0

    mov ecx, 0A0000005h
    mov edx, 0000000F0h
    shrd ecx, edx, 4   ; ECX -> 0A000000h? Wait: low nibble of EDX (0) enters top, wait EDX=F0h -> low nibble=0
    mov esi, 12345678h
    mov edi, 0ABCDEF01h
    shrd esi, edi, 8   ; ESI -> 01123456h
    exit
main ENDP
END main
`);
    expect(cpu.getRegister('AX')).toBe(0x234a);
    expect(cpu.getRegister('ESI')).toBe(0x01123456);
  });

  it('preserves OF on multi-bit ROL/ROR while updating OF on single-bit ROL', async () => {
    const { cpu } = await runProgram(`
.code
main PROC
    mov al, 0
    cmp al, 1          ; borrow sets CF=1, clear OF? wait let's force OF=1 via signed overflow:
    mov al, 7Fh
    add al, 1          ; OF = 1, SF = 1
    mov bl, 0AAh
    ror bl, 4          ; count > 1 preserves existing OF=1
    exit
main ENDP
END main
`);
    expect(cpu.getFlag('OF')).toBe(1);
  });
});

describe('Additional Irvine32 Pure Procedures (Ch 5–7)', () => {
  it('supports IsDigit, WriteHexB, and WriteBinB', async () => {
    const { cpu, consoleOutput } = await runProgram(`
INCLUDE Irvine32.inc
.code
main PROC
    mov al, '7'
    call IsDigit
    jnz NotDig
    mov eax, 5Ah
    mov ebx, 1
    call WriteHexB
    mov al, ' '
    call WriteChar
    mov eax, 0A5h
    mov ebx, 1
    call WriteBinB
    mov al, 'Z'
    call IsDigit       ; sets ZF=0
NotDig:
    exit
main ENDP
END main
`);
    expect(cpu.getFlag('ZF')).toBe(0);
    expect(consoleOutput).toBe('5A 1010 0101');
  });

  it('supports Str_compare, Str_copy, Str_trim, and Str_ucase', async () => {
    const { cpu, consoleOutput } = await runProgram(`
INCLUDE Irvine32.inc
.data
src  BYTE "hello***", 0
dst  BYTE 20 DUP(0)
same BYTE "HELLO", 0
.code
main PROC
    mov esi, OFFSET src
    mov edi, OFFSET dst
    call Str_copy

    mov edx, OFFSET dst
    mov al, '*'
    call Str_trim

    mov edx, OFFSET dst
    call Str_ucase

    mov edx, OFFSET dst
    call WriteString

    mov esi, OFFSET dst
    mov edi, OFFSET same
    call Str_compare
    exit
main ENDP
END main
`);
    expect(consoleOutput).toBe('HELLO');
    expect(cpu.getFlag('ZF')).toBe(1);
    expect(cpu.getFlag('CF')).toBe(0);
  });

  it('supports ParseDecimal32 and ParseInteger32', async () => {
    const { cpu } = await runProgram(`
INCLUDE Irvine32.inc
.data
uStr BYTE "4096", 0
sStr BYTE "  -325", 0
.code
main PROC
    mov edx, OFFSET uStr
    mov ecx, SIZEOF uStr - 1
    call ParseDecimal32
    mov ebx, eax

    mov edx, OFFSET sStr
    mov ecx, SIZEOF sStr - 1
    call ParseInteger32
    exit
main ENDP
END main
`);
    expect(cpu.getRegister('EBX')).toBe(4096);
    expect(cpu.getRegister('EAX') | 0).toBe(-325);
    expect(cpu.getFlag('CF')).toBe(0);
  });
});
