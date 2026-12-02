// COE224: Assembly Language Studio - English Modules Index, Examples & Quizzes Dictionary

export const enModules = {
  openInPlayground: 'Open in Playground ↗',
  modulesIndex: {
    badge: 'COE224 • Buraydah Private Colleges',
    heading: 'Curriculum Interactive Learning Modules',
    subtitle: 'Synchronized directly with Chapters 1 through 7 of Kip R. Irvine’s Assembly Language for x86 Processors. Explore concepts with dedicated interactive sandboxes or jump straight into the full IDE.',
    openFullIde: 'Open Full IDE',
    chapterBadge: 'CHAPT_0{ch}',
    chapterHeading: 'Chapter {ch}: {title}',
    launchLab: 'Launch Interactive Lab',
    chapters: {
      c1Title: 'Number Systems & Data Representation',
      c1Desc: "Interactive 8-bit bitboard, Two's complement negation animator, signed vs unsigned ranges, and base conversions.",
      c2Title: 'IA-32 Architecture & Register Explorer',
      c2Desc: 'Visual nested hierarchy of EAX down to AX, AH, and AL. Taxonomy of general, index, and pointer registers.',
      c3Title: 'MASM Program Anatomy & Directives',
      c3Desc: 'Interactive code dissector for .data, .code, PROC/ENDP, and memory definitions (BYTE, WORD, DWORD, DUP).',
      c4Title: 'Data Transfers, Addressing & Little-Endian',
      c4Desc: 'Little-endian byte-order storage animator, indirect memory addressing with [ESI], and MOV restriction checker.',
      c5Title: 'Procedures & Stack Architecture',
      c5Desc: 'Dynamic downward-growing stack animator (PUSH / POP), ESP & EBP pointer tracking, and CALL / RET frame builder.',
      c6Title: 'Conditional Processing & Status Flags',
      c6Desc: 'Interactive CMP internal subtraction visualizer, live status flags evaluation, and signed vs unsigned jump decision matrix.',
      c7Title: 'Bit Shifts, Rotations & Integer Arithmetic',
      c7Desc: 'Animated shift & rotate barrel (SHL, SHR, ROL, ROR) with Carry Flag bucket, and 32-bit MUL / DIV register pairs.',
    },
  },
  quizUi: {
    title: 'Chapter {chapter} Self-Check Quiz',
    subtitleTag: '(Lecture Concept Review)',
    description: "Test your understanding of Kip Irvine's key assembly principles and common traps.",
    scoreLabel: 'Score:',
    resetButton: 'Reset',
    resetTitle: 'Reset quiz answers',
    questionBadge: 'Q{num}',
    correctLabel: 'Correct!',
    incorrectLabel: 'Incorrect:',
  },
  examples: {
    'ch3-hello-world': {
      title: 'Hello World (WriteString & Crlf)',
      description: 'Basic MASM template using the Irvine32 library to display a null-terminated string.',
    },
    'ch3-dumpregs': {
      title: 'Register Inspection (DumpRegs)',
      description: 'Demonstrates loading values into 32-bit registers and calling DumpRegs to view CPU state.',
    },
    'ch3-location-counter': {
      title: 'Location Counter ($), ALIGN & TEXTEQU',
      description: 'Uses $ - list to compute array length dynamically alongside TEXTEQU, ALIGN, and LABEL.',
    },
    'ch4-little-endian': {
      title: 'Little-Endian Memory Storage',
      description: 'Demonstrates how a 32-bit DWORD is stored in reverse byte order (least significant byte first).',
    },
    'ch4-array-sum': {
      title: 'Array Sum with Indirect Addressing',
      description: 'Using ESI as an indirect pointer with the OFFSET operator to compute the sum of an array.',
    },
    'ch4-flags-overflow': {
      title: 'Arithmetic Flags (Carry vs Overflow)',
      description: 'Demonstrates how ADD sets the Zero Flag (ZF), Carry Flag (CF), and Overflow Flag (OF).',
    },
    'ch5-stack-reverse': {
      title: 'Reversing Values using PUSH and POP',
      description: 'Demonstrates LIFO (Last-In First-Out) stack behavior to reverse a series of register values.',
    },
    'ch5-call-ret': {
      title: 'Procedure Call & Return (CALL / RET)',
      description: 'Declares a custom procedure SumThree and calls it from main.',
    },
    'ch5-irvine-strings': {
      title: 'Irvine32 String Helpers (Str_copy, Str_trim, Str_ucase)',
      description: 'Copies, trims trailing characters, converts to uppercase, and compares two strings.',
    },
    'ch6-cmp-jump': {
      title: 'Conditional Branching (CMP and Jcc)',
      description: 'Simulates an if-else structure: finding the larger of two numbers.',
    },
    'ch6-xor-cipher': {
      title: 'Symmetric XOR Cipher & LOOPE Scan',
      description: 'Encrypts and restores text with XOR, guards loops with JECXZ, and scans with LOOPE.',
    },
    'ch7-bitwise-shifts': {
      title: 'Fast Multiplication via Bit Shifting (SHL)',
      description: 'Multiplies an integer by 10 using shift addition: EAX * 10 = (EAX * 8) + (EAX * 2).',
    },
    'ch7-mul-div': {
      title: 'Integer Multiplication & Division (MUL / DIV)',
      description: 'Demonstrates 32-bit multiplication (EDX:EAX) and division with quotient in EAX and remainder in EDX.',
    },
    'ch7-extended-adc': {
      title: '64-Bit Extended Addition (ADC, RCL & SHLD)',
      description: 'Demonstrates 64-bit carry propagation via ADC, carry rotation via STC/RCL, and double shifts via SHLD.',
    },
    'bug-ch4-mem-to-mem': {
      title: 'Bug 1: Illegal Mem-to-Mem & Hex Trap (Ch 4)',
      description: 'Fix two common MASM bugs: illegal direct memory-to-memory transfer and a hex literal missing a leading zero.',
    },
    'bug-ch4-dword-offset': {
      title: 'Bug 2: Stepping a DWORD Array by +1 (Ch 4)',
      description: 'Fix the array pointer increment: stepping a 4-byte DWORD array by 1 byte causes corrupt little-endian reads.',
    },
    'bug-ch5-corrupted-ecx': {
      title: 'Bug 3: Corrupted ECX Loop Counter (Ch 5)',
      description: "Fix an infinite loop caused by a subroutine destroying the caller's ECX loop counter without USES.",
    },
    'bug-ch6-signed-vs-unsigned': {
      title: 'Bug 4: Using JA Instead of JG on Signed Numbers (Ch 6)',
      description: 'Fix a logic bug where an unsigned jump (JA) treats negative signed numbers as billions.',
    },
    'bug-ch7-missing-cdq': {
      title: 'Bug 5: Missing CDQ Before Signed IDIV (Ch 7)',
      description: 'Fix a division crash/error caused by zeroing EDX instead of sign-extending with CDQ before IDIV.',
    },
  },
  quizzes: {
    'ch1-q1': {
      question: 'What is the hexadecimal representation of the 8-bit binary value 11110110b?',
      options: ['F6h', 'E6h', 'F5h', '76h'],
      explanation: 'Break into 4-bit nibbles: 1111b = Fh (15), and 0110b = 6h (6). Thus 11110110b = F6h.',
    },
    'ch1-q2': {
      question: "What is the two's complement 8-bit representation of -5?",
      options: ['11111011b', '11111010b', '11110101b', '10000101b'],
      explanation: "+5 is 00000101b. Step 1 (invert bits): 11111010b. Step 2 (add 1): 11111011b (or FBh = 251 unsigned = -5 signed).",
    },
    'ch1-q3': {
      question: "What is the representable range of an 8-bit signed (two's complement) integer (SBYTE)?",
      options: ['-128 to +127', '-127 to +128', '0 to 255', '-256 to +255'],
      explanation: 'With 8 bits, 2^8 = 256 combinations: -2^7 (-128) up to 2^7 - 1 (+127). The unsigned range is 0 to 255.',
    },
    'ch1-q4': {
      question: 'In a signed binary number, what does the Most Significant Bit (MSB) indicate?',
      options: [
        'Sign bit: 1 indicates negative, 0 indicates non-negative (zero or positive)',
        'Carry bit indicating unsigned arithmetic overflow',
        'Parity bit checking if the total number of set bits is even',
        'The power of 2 multiplier for the entire byte',
      ],
      explanation: "The MSB (Bit 7 in an 8-bit integer, Bit 31 in a 32-bit integer) is the sign bit. If MSB=1, the value is negative in two's complement.",
    },
    'ch1-q5': {
      question: 'In a 2-to-1 Multiplexer implementing (Y AND S) OR (X AND NOT S), what is the output Z when X=1, Y=0, and selector S=1?',
      options: ['0 (selects Y)', '1 (selects X)', '1 (always high)', 'Undefined without Carry Flag'],
      explanation: 'When S=1, NOT S=0, so (X AND 0) becomes 0 and the expression reduces to Y (0). Selector S=1 routes input Y to output Z.',
    },
    'ch1-q6': {
      question: 'What is the numeric difference between uppercase ASCII "A" (41h = 65) and lowercase ASCII "a" (61h = 97)?',
      options: ['20h (32 decimal, bit 5 toggled)', '10h (16 decimal, bit 4 toggled)', '01h (1 decimal)', '40h (64 decimal)'],
      explanation: 'ASCII uppercase letters (41h–5Ah) and lowercase letters (61h–7Ah) differ exclusively at Bit 5 (value 20h = 32 decimal).',
    },
    'ch2-q1': {
      question: 'If EAX currently holds 12345678h, and we execute "mov al, 0AAh", what is the new value of EAX?',
      options: ['123456AAh', '000000AAh', '1234AA78h', 'AA345678h'],
      explanation: 'Writing to the 8-bit low sub-register AL only updates bits 0–7. The upper 24 bits (123456xxh) remain untouched!',
    },
    'ch2-q2': {
      question: 'Which 32-bit IA-32 register is automatically decremented when executing the LOOP instruction?',
      options: ['ECX', 'EAX', 'ESP', 'EDX'],
      explanation: 'ECX is the dedicated Loop Counter register. Each LOOP execution computes ECX = ECX - 1 and branches if ECX ≠ 0.',
    },
    'ch2-q3': {
      question: 'Which pair of registers specifically serves as the Source Index and Destination Index for array and string operations?',
      options: ['ESI and EDI', 'ESP and EBP', 'EBX and EDX', 'EIP and EFLAGS'],
      explanation: 'ESI (Extended Source Index) and EDI (Extended Destination Index) are specialized index pointers, while ESP/EBP manage the runtime stack.',
    },
    'ch2-q4': {
      question: 'During the Instruction Execution Cycle, which register holds the memory address of the NEXT instruction to be fetched?',
      options: ['EIP (Instruction Pointer)', 'ESP (Stack Pointer)', 'EBP (Base Pointer)', 'EAX (Accumulator)'],
      explanation: 'EIP (Extended Instruction Pointer) always points to the next machine instruction to be fetched and decoded by the Control Unit.',
    },
    'ch2-q5': {
      question: 'In 32-bit IA-32 Protected Mode, how much flat linear memory can a program directly address?',
      options: ['Up to 4 GB (32-bit addresses)', '1 MB (20-bit real-mode limit)', '64 KB (single 16-bit segment)', '16 MB'],
      explanation: 'With 32-bit addresses (2^32 bytes), Protected Mode provides a flat linear address space up to 4 GB with hardware memory protection and paging.',
    },
    'ch2-q6': {
      question: 'Which three 16-bit Segment Registers hold pointers to the Code, Data, and Stack memory segments?',
      options: ['CS, DS, and SS', 'EAX, EBX, and ECX', 'ESI, EDI, and EBP', 'ST(0), ST(1), and ST(2)'],
      explanation: 'CS (Code Segment), DS (Data Segment), and SS (Stack Segment) track segment base descriptors (with ES, FS, GS as extra segments), whereas ST(0)–ST(7) form the x87 FPU stack.',
    },
    'ch3-q1': {
      question: 'Why does the MASM instruction "mov eax, A5h" fail to assemble with an error?',
      options: [
        'Hexadecimal constants starting with a letter (A–F) must begin with a leading zero (0A5h) so MASM does not confuse them with identifiers',
        'The 32-bit register EAX cannot accept an 8-bit immediate value',
        'The "h" suffix must always be uppercase "H"',
        'A5h is a reserved keyword in IA-32 assembly',
      ],
      explanation: 'In MASM, numeric literals starting with a letter (A–F) MUST begin with a leading digit 0 (e.g., 0A5h). Otherwise, the assembler interprets the token as a variable or label identifier and raises an "undefined symbol" error.',
    },
    'ch3-q2': {
      question: 'How many total bytes of memory are allocated by the data definition "arr DWORD 10 DUP(0)"?',
      options: ['40 bytes', '10 bytes', '20 bytes', '4 bytes'],
      explanation: 'A DWORD is 4 bytes. 10 DUP(0) allocates 10 consecutive DWORD elements: 10 × 4 bytes = 40 bytes total.',
    },
    'ch3-q3': {
      question: 'Why must strings printed using Irvine32\'s WriteString procedure terminate with ", 0"?',
      options: [
        'WriteString relies on a null-terminator (byte value 0) to know where the string ends in memory',
        'The trailing 0 resets the EFLAGS Zero Flag before printing',
        'Windows console output requires a carriage return byte represented by 0',
        'Without 0, the assembler refuses to compile BYTE definitions containing quotation marks',
      ],
      explanation: 'WriteString expects EDX to point to a null-terminated string (C-style string). It continues reading and printing characters sequentially until it encounters byte 00h.',
    },
    'ch3-q4': {
      question: 'What is the fundamental difference between an Assembler Directive (.data, DWORD, PROC) and an Instruction (MOV, ADD, CALL)?',
      options: [
        'Directives guide the assembler during compilation and generate no runtime machine code directly, whereas Instructions translate to CPU machine code executed at runtime',
        'Directives execute in CPU Protected Mode while Instructions run in Real Mode',
        'Directives can only be used inside the .code segment',
        'There is no difference; directives and instructions are compiled identically into machine code',
      ],
      explanation: 'Directives (like .data, DWORD, PROC, ENDP) are instructions for MASM itself during assembly time to structure memory and segments. Instructions (like MOV, ADD) are translated directly into binary opcodes executed by the CPU hardware.',
    },
    'ch3-q5': {
      question: 'Given "list DWORD 10, 20, 30, 40" immediately followed by "ListCount = ($ - list) / 4", what value does ListCount evaluate to?',
      options: ['4', '16', '1', '40'],
      explanation: 'The location counter "$" marks the current byte offset right after list (16 bytes past list). Thus ($ - list) = 16, and dividing by 4 bytes/DWORD yields 4 elements.',
    },
    'ch3-q6': {
      question: 'Which statement accurately compares symbolic constants defined with "=" versus "EQU" in MASM?',
      options: [
        'Numeric constants defined with "=" can be redefined later in the source file, whereas EQU constants cannot be redefined',
        'EQU constants can only hold numeric values while "=" can hold arbitrary strings',
        '"=" allocates 4 bytes in .data while EQU allocates 1 byte',
        'Both "=" and EQU are forbidden inside the .data segment',
      ],
      explanation: 'MASM treats "=" as a redefinable numeric equate (e.g., COUNT = COUNT + 1), while EQU creates a permanent symbolic constant that triggers an error if redefined.',
    },
    'ch4-q1': {
      question: 'Why is the instruction "mov var1, var2" rejected by the x86 assembler?',
      options: [
        'x86 architecture does not support memory-to-memory data transfers in a single MOV instruction',
        'MOV cannot read from memory variables defined in .data',
        'Both variables must be prefixed with OFFSET',
        'Only PUSH and POP can move variables',
      ],
      explanation: 'A single MOV instruction cannot move data directly from one memory address to another memory address. You must route the transfer through a register (e.g., mov eax, var2 then mov var1, eax).',
    },
    'ch4-q2': {
      question: 'If myVar is declared as "myVar DWORD 12345678h" at address 00404000h, what byte value is stored at address 00404000h in x86 Little-Endian format?',
      options: ['78h', '12h', '56h', '34h'],
      explanation: 'Intel x86 uses Little-Endian ordering: the Least Significant Byte (78h) goes into the lowest memory address (00404000h), and 12h goes at +3.',
    },
    'ch4-q3': {
      question: 'If BL = FBh (-5 signed, 251 unsigned) and we execute "movsx eax, bl", what will EAX hold?',
      options: ['FFFFFFFBh', '000000FBh', 'FB000000h', '800000FBh'],
      explanation: 'MOVSX (Move with Sign-Extension) checks the MSB of BL (MSB of FBh = 1) and fills all upper 24 bits with 1s, preserving -5 in 32-bit form (FFFFFFFBh). MOVZX would produce 000000FBh.',
    },
    'ch4-q4': {
      question: 'Given "arr WORD 10, 20, 30, 40", what are TYPE arr, LENGTHOF arr, and SIZEOF arr respectively?',
      options: ['2, 4, 8', '4, 4, 16', '2, 8, 16', '1, 4, 4'],
      explanation: 'Each WORD is 2 bytes (TYPE=2). There are 4 elements (LENGTHOF=4). Total bytes SIZEOF = TYPE × LENGTHOF = 2 × 4 = 8 bytes.',
    },
    'ch4-q5': {
      question: 'Which EFLAGS bit is deliberately NOT modified by the INC and DEC instructions?',
      options: ['Carry Flag (CF)', 'Zero Flag (ZF)', 'Sign Flag (SF)', 'Overflow Flag (OF)'],
      explanation: 'INC and DEC update ZF, SF, OF, AF, and PF, but leave CF untouched so multi-word addition loops can increment pointers without destroying the Carry Flag.',
    },
    'ch4-q6': {
      question: 'Given "val16 LABEL WORD" placed immediately before "val32 DWORD 12345678h" on Little-Endian x86, what does "mov ax, val16" load?',
      options: ['5678h', '1234h', '7856h', '3412h'],
      explanation: 'val16 shares the exact starting address (+0) of val32 with zero extra bytes allocated. Because x86 stores Little-Endian bytes 78h, 56h, 34h, 12h, reading a WORD at +0 returns 5678h.',
    },
    'ch5-q1': {
      question: 'If ESP currently equals 0012FFF0h and the CPU executes "push eax", what is the new value of ESP?',
      options: ['0012FFECh', '0012FFF4h', '0012FFE8h', '0012FFF1h'],
      explanation: 'The x86 runtime stack grows downward toward smaller memory addresses. Pushing a 32-bit value decrements ESP by 4: 0012FFF0h - 4 = 0012FFECh.',
    },
    'ch5-q2': {
      question: 'What exact two operations does the CALL instruction execute when jumping to a procedure?',
      options: [
        'Pushes the return address (address of next instruction) onto the stack, then sets EIP to the target procedure address',
        'Saves all 8 general registers onto the stack automatically and jumps',
        'Pops the top of the stack into EIP and returns',
        'Clears EFLAGS and transfers control without using the stack',
      ],
      explanation: 'CALL pushes the address of the instruction immediately following CALL onto the stack, then loads the called procedure address into EIP so RET knows where to return.',
    },
    'ch5-q3': {
      question: 'What is the danger of pushing a value inside a procedure (PUSH EAX) without popping it before executing RET?',
      options: [
        'RET will pop the pushed data value into EIP instead of the return address, crashing or corrupting control flow',
        'The CPU automatically pops the stack cleanly when ENDP executes',
        'EAX will reset to zero on return',
        'Nothing happens; PUSH and RET operate on separate memory areas',
      ],
      explanation: 'RET blindly pops whatever 32-bit DWORD is currently at [ESP] and jumps to it as a code address! Stack imbalance inside a procedure is one of the most notorious assembly bugs.',
    },
    'ch5-q4': {
      question: 'If a procedure begins with "MyProc PROC USES ecx esi", how does MASM preserve those registers?',
      options: [
        'It injects PUSH ECX and PUSH ESI at entry, and POP ESI followed by POP ECX right before every RET',
        'It locks ECX and ESI into read-only mode during the procedure',
        'It copies ECX and ESI into the .data segment automatically',
        'It pushes all 8 general-purpose registers with PUSHAD',
      ],
      explanation: 'USES generates PUSH instructions in left-to-right order at procedure entry and matching POP instructions in reverse LIFO order right before RET.',
    },
    'ch5-q5': {
      question: 'Suppose main calls Sub1, which then calls Sub2. What return address sits at the very top of the stack [ESP] while executing inside Sub2?',
      options: [
        "The return address back into Sub1 (so Sub2 RET returns to Sub1 first)",
        'The return address back into main',
        'Both return addresses merged into EBP',
        'Zero until RET executes',
      ],
      explanation: "Nested CALLs stack return addresses in LIFO order: main pushes its return address first, then Sub1 calls Sub2 pushing Sub1's return address on top at [ESP].",
    },
    'ch5-q6': {
      question: "Which Irvine32 procedure checks whether AL holds an ASCII decimal digit ('0'..'9') and reports the result in the Zero Flag (ZF = 1)?",
      options: ['IsDigit', 'WriteInt', 'Str_compare', 'ParseDecimal32'],
      explanation: "IsDigit inspects AL and sets ZF = 1 when AL is between 30h ('0') and 39h ('9'), or clears ZF = 0 otherwise.",
    },
    'ch6-q1': {
      question: 'After executing "mov eax, -5" followed by "cmp eax, 10", which jump instruction will correctly branch to Target if EAX is treated as a SIGNED integer?',
      options: ['JG Target (or JL if checking <)', 'JA Target (Jump if Above)', 'JAE Target (Jump if Above or Equal)', 'JC Target (Jump if Carry)'],
      explanation: 'Because -5 is signed (FFFFFFFBh), signed comparison jumps (JG, JL, JGE, JLE) check SF and OF to determine -5 < 10. Unsigned jumps like JA/JB compare FFFFFFFBh (4.29 billion) against 10 and give the wrong result!',
    },
    'ch6-q2': {
      question: 'What is the key behavioral difference between the AND instruction and the TEST instruction?',
      options: [
        'Both compute bitwise AND and update status flags (ZF, SF, PF), but TEST does NOT modify the destination operand',
        'TEST performs bitwise OR instead of bitwise AND',
        'AND updates Carry Flag while TEST clears all flags',
        'TEST can compare two memory variables directly',
      ],
      explanation: 'Just like CMP is a non-destructive SUB, TEST is a non-destructive AND! It is ideal for checking if specific hardware/permission bits are 1 without altering the register.',
    },
    'ch6-q3': {
      question: 'Which instruction sets the Zero Flag (ZF = 1) and clears both CF and OF in just 2 bytes of machine code, making it standard to zero a register?',
      options: ['xor eax, eax', 'cmp eax, 0', 'test eax, 0', 'and eax, 0FFFFFFFFh'],
      explanation: 'Any value XORed with itself equals 0, setting ZF=1 and clearing CF=0 and OF=0. Compilers universally optimize "mov eax, 0" into "xor eax, eax".',
    },
    'ch6-q4': {
      question: 'Suppose EAX = 50 and we execute "cmp eax, 50". What are ZF and CF afterward?',
      options: ['ZF = 1, CF = 0', 'ZF = 0, CF = 1', 'ZF = 1, CF = 1', 'ZF = 0, CF = 0'],
      explanation: 'CMP performs 50 - 50 = 0. Since the result is 0, ZF = 1. Since 50 >= 50 (no unsigned borrow needed), CF = 0.',
    },
    'ch6-q5': {
      question: 'Which two conditions must BOTH remain true for "LOOPE Target" to decrement ECX and keep jumping back to Target?',
      options: [
        'ECX != 0 after decrement AND Zero Flag ZF = 1',
        'ECX != 0 AND Carry Flag CF = 1',
        'ECX == 0 OR Zero Flag ZF = 0',
        'Overflow Flag OF = 0 AND Sign Flag SF = 1',
      ],
      explanation: 'LOOPE (Loop While Equal / LOOPZ) decrements ECX by 1 and jumps only if ECX != 0 AND ZF = 1. Use LOOPNE/LOOPNZ to repeat while ZF = 0.',
    },
    'ch6-q6': {
      question: 'Why does Kip Irvine recommend placing "JECXZ Done" immediately before entering a LOOP block?',
      options: [
        'If ECX starts at 0, LOOP decrements ECX first (0 -> FFFFFFFFh), causing ~4.29 billion unwanted iterations',
        'JECXZ automatically initializes ECX with the array length',
        'LOOP fails to assemble unless JECXZ appears above it',
        'JECXZ sets the Zero Flag before CMP runs',
      ],
      explanation: 'Because LOOP decrements ECX before testing whether ECX == 0, entering a LOOP with ECX = 0 wraps it to FFFFFFFFh! JECXZ jumps past the loop cleanly when ECX is 0.',
    },
    'ch7-q1': {
      question: 'If AL = 10010000b (-112 signed), what is the result after executing "sar al, 1" (Shift Arithmetic Right by 1 bit)?',
      options: ['11001000b (-56)', '01001000b (+72)', '00100001b (+33)', '10010001b (-111)'],
      explanation: 'SAR (Shift Arithmetic Right) preserves signed integers by copying the original MSB sign bit (1) back into bit 7! -112 / 2 = -56 (11001000b). SHR would shift in a 0 and break the negative sign!',
    },
    'ch7-q2': {
      question: 'When executing 32-bit unsigned multiplication "mul ebx", where does the CPU store the 64-bit product?',
      options: ['High 32 bits in EDX, low 32 bits in EAX (EDX:EAX)', 'All 64 bits packed into EAX', 'High 32 bits in EBX, low 32 bits in EAX', 'Result pushed directly onto the runtime stack'],
      explanation: '32-bit MUL computes EAX × operand and places the full 64-bit unsigned product across EDX:EAX. If the product fits in EAX alone (EDX == 0), CF=OF=0; otherwise CF=OF=1.',
    },
    'ch7-q3': {
      question: 'Before executing 32-bit signed division "idiv ebx" when EAX holds a negative integer (e.g., -100), which instruction MUST run immediately prior?',
      options: ['CDQ (Convert Doubleword to Quadword)', 'MOV EDX, 0', 'STC (Set Carry Flag)', 'NEG EDX'],
      explanation: 'IDIV divides the full 64-bit EDX:EAX dividend. If EAX is negative (-100), moving 0 into EDX produces positive 4,294,967,196 instead of -100! CDQ extends the sign bit of EAX across all 32 bits of EDX (FFFFFFFFh).',
    },
    'ch7-q4': {
      question: 'How does MASM pack a date into a 16-bit MS-DOS bitfield DX (Bits 15–9: Year-1980, Bits 8–5: Month, Bits 4–0: Day)?',
      options: [
        'Each field is shifted left via SHL to its starting bit position and combined using bitwise OR',
        'Year, Month, and Day are added together using standard ADD instructions',
        'Each component is pushed onto the stack and popped into DX',
        'MUL combines decimal digits using binary-coded decimal division',
      ],
      explanation: 'Bitfield packing shifts each value to its assigned bit range (e.g. SHL Year, 9; SHL Month, 5) and merges them cleanly with OR. Unpacking uses SHR and AND bitmasks (e.g., AND dx, 001Fh).',
    },
    'ch7-q5': {
      question: 'When adding two 64-bit integers in register pairs (EDX:EAX + EBX:ECX), which instruction adds the upper 32 bits together with any carry from the lower addition?',
      options: ['ADC EDX, EBX', 'ADD EDX, EBX', 'INC EDX', 'SHLD EDX, EBX, 1'],
      explanation: 'After ADD EAX, ECX sets CF on 32-bit unsigned overflow, ADC EDX, EBX computes EDX = EDX + EBX + CF to propagate the carry cleanly into the upper 32 bits.',
    },
    'ch7-q6': {
      question: 'How does RCL (Rotate Carry Left) differ from ROL (Rotate Left) on an 8-bit register?',
      options: [
        'RCL includes the Carry Flag as a 9th bit inside the rotation ring, shifting old CF into bit 0 and old MSB into CF',
        'RCL inserts zero bits into bit 0 instead of rotating',
        'RCL modifies all general-purpose registers simultaneously',
        'RCL multiplies the register value by 10',
      ],
      explanation: 'ROL copies MSB into both LSB and CF within an 8-bit circle, while RCL chains CF directly between MSB and LSB as an extra 9th bit.',
    },
  },
};
