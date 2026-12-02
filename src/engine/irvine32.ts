// COE224: Assembly Language Studio - Irvine32 Library Runtime Emulation

import { CPU } from './cpu';
import { MemoryManager } from './memory';

export interface IrvineConsoleIO {
  print(text: string): void;
  clear(): void;
  requestInput(type: 'int' | 'dec' | 'hex' | 'char' | 'string', maxChars?: number): Promise<string>;
}

export class Irvine32Runtime {
  static isIrvineProcedure(name: string): boolean {
    const procs = [
      'writestring', 'writeint', 'writedec', 'writehex', 'writehexb', 'writebin', 'writebinb', 'writechar',
      'crlf', 'clrscr', 'readint', 'readdec', 'readhex', 'readchar', 'readstring',
      'dumpregs', 'dumpmem', 'random32', 'randomrange', 'randomize', 'waitmsg',
      'delay', 'getmseconds', 'str_length', 'str_compare', 'str_copy', 'str_trim', 'str_ucase',
      'isdigit', 'parsedecimal32', 'parseinteger32'
    ];
    return procs.includes(name.toLowerCase());
  }

  static isInputProcedure(name: string): boolean {
    const inputProcs = ['readint', 'readdec', 'readhex', 'readchar', 'readstring', 'waitmsg'];
    return inputProcs.includes(name.toLowerCase());
  }

  static executeSync(
    procName: string,
    cpu: CPU,
    memory: MemoryManager,
    printOutput: (text: string) => void,
    clearConsole: () => void
  ): void {
    const name = procName.toLowerCase();

    switch (name) {
      case 'writestring': {
        const edx = cpu.getRegister('edx');
        let str = '';
        let offset = edx;
        const MAX_STR_LEN = 4096;
        while (str.length < MAX_STR_LEN) {
          const byte = memory.readByte(offset++);
          if (byte === 0) break;
          str += String.fromCharCode(byte);
        }
        printOutput(str);
        break;
      }

      case 'writeint': {
        const eax = cpu.getRegister('eax') | 0; // signed 32-bit
        const prefix = eax >= 0 ? '+' : '';
        printOutput(`${prefix}${eax}`);
        break;
      }

      case 'writedec': {
        const eax = cpu.getRegister('eax') >>> 0;
        printOutput(`${eax}`);
        break;
      }

      case 'writehex': {
        const eax = cpu.getRegister('eax') >>> 0;
        printOutput(eax.toString(16).toUpperCase().padStart(8, '0'));
        break;
      }

      case 'writehexb': {
        const eax = cpu.getRegister('eax') >>> 0;
        const rawWidth = cpu.getRegister('ebx');
        const width = rawWidth === 1 || rawWidth === 2 || rawWidth === 4 ? rawWidth : 4;
        const masked = width === 1 ? eax & 0xff : width === 2 ? eax & 0xffff : eax;
        printOutput((masked >>> 0).toString(16).toUpperCase().padStart(width * 2, '0'));
        break;
      }

      case 'writebin': {
        const eax = cpu.getRegister('eax') >>> 0;
        const bin = eax.toString(2).padStart(32, '0');
        // Group into 4-bit nibbles like Irvine32
        const formatted = bin.match(/.{1,4}/g)?.join(' ') ?? bin;
        printOutput(formatted);
        break;
      }

      case 'writebinb': {
        const eax = cpu.getRegister('eax') >>> 0;
        const rawWidth = cpu.getRegister('ebx');
        const width = rawWidth === 1 || rawWidth === 2 || rawWidth === 4 ? rawWidth : 4;
        const masked = width === 1 ? eax & 0xff : width === 2 ? eax & 0xffff : eax;
        const bin = (masked >>> 0).toString(2).padStart(width * 8, '0');
        const formatted = bin.match(/.{1,4}/g)?.join(' ') ?? bin;
        printOutput(formatted);
        break;
      }

      case 'writechar': {
        const al = cpu.getRegister('al');
        printOutput(String.fromCharCode(al));
        break;
      }

      case 'crlf': {
        printOutput('\n');
        break;
      }

      case 'clrscr': {
        clearConsole();
        break;
      }

      case 'dumpregs': {
        const r = cpu.getRegisters();
        const f = cpu.getFlags();
        const hex = (val: number, pad = 8) => (val >>> 0).toString(16).toUpperCase().padStart(pad, '0');

        const dump =
          `  EAX=${hex(r.eax)}  EBX=${hex(r.ebx)}  ECX=${hex(r.ecx)}  EDX=${hex(r.edx)}\n` +
          `  ESI=${hex(r.esi)}  EDI=${hex(r.edi)}  EBP=${hex(r.ebp)}  ESP=${hex(r.esp)}\n` +
          `  EIP=${hex(r.eip)}  CF=${f.CF}  SF=${f.SF}  ZF=${f.ZF}  OF=${f.OF}  AF=${f.AF}  PF=${f.PF}\n`;
        printOutput(dump);
        break;
      }

      case 'dumpmem': {
        const esi = cpu.getRegister('esi');
        const rawEcx = cpu.getRegister('ecx');
        const count = Math.min(Math.max(0, rawEcx), 256);
        let ebx = cpu.getRegister('ebx');
        if (ebx !== 1 && ebx !== 2 && ebx !== 4) {
          ebx = 4;
        }
        let out = `Dump of Memory: address ${esi.toString(16).toUpperCase()}h, count ${count}\n`;
        for (let i = 0; i < count; i++) {
          const addr = (esi + i * ebx) >>> 0;
          let val = 0;
          if (ebx === 1) val = memory.readByte(addr);
          else if (ebx === 2) val = memory.readWord(addr);
          else val = memory.readDword(addr);
          out += `${addr.toString(16).toUpperCase().padStart(8, '0')}: ${val.toString(16).toUpperCase().padStart(ebx * 2, '0')} `;
          if ((i + 1) % 4 === 0) out += '\n';
        }
        printOutput(out + '\n');
        break;
      }

      case 'random32': {
        const rand = Math.floor(Math.random() * 0x100000000) >>> 0;
        cpu.setRegister('eax', rand);
        break;
      }

      case 'randomrange': {
        const range = cpu.getRegister('eax');
        if (range > 0) {
          const rand = Math.floor(Math.random() * range) >>> 0;
          cpu.setRegister('eax', rand);
        } else {
          cpu.setRegister('eax', 0);
        }
        break;
      }

      case 'randomize': {
        // Automatic in JS
        break;
      }

      case 'str_length': {
        const edx = cpu.getRegister('edx');
        let len = 0;
        let addr = edx;
        const MAX_STR_LEN = 4096;
        while (len < MAX_STR_LEN && memory.readByte(addr++) !== 0) {
          len++;
        }
        cpu.setRegister('eax', len);
        break;
      }

      case 'str_compare': {
        let p1 = cpu.getRegister('esi');
        let p2 = cpu.getRegister('edi');
        const MAX_STR_LEN = 4096;
        let zf: 0 | 1 = 1;
        let cf: 0 | 1 = 0;
        for (let i = 0; i < MAX_STR_LEN; i++) {
          const b1 = memory.readByte((p1 + i) >>> 0);
          const b2 = memory.readByte((p2 + i) >>> 0);
          if (b1 !== b2) {
            zf = 0;
            cf = b1 < b2 ? 1 : 0;
            break;
          }
          if (b1 === 0) break;
        }
        cpu.setState({ ...cpu.getState(), flags: { ...cpu.getFlags(), ZF: zf, CF: cf } });
        break;
      }

      case 'str_copy': {
        const srcPtr = cpu.getRegister('esi');
        const destPtr = cpu.getRegister('edi');
        const MAX_STR_LEN = 4096;
        let i = 0;
        while (i < MAX_STR_LEN) {
          const ch = memory.readByte((srcPtr + i) >>> 0);
          memory.writeByte((destPtr + i) >>> 0, ch);
          if (ch === 0) break;
          i++;
        }
        if (i === MAX_STR_LEN) {
          memory.writeByte((destPtr + MAX_STR_LEN) >>> 0, 0);
        }
        break;
      }

      case 'str_trim': {
        const ptr = cpu.getRegister('edx');
        const delim = cpu.getRegister('al') & 0xff;
        const MAX_STR_LEN = 4096;
        let len = 0;
        while (len < MAX_STR_LEN && memory.readByte((ptr + len) >>> 0) !== 0) {
          len++;
        }
        while (len > 0 && memory.readByte((ptr + len - 1) >>> 0) === delim) {
          len--;
        }
        memory.writeByte((ptr + len) >>> 0, 0);
        break;
      }

      case 'str_ucase': {
        const ptr = cpu.getRegister('edx');
        const MAX_STR_LEN = 4096;
        for (let i = 0; i < MAX_STR_LEN; i++) {
          const addr = (ptr + i) >>> 0;
          const ch = memory.readByte(addr);
          if (ch === 0) break;
          if (ch >= 0x61 && ch <= 0x7a) {
            memory.writeByte(addr, ch - 0x20);
          }
        }
        break;
      }

      case 'isdigit': {
        const al = cpu.getRegister('al') & 0xff;
        const isDigit = al >= 0x30 && al <= 0x39;
        cpu.setState({
          ...cpu.getState(),
          flags: { ...cpu.getFlags(), ZF: isDigit ? 1 : 0 },
        });
        break;
      }

      case 'parsedecimal32': {
        const ptr = cpu.getRegister('edx');
        const maxLen = Math.min(Math.max(0, cpu.getRegister('ecx')), 4096);
        let raw = '';
        for (let i = 0; i < maxLen; i++) {
          const ch = memory.readByte((ptr + i) >>> 0);
          if (ch === 0) break;
          raw += String.fromCharCode(ch);
        }
        const trimmed = raw.trim();
        if (!/^[0-9]+$/.test(trimmed)) {
          cpu.setRegister('eax', 0);
          cpu.setState({ ...cpu.getState(), flags: { ...cpu.getFlags(), CF: 1 } });
          break;
        }
        const num = Number(trimmed);
        if (!Number.isSafeInteger(num) || num > 0xffffffff) {
          cpu.setRegister('eax', 0);
          cpu.setState({ ...cpu.getState(), flags: { ...cpu.getFlags(), CF: 1 } });
          break;
        }
        cpu.setRegister('eax', num >>> 0);
        cpu.setState({ ...cpu.getState(), flags: { ...cpu.getFlags(), CF: 0 } });
        break;
      }

      case 'parseinteger32': {
        const ptr = cpu.getRegister('edx');
        const maxLen = Math.min(Math.max(0, cpu.getRegister('ecx')), 4096);
        let raw = '';
        for (let i = 0; i < maxLen; i++) {
          const ch = memory.readByte((ptr + i) >>> 0);
          if (ch === 0) break;
          raw += String.fromCharCode(ch);
        }
        const trimmed = raw.trim();
        if (!/^[+-]?[0-9]+$/.test(trimmed)) {
          cpu.setRegister('eax', 0);
          cpu.setState({ ...cpu.getState(), flags: { ...cpu.getFlags(), CF: 1, OF: 1 } });
          break;
        }
        const num = Number(trimmed);
        if (!Number.isSafeInteger(num) || num < -2147483648 || num > 2147483647) {
          cpu.setRegister('eax', 0);
          cpu.setState({ ...cpu.getState(), flags: { ...cpu.getFlags(), CF: 1, OF: 1 } });
          break;
        }
        cpu.setRegister('eax', num >>> 0);
        cpu.setState({ ...cpu.getState(), flags: { ...cpu.getFlags(), CF: 0, OF: 0 } });
        break;
      }

      case 'getmseconds': {
        const midnight = new Date().setHours(0, 0, 0, 0);
        const ms = ((Date.now() - midnight) >>> 0);
        cpu.setRegister('eax', ms);
        break;
      }

      case 'delay': {
        // Delay takes milliseconds in EAX, non-blocking in single-threaded web environment
        break;
      }

      default:
        break;
    }
  }

  static handleInputResult(procName: string, input: string, cpu: CPU, memory: MemoryManager): void {
    const name = procName.toLowerCase();

    if (name === 'readint') {
      const parsed = parseInt(input.trim(), 10);
      cpu.setRegister('eax', isNaN(parsed) ? 0 : parsed >>> 0);
    } else if (name === 'readdec') {
      const parsed = Math.max(0, parseInt(input.trim(), 10));
      cpu.setRegister('eax', isNaN(parsed) ? 0 : parsed >>> 0);
    } else if (name === 'readhex') {
      const parsed = parseInt(input.trim(), 16);
      cpu.setRegister('eax', isNaN(parsed) ? 0 : parsed >>> 0);
    } else if (name === 'readchar') {
      const charCode = input.length > 0 ? input.charCodeAt(0) : 0;
      cpu.setRegister('al', charCode & 0xff);
    } else if (name === 'readstring') {
      const edx = cpu.getRegister('edx');
      const ecx = cpu.getRegister('ecx');
      const maxLen = Math.max(0, ecx - 1);
      const strToStore = input.slice(0, maxLen);
      for (let i = 0; i < strToStore.length; i++) {
        memory.writeByte(edx + i, strToStore.charCodeAt(i));
      }
      memory.writeByte(edx + strToStore.length, 0); // null terminator
      cpu.setRegister('eax', strToStore.length);
    }
  }
}
