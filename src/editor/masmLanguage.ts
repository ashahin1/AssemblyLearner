// COE224: Assembly Language Studio - CodeMirror 6 MASM Syntax Highlighter

import { StreamLanguage, StringStream } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { ALL_REGISTERS, INSTRUCTIONS, DIRECTIVES } from '../engine/constants';

interface State {
  inComment: boolean;
  commentDelimiter: string | null;
}

export const masmLanguage = StreamLanguage.define<State>({
  name: 'masm',
  startState: () => ({ inComment: false, commentDelimiter: null }),
  copyState: (state) => ({ ...state }),
  tokenTable: {
    comment: tags.comment,
    string: tags.string,
    number: tags.number,
    keyword: tags.keyword,
    atom: tags.atom,
    typeName: tags.typeName,
    label: tags.labelName,
    variable: tags.variableName,
  },
  token: (stream: StringStream, state: State): string | null => {
    // Active multi-line COMMENT block
    if (state.commentDelimiter) {
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === state.commentDelimiter) {
          state.commentDelimiter = null;
          stream.skipToEnd();
          break;
        }
      }
      return 'comment';
    }

    const atLineStart = stream.sol();

    // Skip spaces
    if (stream.eatSpace()) return null;

    // Comments (; ...)
    if (stream.peek() === ';') {
      stream.skipToEnd();
      return 'comment';
    }

    // Block comment directive at start of statement: COMMENT <delim>...<delim>
    if (atLineStart && stream.match(/^comment(?=\s+\S)/i)) {
      stream.eatSpace();
      const delim = stream.next();
      if (delim) {
        let closed = false;
        while (!stream.eol()) {
          if (stream.next() === delim) {
            closed = true;
            stream.skipToEnd();
            break;
          }
        }
        if (!closed) {
          state.commentDelimiter = delim;
        }
      }
      return 'comment';
    }

    // Strings ("..." or '...')
    if (stream.peek() === '"' || stream.peek() === "'") {
      const quote = stream.next()!;
      while (!stream.eol()) {
        const next = stream.next();
        if (next === quote) break;
      }
      return 'string';
    }

    // Directives starting with dot (.data, .data?, .code, .stack, .model)
    if (stream.peek() === '.') {
      if (stream.match(/^\.[a-zA-Z_?][a-zA-Z0-9_?]*/)) {
        return 'typeName';
      }
    }

    // Standalone location counter '$'
    if (stream.match(/^\$(?![a-zA-Z0-9_?@$])/)) {
      return 'atom';
    }

    // Numbers: strict MASM radix (leading 0-9 hex 0FFh, binary 1010b, octal 42o/q, decimal 26d/26)
    if (
      stream.match(/^[0-9][0-9a-fA-F]*[hH]\b/) ||
      stream.match(/^[01]+[bB]\b/) ||
      stream.match(/^[0-7]+[oOqQ]\b/) ||
      stream.match(/^[0-9]+[dD]?\b/)
    ) {
      return 'number';
    }

    // Identifiers, Registers, Instructions, Directives
    const match = stream.match(/^[a-zA-Z_?@$][a-zA-Z0-9_?@$]*/);
    if (match) {
      const word = (match as any)[0].toLowerCase();

      // Check if followed by colon -> Label definition (e.g. L1:)
      if (stream.peek() === ':') {
        stream.next(); // consume colon
        return 'label';
      }

      // 1. Registers (EAX, AX, AH, AL, ESP, etc.)
      if (ALL_REGISTERS.includes(word as any)) {
        return 'atom';
      }

      // 2. Instructions (MOV, ADD, SUB, CALL, etc.)
      if (INSTRUCTIONS.includes(word as any)) {
        return 'keyword';
      }

      // 3. Directives & Types (BYTE, WORD, DWORD, PROC, ENDP, OFFSET, PTR, DUP)
      if (DIRECTIVES.includes(word as any)) {
        return 'typeName';
      }

      return 'variable';
    }

    // Operators and punctuation
    stream.next();
    return null;
  },
});
