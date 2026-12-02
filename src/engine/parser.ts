// COE224: Assembly Language Studio - Two-Pass MASM Assembler & Parser

import { Token, TokenType, DataType, SymbolEntry, ParsedInstruction, Operand, AssemblyError } from './types';
import { MEMORY_LAYOUT, ALL_REGISTERS, INSTRUCTIONS } from './constants';
import { ExpressionEvaluator } from './expressions';
import { ErrorEngine, LocalizableError } from './errors';

export interface AssemblyResult {
  success: boolean;
  instructions: ParsedInstruction[];
  symbols: Map<string, SymbolEntry>;
  initialData: Map<number, number>; // address -> byte value
  errors: AssemblyError[];
  warnings: string[];
  entryInstructionIndex?: number;
}

export class Parser {
  private tokens: Token[];
  private pos: number = 0;
  private currentSegment: 'none' | 'data' | 'code' | 'stack' = 'none';
  private dataOffset: number = MEMORY_LAYOUT.DATA_BASE;
  private symbols: Map<string, SymbolEntry> = new Map();
  private initialData: Map<number, number> = new Map();
  private errors: AssemblyError[] = [];
  private warnings: string[] = [];
  private entrySymbol: string | null = null;
  private currentProcUses: string[] = [];
  private rawInstructions: Array<{
    mnemonic: string;
    operandTokens: Token[][];
    line: number;
    text: string;
    address: number;
  }> = [];

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  assemble(): AssemblyResult {
    // -------------------------------------------------------------------------
    // PASS 1: Symbol collection, Data Allocation, Label Addresses
    // -------------------------------------------------------------------------
    let codeAddress = MEMORY_LAYOUT.CODE_BASE;
    this.syncLocationCounter();

    while (!this.isAtEnd()) {
      // Skip empty newlines and comments
      if (this.match(TokenType.NEWLINE) || this.match(TokenType.COMMENT)) {
        continue;
      }

      const current = this.peek();

      // Check for Segment Directives
      if (current.type === TokenType.DIRECTIVE) {
        const dir = current.value.toLowerCase();
        if (dir === '.data' || dir === '.data?') {
          this.currentSegment = 'data';
          this.advance();
          this.consumeToEndOfLine();
          continue;
        }
        if (dir === '.code') {
          this.currentSegment = 'code';
          this.advance();
          this.consumeToEndOfLine();
          continue;
        }
        if (dir === '.stack') {
          this.currentSegment = 'stack';
          this.advance();
          this.consumeToEndOfLine();
          continue;
        }
        if (dir === '.model' || dir === 'include' || dir === 'proto') {
          // Accepted and ignored for Irvine compatibility
          this.advance();
          this.consumeToEndOfLine();
          continue;
        }
        if (dir === 'end') {
          this.advance();
          if (!this.isAtLineEnd()) {
            const symTok = this.peek();
            if (symTok.type === TokenType.IDENTIFIER) {
              this.entrySymbol = symTok.value.toLowerCase();
              this.advance();
            }
          }
          this.consumeToEndOfLine();
          break; // End of assembly
        }
      }

      // Check for constant / text macro definition: IDENTIFIER (= | EQU | TEXTEQU) value
      if (
        this.check(TokenType.IDENTIFIER) &&
        (this.checkNext(TokenType.EQUALS) || this.checkNextValue('equ') || this.checkNextValue('textequ'))
      ) {
        this.parseConstantDefinition();
        continue;
      }

      // Handle Data Segment declarations (ALIGN, LABEL, named var, unlabeled continuation)
      if (this.currentSegment === 'data') {
        try {
          if (this.checkValue('align')) {
            this.parseAlignDirective();
          } else {
            this.parseDataDeclaration();
          }
        } catch (err: any) {
          this.errors.push(
            ErrorEngine.create(current.line, `Syntax error in .data: ${err.message}`, undefined, undefined, {
              messageKey: 'engine.errors.dataSyntax',
              messageParams: { detail: err?.message ?? String(err) },
              causeKey: err instanceof LocalizableError ? err.messageKey : undefined,
              causeParams: err instanceof LocalizableError ? err.messageParams : undefined,
            })
          );
          this.consumeToEndOfLine();
        }
        this.syncLocationCounter();
        continue;
      }

      // Handle Code Segment: labels, procedures, instructions
      if (this.currentSegment === 'code' || this.currentSegment === 'none') {
        // Label with colon: myLabel:
        if (this.check(TokenType.IDENTIFIER) && this.checkNext(TokenType.COLON)) {
          const labelToken = this.advance();
          this.advance(); // consume ':'
          const name = labelToken.value.toLowerCase();
          if (this.symbols.has(name)) {
            this.errors.push(
              ErrorEngine.create(labelToken.line, `Duplicate label '${labelToken.value}'`, undefined, undefined, {
                messageKey: 'engine.errors.duplicateLabel',
                messageParams: { label: labelToken.value },
              })
            );
          } else {
            this.symbols.set(name, {
              name: labelToken.value,
              kind: 'label',
              address: this.rawInstructions.length,
              sourceLine: labelToken.line,
            });
          }
          continue;
        }

        // Procedure definition: main PROC [USES reg1 reg2 ...]
        if (this.check(TokenType.IDENTIFIER) && this.checkNext(TokenType.PROC)) {
          const procToken = this.advance();
          this.advance(); // consume PROC
          const params: string[] = [];
          if (this.matchValue('uses')) {
            while (!this.isAtLineEnd()) {
              const regToken = this.peek();
              if (regToken.type === TokenType.REGISTER) {
                params.push(regToken.value.toLowerCase());
                this.advance();
              } else {
                break;
              }
            }
          }
          this.symbols.set(procToken.value.toLowerCase(), {
            name: procToken.value,
            kind: 'procedure',
            address: this.rawInstructions.length,
            sourceLine: procToken.line,
            params,
          });
          this.currentProcUses = params;
          for (const reg of params) {
            this.rawInstructions.push({
              mnemonic: 'push',
              operandTokens: [[{ type: TokenType.REGISTER, value: reg, line: procToken.line, column: 0 }]],
              line: procToken.line,
              text: `push ${reg}`,
              address: codeAddress++,
            });
          }
          this.consumeToEndOfLine();
          continue;
        }

        // Procedure end: main ENDP
        if (this.check(TokenType.IDENTIFIER) && this.checkNext(TokenType.ENDP)) {
          this.advance(); // consume name
          this.advance(); // consume ENDP
          this.currentProcUses = [];
          this.consumeToEndOfLine();
          continue;
        }

        // Exit macro: exit
        if (this.checkValue('exit')) {
          const exitToken = this.advance();
          this.rawInstructions.push({
            mnemonic: 'invoke_exit',
            operandTokens: [],
            line: exitToken.line,
            text: 'exit',
            address: codeAddress,
          });
          codeAddress++;
          this.consumeToEndOfLine();
          continue;
        }

        // INVOKE directive: INVOKE ExitProcess, 0 or INVOKE SomeProc
        if (this.checkValue('invoke')) {
          const invokeToken = this.advance();
          if (!this.isAtLineEnd()) {
            const targetTok = this.advance();
            const targetLower = targetTok.value.toLowerCase();
            if (targetLower === 'exitprocess') {
              this.rawInstructions.push({
                mnemonic: 'invoke_exit',
                operandTokens: [],
                line: invokeToken.line,
                text: 'exit',
                address: codeAddress++,
              });
              this.consumeToEndOfLine();
              continue;
            } else {
              this.rawInstructions.push({
                mnemonic: 'call',
                operandTokens: [[targetTok]],
                line: invokeToken.line,
                text: `call ${targetTok.value}`,
                address: codeAddress++,
              });
              this.consumeToEndOfLine();
              continue;
            }
          }
          this.consumeToEndOfLine();
          continue;
        }

        // Text-macro expansion when a statement starts with a TEXTEQU / EQU <...> symbol
        if (this.check(TokenType.IDENTIFIER) && !this.checkNext(TokenType.COLON) && !this.checkNext(TokenType.PROC) && !this.checkNext(TokenType.ENDP)) {
          const headSym = this.symbols.get(this.peek().value.toLowerCase());
          if (headSym?.kind === 'constant' && headSym.textTokens && headSym.textTokens.length > 0) {
            const lineToks = this.collectUntilNewline();
            const expanded = this.expandTextTokens(lineToks);
            const headTok = expanded[0];
            if (headTok && (headTok.type === TokenType.INSTRUCTION || headTok.type === TokenType.DIRECTIVE)) {
              const mnemonic = headTok.value.toLowerCase();
              const restToks = expanded.slice(1);
              const operandTokens = this.splitCommaOperands(restToks);
              this.rawInstructions.push({
                mnemonic,
                operandTokens,
                line: headTok.line,
                text: `${mnemonic} ${operandTokens.map((op) => op.map((t) => t.value).join(' ')).join(', ')}`.trim(),
                address: codeAddress++,
              });
              continue;
            }
          }
        }

        // Standard Instruction
        if (this.check(TokenType.INSTRUCTION) || this.check(TokenType.DIRECTIVE)) {
          const instrToken = this.advance();
          const mnemonic = instrToken.value.toLowerCase();
          const lineRest = this.collectUntilNewline();
          const expandedRest = this.expandTextTokens(lineRest);
          const operandTokens = this.splitCommaOperands(expandedRest);

          if (mnemonic === 'ret' && this.currentProcUses.length > 0) {
            for (let r = this.currentProcUses.length - 1; r >= 0; r--) {
              const reg = this.currentProcUses[r];
              this.rawInstructions.push({
                mnemonic: 'pop',
                operandTokens: [[{ type: TokenType.REGISTER, value: reg, line: instrToken.line, column: 0 }]],
                line: instrToken.line,
                text: `pop ${reg}`,
                address: codeAddress++,
              });
            }
          }

          this.rawInstructions.push({
            mnemonic,
            operandTokens,
            line: instrToken.line,
            text: `${mnemonic} ${operandTokens.map((op) => op.map((t) => t.value).join(' ')).join(', ')}`.trim(),
            address: codeAddress,
          });
          codeAddress++;
          continue;
        }

        // If unknown token in code, log error and skip
        const errToken = this.advance();
        if (errToken.type !== TokenType.COMMENT && errToken.type !== TokenType.NEWLINE) {
          const knownCandidate = ErrorEngine.findClosestMatch(
            errToken.value,
            [...INSTRUCTIONS, ...ALL_REGISTERS]
          );
          const suggestion = knownCandidate ? `Did you mean '${knownCandidate}'?` : undefined;
          this.errors.push(
            ErrorEngine.create(errToken.line, `Unexpected token '${errToken.value}' in code`, suggestion, undefined, {
              messageKey: 'engine.errors.unexpectedToken',
              messageParams: { token: errToken.value },
              suggestionKey: knownCandidate ? 'engine.suggestions.didYouMean' : undefined,
              suggestionParams: knownCandidate ? { candidate: knownCandidate } : undefined,
            })
          );
        }
      }
    }

    // -------------------------------------------------------------------------
    // PASS 2: Instruction Operand Resolution & Type Validation
    // -------------------------------------------------------------------------
    const parsedInstructions: ParsedInstruction[] = [];

    for (const raw of this.rawInstructions) {
      if (raw.mnemonic === 'invoke_exit') {
        parsedInstructions.push({
          mnemonic: 'exit',
          operands: [],
          sourceLine: raw.line,
          sourceText: 'exit',
          address: raw.address,
        });
        continue;
      }

      const operands: Operand[] = [];
      let hasError = false;

      for (const opTokens of raw.operandTokens) {
        try {
          const operand = this.parseOperand(opTokens, raw.line);
          operands.push(operand);
        } catch (err: any) {
          this.errors.push(
            ErrorEngine.create(
              raw.line,
              err.message,
              undefined,
              undefined,
              err instanceof LocalizableError
                ? {
                    messageKey: err.messageKey,
                    messageParams: err.messageParams,
                    causeKey: err.causeKey,
                    causeParams: err.causeParams,
                    suggestionKey: err.suggestionKey,
                    suggestionParams: err.suggestionParams,
                  }
                : undefined
            )
          );
          hasError = true;
        }
      }

      if (!hasError) {
        // Validate instruction operands (e.g. memory to memory MOV)
        this.validateInstruction(raw.mnemonic, operands, raw.line);

        parsedInstructions.push({
          mnemonic: raw.mnemonic,
          operands,
          sourceLine: raw.line,
          sourceText: raw.text,
          address: raw.address,
        });
      }
    }

    let entryInstructionIndex = 0;
    if (this.entrySymbol) {
      const sym = this.symbols.get(this.entrySymbol);
      if (sym && (sym.kind === 'procedure' || sym.kind === 'label')) {
        entryInstructionIndex = sym.address;
      }
    } else if (this.symbols.has('main')) {
      const mainSym = this.symbols.get('main');
      if (mainSym && mainSym.kind === 'procedure') {
        entryInstructionIndex = mainSym.address;
      }
    }

    return {
      success: this.errors.length === 0,
      instructions: parsedInstructions,
      symbols: this.symbols,
      initialData: this.initialData,
      errors: this.errors,
      warnings: this.warnings,
      entryInstructionIndex,
    };
  }

  // ---------------------------------------------------------------------------
  // Helper methods for Pass 1 & Pass 2
  // ---------------------------------------------------------------------------

  private syncLocationCounter(): void {
    this.symbols.set('$', {
      name: '$',
      kind: 'constant',
      address: this.dataOffset,
      value: this.dataOffset,
      sourceLine: 0,
      constantKind: 'equals',
    });
  }

  private expandTextTokens(tokens: Token[], depth: number = 0): Token[] {
    if (depth >= 8) return tokens;
    let changed = false;
    const out: Token[] = [];

    for (const tok of tokens) {
      if (tok.type === TokenType.IDENTIFIER) {
        const sym = this.symbols.get(tok.value.toLowerCase());
        if (sym?.kind === 'constant' && sym.textTokens && sym.textTokens.length > 0) {
          for (const inner of sym.textTokens) {
            out.push({ ...inner, line: tok.line });
          }
          changed = true;
          continue;
        }
      }
      out.push(tok);
    }

    return changed ? this.expandTextTokens(out, depth + 1) : out;
  }

  private splitCommaOperands(tokens: Token[]): Token[][] {
    const operandTokens: Token[][] = [];
    let currentOp: Token[] = [];
    for (const tok of tokens) {
      if (tok.type === TokenType.COMMA) {
        if (currentOp.length > 0) {
          operandTokens.push(currentOp);
          currentOp = [];
        }
      } else if (tok.type === TokenType.COMMENT) {
        break;
      } else {
        currentOp.push(tok);
      }
    }
    if (currentOp.length > 0) {
      operandTokens.push(currentOp);
    }
    return operandTokens;
  }

  private parseConstantDefinition(): void {
    this.syncLocationCounter();
    const idToken = this.advance();
    const opTok = this.advance(); // '=', 'equ', or 'textequ'
    const constantKind: 'equals' | 'equ' | 'textequ' =
      opTok.type === TokenType.EQUALS ? 'equals' : opTok.value.toLowerCase() === 'textequ' ? 'textequ' : 'equ';

    const existing = this.symbols.get(idToken.value.toLowerCase());
    if (existing?.kind === 'constant' && existing.constantKind === 'equ') {
      this.consumeToEndOfLine();
      this.errors.push(
        ErrorEngine.create(
          idToken.line,
          `Cannot redefine EQU constant '${idToken.value}' (use '=' for redefinable numeric constants)`,
          undefined,
          undefined,
          {
            messageKey: 'engine.errors.equRedefinition',
            messageParams: { name: idToken.value },
          }
        )
      );
      return;
    }

    const exprTokens = this.collectUntilNewline();

    // Angle-bracket text macro: name EQU <...> or name TEXTEQU <...>
    if (
      (constantKind === 'equ' || constantKind === 'textequ') &&
      exprTokens.length >= 2 &&
      exprTokens[0].type === TokenType.LANGLE &&
      exprTokens[exprTokens.length - 1].type === TokenType.RANGLE
    ) {
      const inner = exprTokens.slice(1, -1);
      this.symbols.set(idToken.value.toLowerCase(), {
        name: idToken.value,
        kind: 'constant',
        address: 0,
        sourceLine: idToken.line,
        constantKind,
        textTokens: inner,
      });
      return;
    }

    // TEXTEQU %constExpr
    if (constantKind === 'textequ' && exprTokens[0]?.value === '%') {
      try {
        const expanded = this.expandTextTokens(exprTokens.slice(1));
        const evalResult = ExpressionEvaluator.evaluate(
          expanded.map((t) => t.value),
          this.symbols
        );
        const valStr = String(evalResult.value);
        this.symbols.set(idToken.value.toLowerCase(), {
          name: idToken.value,
          kind: 'constant',
          address: 0,
          value: evalResult.value,
          sourceLine: idToken.line,
          constantKind: 'textequ',
          textTokens: [
            {
              type: TokenType.NUMBER,
              value: valStr,
              numericValue: evalResult.value,
              line: idToken.line,
              column: idToken.column,
            },
          ],
        });
      } catch (err: any) {
        this.errors.push(
          ErrorEngine.create(idToken.line, `Error evaluating constant '${idToken.value}': ${err.message}`, undefined, undefined, {
            messageKey: 'engine.errors.evalConstant',
            messageParams: { name: idToken.value, detail: err?.message ?? String(err) },
            causeKey: err instanceof LocalizableError ? err.messageKey : undefined,
            causeParams: err instanceof LocalizableError ? err.messageParams : undefined,
          })
        );
      }
      return;
    }

    // TEXTEQU existingMacroName
    if (constantKind === 'textequ' && exprTokens.length === 1 && exprTokens[0].type === TokenType.IDENTIFIER) {
      const srcMacro = this.symbols.get(exprTokens[0].value.toLowerCase());
      if (srcMacro?.kind === 'constant' && srcMacro.textTokens) {
        this.symbols.set(idToken.value.toLowerCase(), {
          name: idToken.value,
          kind: 'constant',
          address: 0,
          value: srcMacro.value,
          sourceLine: idToken.line,
          constantKind: 'textequ',
          textTokens: [...srcMacro.textTokens],
        });
        return;
      }
    }

    // Standard numeric constant expression (= or EQU)
    try {
      const expanded = this.expandTextTokens(exprTokens);
      const evalResult = ExpressionEvaluator.evaluate(
        expanded.map((t) => t.value),
        this.symbols
      );
      this.symbols.set(idToken.value.toLowerCase(), {
        name: idToken.value,
        kind: 'constant',
        address: 0,
        value: evalResult.value,
        sourceLine: idToken.line,
        constantKind,
      });
    } catch (err: any) {
      this.errors.push(
        ErrorEngine.create(idToken.line, `Error evaluating constant '${idToken.value}': ${err.message}`, undefined, undefined, {
          messageKey: 'engine.errors.evalConstant',
          messageParams: { name: idToken.value, detail: err?.message ?? String(err) },
          causeKey: err instanceof LocalizableError ? err.messageKey : undefined,
          causeParams: err instanceof LocalizableError ? err.messageParams : undefined,
        })
      );
    }
  }

  private parseAlignDirective(): void {
    const alignTok = this.advance(); // consume ALIGN
    const rest = this.collectUntilNewline();
    let alignVal = 4;
    if (rest.length > 0) {
      try {
        alignVal = ExpressionEvaluator.evaluate(
          this.expandTextTokens(rest).map((t) => t.value),
          this.symbols
        ).value;
      } catch {
        alignVal = -1;
      }
    }
    if (![1, 2, 4, 8, 16].includes(alignVal)) {
      this.errors.push(
        ErrorEngine.create(
          alignTok.line,
          `Invalid ALIGN boundary '${rest.map((t) => t.value).join(' ')}' (must be 1, 2, 4, 8, or 16)`,
          undefined,
          undefined,
          {
            messageKey: 'engine.errors.invalidAlign',
            messageParams: { value: rest.map((t) => t.value).join(' ') || '?' },
          }
        )
      );
      return;
    }
    const rem = this.dataOffset % alignVal;
    if (rem !== 0) {
      this.dataOffset += alignVal - rem;
    }
  }

  private parseDataDeclaration(): void {
    this.syncLocationCounter();
    const firstTok = this.peek();

    // name LABEL <DATA_TYPE> (zero storage alias for current dataOffset)
    if (firstTok.type === TokenType.IDENTIFIER && this.checkNextValue('label')) {
      const labelTok = this.advance();
      this.advance(); // consume LABEL
      const typeTok = this.peek();
      if (typeTok.type !== TokenType.DATA_TYPE) {
        this.errors.push(
          ErrorEngine.create(
            labelTok.line,
            `Expected data type (BYTE, WORD, DWORD) for variable '${labelTok.value}', found '${typeTok.value}'`,
            undefined,
            undefined,
            {
              messageKey: 'engine.errors.expectedDataType',
              messageParams: { name: labelTok.value, found: typeTok.value },
            }
          )
        );
        this.consumeToEndOfLine();
        return;
      }
      this.advance();
      const dType = this.getDataType(typeTok.value);
      const isSigned = this.isSignedDataType(typeTok.value);
      this.symbols.set(labelTok.value.toLowerCase(), {
        name: labelTok.value,
        kind: 'variable',
        address: this.dataOffset,
        dataType: dType,
        isSigned,
        elementCount: 1,
        totalBytes: dType,
        sourceLine: labelTok.line,
      });
      this.consumeToEndOfLine();
      return;
    }

    let varNameToken: Token | null = null;
    if (firstTok.type === TokenType.IDENTIFIER) {
      varNameToken = this.advance();
    } else if (firstTok.type !== TokenType.DATA_TYPE) {
      this.advance();
      this.consumeToEndOfLine();
      return;
    }

    const typeToken = this.peek();
    const declLine = (varNameToken ?? typeToken).line;

    if (typeToken.type !== TokenType.DATA_TYPE) {
      if (varNameToken) {
        this.errors.push(
          ErrorEngine.create(
            declLine,
            `Expected data type (BYTE, WORD, DWORD) for variable '${varNameToken.value}', found '${typeToken.value}'`,
            undefined,
            undefined,
            {
              messageKey: 'engine.errors.expectedDataType',
              messageParams: { name: varNameToken.value, found: typeToken.value },
            }
          )
        );
      }
      this.consumeToEndOfLine();
      return;
    }

    this.advance(); // consume data type
    const typeKeyword = typeToken.value.toUpperCase();
    const dType = this.getDataType(typeToken.value);
    const isSigned = this.isSignedDataType(typeToken.value);
    const startAddress = this.dataOffset;

    // Collect logical initializer tokens (continuing across lines ending in ',')
    const rawInitTokens = this.collectDataInitializerLineTokens();
    const initTokens = this.expandTextTokens(rawInitTokens);

    const { elementCount, totalBytes } = this.parseDataInitializerList(
      initTokens,
      0,
      dType,
      isSigned,
      typeKeyword,
      declLine,
      false
    );

    if (varNameToken) {
      this.symbols.set(varNameToken.value.toLowerCase(), {
        name: varNameToken.value,
        kind: 'variable',
        address: startAddress,
        dataType: dType,
        isSigned,
        elementCount,
        totalBytes,
        sourceLine: varNameToken.line,
      });
    }
  }

  private collectDataInitializerLineTokens(): Token[] {
    const collected: Token[] = [];
    while (!this.isAtEnd()) {
      while (!this.isAtLineEnd()) {
        collected.push(this.advance());
      }
      this.consumeToEndOfLine();
      // Continue onto next line if the logical item list ended with a comma
      if (collected.length > 0 && collected[collected.length - 1].type === TokenType.COMMA) {
        while (!this.isAtEnd() && (this.check(TokenType.NEWLINE) || this.check(TokenType.COMMENT))) {
          this.advance();
        }
        continue;
      }
      break;
    }
    return collected;
  }

  private parseDataInitializerList(
    tokens: Token[],
    startIdx: number,
    dType: DataType,
    isSigned: boolean,
    typeKeyword: string,
    declLine: number,
    stopAtRParen: boolean
  ): { nextIdx: number; elementCount: number; totalBytes: number } {
    let idx = startIdx;
    let elementCount = 0;
    let totalBytes = 0;

    while (idx < tokens.length) {
      const tok = tokens[idx];
      if (stopAtRParen && tok.type === TokenType.RPAREN) {
        break;
      }
      if (tok.type === TokenType.COMMA) {
        idx++;
        continue;
      }

      // String literal: msg BYTE "Hello", 0
      if (tok.type === TokenType.STRING) {
        idx++;
        for (let i = 0; i < tok.value.length; i++) {
          this.initialData.set(this.dataOffset++, tok.value.charCodeAt(i));
          totalBytes++;
          elementCount++;
        }
        if (tokens[idx]?.type === TokenType.COMMA) idx++;
        continue;
      }

      // Nested or standard DUP operator: <count> DUP(...)
      const isCountToken =
        tok.type === TokenType.NUMBER ||
        (tok.type === TokenType.IDENTIFIER && this.symbols.has(tok.value.toLowerCase()));

      if (isCountToken && tokens[idx + 1]?.value.toLowerCase() === 'dup') {
        let count = 1;
        if (tok.type === TokenType.NUMBER) {
          count = tok.numericValue ?? 1;
        } else {
          count = this.symbols.get(tok.value.toLowerCase())?.value ?? 1;
        }
        idx += 2; // consume count & DUP

        if (tokens[idx]?.type !== TokenType.LPAREN) {
          this.errors.push(
            ErrorEngine.create(declLine, "Expected '(' after DUP", undefined, undefined, {
              messageKey: 'engine.errors.expectedDupOpenParen',
            })
          );
          return { nextIdx: tokens.length, elementCount, totalBytes };
        }
        idx++; // consume '('

        const patternStart = idx;
        const innerStartOffset = this.dataOffset;
        const firstPass = this.parseDataInitializerList(
          tokens,
          patternStart,
          dType,
          isSigned,
          typeKeyword,
          declLine,
          true
        );
        idx = firstPass.nextIdx;

        if (tokens[idx]?.type !== TokenType.RPAREN) {
          this.errors.push(
            ErrorEngine.create(declLine, "Expected ')' after DUP value", undefined, undefined, {
              messageKey: 'engine.errors.expectedDupCloseParen',
            })
          );
          return { nextIdx: tokens.length, elementCount, totalBytes };
        }
        idx++; // consume ')'

        count = Math.max(0, Math.min(65536, count));
        if (count === 0) {
          // Rewind firstPass bytes when DUP count is 0
          for (let a = innerStartOffset; a < this.dataOffset; a++) {
            this.initialData.delete(a);
          }
          this.dataOffset = innerStartOffset;
        } else {
          const patternLen = firstPass.totalBytes;
          const patternBytes: number[] = [];
          for (let b = 0; b < patternLen; b++) {
            patternBytes.push(this.initialData.get(innerStartOffset + b) ?? 0);
          }
          elementCount += firstPass.elementCount;
          totalBytes += patternLen;

          for (let rep = 1; rep < count; rep++) {
            for (let b = 0; b < patternLen; b++) {
              this.initialData.set(this.dataOffset++, patternBytes[b]);
            }
            elementCount += firstPass.elementCount;
            totalBytes += patternLen;
          }
        }

        if (tokens[idx]?.type === TokenType.COMMA) idx++;
        continue;
      }

      // Uninitialized '?': val DWORD ?
      if (tok.value === '?') {
        idx++;
        this.writeTypeBytes(0, dType);
        totalBytes += dType;
        elementCount++;
        if (tokens[idx]?.type === TokenType.COMMA) idx++;
        continue;
      }

      // Constant expression initializer
      const exprTokens: Token[] = [];
      let parenDepth = 0;
      while (idx < tokens.length) {
        const cur = tokens[idx];
        if (cur.type === TokenType.LPAREN) parenDepth++;
        else if (cur.type === TokenType.RPAREN) {
          if (stopAtRParen && parenDepth === 0) break;
          if (parenDepth > 0) parenDepth--;
        } else if (cur.type === TokenType.COMMA && parenDepth === 0) {
          break;
        }
        exprTokens.push(cur);
        idx++;
      }

      if (exprTokens.length > 0) {
        try {
          const evalRes = ExpressionEvaluator.evaluate(
            exprTokens.map((t) => t.value),
            this.symbols
          );
          if (!this.isInitializerInRange(evalRes.value, dType, isSigned)) {
            const bounds = this.getInitializerBounds(dType, isSigned);
            this.errors.push(
              ErrorEngine.create(
                declLine,
                `Initializer value ${evalRes.value} is out of range for ${typeKeyword} (${bounds.min}..${bounds.max})`,
                undefined,
                undefined,
                {
                  messageKey: 'engine.errors.initializerOutOfRange',
                  messageParams: {
                    value: evalRes.value,
                    type: typeKeyword,
                    min: bounds.min,
                    max: bounds.max,
                  },
                }
              )
            );
          } else {
            this.writeTypeBytes(evalRes.value, dType);
          }
          totalBytes += dType;
          elementCount++;
        } catch (err: any) {
          const initExpr = exprTokens.map((t) => t.value).join(' ');
          this.errors.push(
            ErrorEngine.create(
              declLine,
              `Error evaluating initializer '${initExpr}': ${err.message}`,
              undefined,
              undefined,
              {
                messageKey: 'engine.errors.evalInitializer',
                messageParams: { expr: initExpr, detail: err?.message ?? String(err) },
                causeKey: err instanceof LocalizableError ? err.messageKey : undefined,
                causeParams: err instanceof LocalizableError ? err.messageParams : undefined,
              }
            )
          );
        }
        if (tokens[idx]?.type === TokenType.COMMA) idx++;
        continue;
      }

      idx++;
    }

    return { nextIdx: idx, elementCount, totalBytes };
  }

  private isSignedDataType(name: string): boolean {
    const n = name.toLowerCase();
    return n === 'sbyte' || n === 'sword' || n === 'sdword';
  }

  private getInitializerBounds(size: DataType, isSigned: boolean): { min: number; max: number } {
    if (size === DataType.BYTE) {
      return isSigned ? { min: -128, max: 127 } : { min: -128, max: 255 };
    }
    if (size === DataType.WORD) {
      return isSigned ? { min: -32768, max: 32767 } : { min: -32768, max: 65535 };
    }
    return isSigned ? { min: -2147483648, max: 2147483647 } : { min: -2147483648, max: 4294967295 };
  }

  private isInitializerInRange(val: number, size: DataType, isSigned: boolean): boolean {
    const { min, max } = this.getInitializerBounds(size, isSigned);
    return val >= min && val <= max;
  }

  private writeTypeBytes(val: number, size: DataType): void {
    let unsignedVal = val >>> 0;
    for (let i = 0; i < size; i++) {
      this.initialData.set(this.dataOffset++, unsignedVal & 0xff);
      unsignedVal >>= 8;
    }
  }

  private parseOperand(tokens: Token[], line: number): Operand {
    if (tokens.length === 0) {
      throw new LocalizableError(`Line ${line}: Empty operand`, {
        messageKey: 'engine.errors.emptyOperand',
        messageParams: { line },
      });
    }

    // 1. Single Register: eax, al, esi...
    if (tokens.length === 1 && tokens[0].type === TokenType.REGISTER) {
      const reg = tokens[0].value.toLowerCase();
      const size = this.getRegisterSize(reg);
      return { kind: 'register', register: reg, size };
    }

    // 2. Immediate number: 42, 0FFh
    if (tokens.length === 1 && tokens[0].type === TokenType.NUMBER) {
      return { kind: 'immediate', immediate: tokens[0].numericValue ?? 0 };
    }

    // 3. String literal operand: 'A'
    if (tokens.length === 1 && tokens[0].type === TokenType.STRING && tokens[0].value.length === 1) {
      return { kind: 'immediate', immediate: tokens[0].value.charCodeAt(0) };
    }

    // 4. OFFSET varName
    if (tokens.length === 2 && tokens[0].value.toLowerCase() === 'offset') {
      const symName = tokens[1].value.toLowerCase();
      const sym = this.symbols.get(symName);
      if (!sym) {
        const closest = ErrorEngine.findClosestMatch(symName, Array.from(this.symbols.keys()));
        const suggestion = closest ? `Did you mean '${closest}'?` : undefined;
        throw new LocalizableError(`Undefined variable '${tokens[1].value}' in OFFSET. ${suggestion ?? ''}`, {
          messageKey: 'engine.errors.undefinedVarOffset',
          messageParams: { name: tokens[1].value },
          suggestionKey: closest ? 'engine.suggestions.didYouMean' : undefined,
          suggestionParams: closest ? { candidate: closest } : undefined,
        });
      }
      return { kind: 'immediate', immediate: sym.address };
    }

    // 5. PTR Prefix Extraction: e.g. BYTE PTR [esi], WORD PTR var1, or [BYTE PTR esi]
    let ptrSize: 1 | 2 | 4 | undefined;
    let remainingTokens = tokens;

    if (tokens.length >= 3 && tokens[1].value.toLowerCase() === 'ptr') {
      ptrSize = this.resolvePtrSize(tokens[0], line);
      remainingTokens = tokens.slice(2);
    }

    if (
      remainingTokens[0]?.type === TokenType.LBRACKET &&
      remainingTokens.length >= 4 &&
      remainingTokens[2].value.toLowerCase() === 'ptr'
    ) {
      if (ptrSize !== undefined) {
        throw new LocalizableError(`Line ${line}: Duplicate PTR size specifier in memory operand`, {
          messageKey: 'engine.errors.duplicatePtr',
          messageParams: { line },
        });
      }
      ptrSize = this.resolvePtrSize(remainingTokens[1], line);
      remainingTokens = [remainingTokens[0], ...remainingTokens.slice(3)];
    }

    // 6. Memory Operand Detection
    const isMemoryOperand =
      ptrSize !== undefined ||
      remainingTokens.some((t) => t.type === TokenType.LBRACKET || t.type === TokenType.RBRACKET) ||
      remainingTokens.some((t, idx) => {
        if (t.type !== TokenType.IDENTIFIER) return false;
        const sym = this.symbols.get(t.value.toLowerCase());
        if (!sym || sym.kind !== 'variable') return false;
        const prev = idx > 0 ? remainingTokens[idx - 1].value.toLowerCase() : '';
        return !['offset', 'type', 'lengthof', 'sizeof'].includes(prev);
      });

    if (isMemoryOperand) {
      return this.parseMemoryOperand(remainingTokens, ptrSize, line);
    }

    // 7. Label reference for JMP / CALL (excluding constants)
    if (tokens.length === 1 && (tokens[0].type === TokenType.IDENTIFIER || tokens[0].type === TokenType.INSTRUCTION)) {
      const labelName = tokens[0].value.toLowerCase();
      const sym = this.symbols.get(labelName);
      if (!sym || sym.kind !== 'constant') {
        return {
          kind: 'label',
          symbolRef: labelName,
          rawText: tokens[0].value,
        };
      }
    }

    // 8. Fallback: Constant expression evaluation
    try {
      const evalRes = ExpressionEvaluator.evaluate(
        tokens.map((t) => t.value),
        this.symbols
      );
      return { kind: 'immediate', immediate: evalRes.value };
    } catch (err: any) {
      if (err instanceof LocalizableError && err.messageKey) {
        throw err;
      }
      const syntax = tokens.map((t) => t.value).join(' ');
      throw new LocalizableError(`Line ${line}: Invalid operand syntax: '${syntax}'`, {
        messageKey: 'engine.errors.invalidOperandSyntax',
        messageParams: { line, syntax },
      });
    }
  }

  private resolvePtrSize(tok: Token, line: number): 1 | 2 | 4 {
    const sizeWord = tok.value.toLowerCase();
    if (sizeWord === 'byte' || sizeWord === 'sbyte') return 1;
    if (sizeWord === 'word' || sizeWord === 'sword') return 2;
    if (sizeWord === 'dword' || sizeWord === 'sdword' || sizeWord === 'real4') return 4;
    throw new LocalizableError(
      `Line ${line}: Invalid size specifier '${tok.value}' before PTR (expected BYTE, WORD, or DWORD)`,
      {
        messageKey: 'engine.errors.invalidPtrSize',
        messageParams: { line, spec: tok.value },
      }
    );
  }

  private normalizeMemoryBrackets(tokens: Token[], line: number): Token[] {
    let bracketDepth = 0;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.type === TokenType.LBRACKET) {
        if (tokens[i + 1]?.type === TokenType.RBRACKET) {
          throw new LocalizableError(`Line ${line}: Empty memory brackets '[]'`, {
            messageKey: 'engine.errors.emptyBrackets',
            messageParams: { line },
          });
        }
        bracketDepth++;
      } else if (t.type === TokenType.RBRACKET) {
        bracketDepth--;
        if (bracketDepth < 0) {
          throw new LocalizableError(`Line ${line}: Unmatched ']' in memory operand`, {
            messageKey: 'engine.errors.unmatchedCloseBracket',
            messageParams: { line },
          });
        }
      }
    }
    if (bracketDepth !== 0) {
      throw new LocalizableError(`Line ${line}: Unclosed '[' in memory operand`, {
        messageKey: 'engine.errors.unclosedOpenBracket',
        messageParams: { line },
      });
    }

    const normalized: Token[] = [];
    const lbracketPrevTypes = new Set([
      TokenType.IDENTIFIER,
      TokenType.NUMBER,
      TokenType.REGISTER,
      TokenType.RBRACKET,
      TokenType.RPAREN,
    ]);
    const rbracketNextTypes = new Set([
      TokenType.IDENTIFIER,
      TokenType.NUMBER,
      TokenType.REGISTER,
      TokenType.OPERATOR,
      TokenType.LPAREN,
    ]);

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok.type === TokenType.LBRACKET) {
        const prev = i > 0 ? tokens[i - 1] : undefined;
        if (prev && lbracketPrevTypes.has(prev.type)) {
          normalized.push({ type: TokenType.PLUS, value: '+', line: tok.line, column: tok.column });
        }
        continue;
      }
      if (tok.type === TokenType.RBRACKET) {
        const next = i + 1 < tokens.length ? tokens[i + 1] : undefined;
        if (next && rbracketNextTypes.has(next.type)) {
          normalized.push({ type: TokenType.PLUS, value: '+', line: tok.line, column: tok.column });
        }
        continue;
      }
      normalized.push(tok);
    }

    return normalized;
  }

  private splitAdditiveTerms(tokens: Token[], line: number): Array<{ sign: 1 | -1; tokens: Token[] }> {
    const terms: Array<{ sign: 1 | -1; tokens: Token[] }> = [];
    let currentSign: 1 | -1 = 1;
    let currentTokens: Token[] = [];
    let parenDepth = 0;

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok.type === TokenType.LPAREN) {
        parenDepth++;
        currentTokens.push(tok);
        continue;
      }
      if (tok.type === TokenType.RPAREN) {
        parenDepth--;
        if (parenDepth < 0) {
          throw new LocalizableError(`Line ${line}: Unmatched ')' in memory operand`, {
            messageKey: 'engine.errors.unmatchedCloseParen',
            messageParams: { line },
          });
        }
        currentTokens.push(tok);
        continue;
      }

      if (parenDepth === 0 && (tok.type === TokenType.PLUS || tok.type === TokenType.MINUS)) {
        const lastTok = currentTokens.length > 0 ? currentTokens[currentTokens.length - 1] : undefined;
        const isUnary =
          !lastTok ||
          lastTok.type === TokenType.STAR ||
          lastTok.type === TokenType.SLASH ||
          lastTok.type === TokenType.OPERATOR ||
          lastTok.type === TokenType.PLUS ||
          lastTok.type === TokenType.MINUS;

        if (!isUnary) {
          terms.push({ sign: currentSign, tokens: currentTokens });
          currentTokens = [];
          currentSign = tok.type === TokenType.PLUS ? 1 : -1;
          continue;
        }
      }

      currentTokens.push(tok);
    }

    if (parenDepth !== 0) {
      throw new LocalizableError(`Line ${line}: Unclosed '(' in memory operand`, {
        messageKey: 'engine.errors.unclosedOpenParen',
        messageParams: { line },
      });
    }
    if (currentTokens.length === 0) {
      throw new LocalizableError(`Line ${line}: Incomplete expression in memory operand`, {
        messageKey: 'engine.errors.incompleteMemExpr',
        messageParams: { line },
      });
    }
    terms.push({ sign: currentSign, tokens: currentTokens });
    return terms;
  }

  private evaluateMemoryConstantTokens(tokens: Token[], line: number): {
    value: number;
    symbolRef?: string;
    varSize?: 1 | 2 | 4;
  } {
    let symbolRef: string | undefined;
    let varSize: 1 | 2 | 4 | undefined;

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok.type === TokenType.IDENTIFIER) {
        const sym = this.symbols.get(tok.value.toLowerCase());
        if (!sym) {
          throw new LocalizableError(`Line ${line}: Undefined symbol '${tok.value}' in memory operand`, {
            messageKey: 'engine.errors.undefinedMemSymbol',
            messageParams: { line, symbol: tok.value },
          });
        }
        if (sym.kind === 'variable') {
          const prevLower = i > 0 ? tokens[i - 1].value.toLowerCase() : '';
          if (!['type', 'lengthof', 'sizeof', 'offset'].includes(prevLower)) {
            symbolRef = sym.name;
            varSize = sym.dataType as 1 | 2 | 4 | undefined;
          }
        }
      }
    }

    try {
      const evalRes = ExpressionEvaluator.evaluate(
        tokens.map((t) => t.value),
        this.symbols
      );
      return { value: evalRes.value, symbolRef, varSize };
    } catch (err: any) {
      throw new LocalizableError(`Line ${line}: Invalid expression in memory operand: ${err.message}`, {
        messageKey: 'engine.errors.invalidMemExpr',
        messageParams: { line, detail: err?.message ?? String(err) },
        causeKey: err instanceof LocalizableError ? err.messageKey : undefined,
        causeParams: err instanceof LocalizableError ? err.messageParams : undefined,
      });
    }
  }

  private parseMemoryOperand(tokens: Token[], ptrSize: 1 | 2 | 4 | undefined, line: number): Operand {
    const normalized = this.normalizeMemoryBrackets(tokens, line);
    const terms = this.splitAdditiveTerms(normalized, line);

    const unscaledRegs: string[] = [];
    const scaledRegs: Array<{ reg: string; scale: 2 | 4 | 8 }> = [];
    let displacement = 0;
    let symbolRef: string | undefined;
    let varSize: 1 | 2 | 4 | undefined;

    for (const term of terms) {
      const regTokens = term.tokens.filter((t) => t.type === TokenType.REGISTER);

      if (regTokens.length > 0) {
        if (regTokens.length > 1) {
          throw new LocalizableError(`Line ${line}: Cannot multiply multiple registers in memory operand`, {
            messageKey: 'engine.errors.mulMultipleRegs',
            messageParams: { line },
          });
        }
        const regName = regTokens[0].value.toLowerCase();
        if (term.sign === -1 || term.tokens[0]?.type === TokenType.MINUS) {
          throw new LocalizableError(`Line ${line}: Cannot subtract register '${regName}' in memory address`, {
            messageKey: 'engine.errors.subtractReg',
            messageParams: { line, reg: regName },
          });
        }

        const trimmedTokens =
          term.tokens[0]?.type === TokenType.PLUS ? term.tokens.slice(1) : term.tokens;

        if (trimmedTokens.length === 1 && trimmedTokens[0].type === TokenType.REGISTER) {
          unscaledRegs.push(regName);
          continue;
        }

        let starIdx = -1;
        let depth = 0;
        for (let k = 0; k < trimmedTokens.length; k++) {
          if (trimmedTokens[k].type === TokenType.LPAREN) depth++;
          else if (trimmedTokens[k].type === TokenType.RPAREN) depth--;
          else if (depth === 0 && trimmedTokens[k].type === TokenType.STAR) {
            if (starIdx !== -1) {
              throw new LocalizableError(`Line ${line}: Invalid register scaling expression in memory operand`, {
                messageKey: 'engine.errors.invalidRegScaleExpr',
                messageParams: { line },
              });
            }
            starIdx = k;
          }
        }

        if (starIdx === -1) {
          throw new LocalizableError(`Line ${line}: Invalid register expression in memory operand`, {
            messageKey: 'engine.errors.invalidRegExpr',
            messageParams: { line },
          });
        }

        const left = trimmedTokens.slice(0, starIdx);
        const right = trimmedTokens.slice(starIdx + 1);
        let scaleTokens: Token[];

        if (left.length === 1 && left[0].type === TokenType.REGISTER && right.length > 0) {
          scaleTokens = right;
        } else if (right.length === 1 && right[0].type === TokenType.REGISTER && left.length > 0) {
          scaleTokens = left;
        } else {
          throw new LocalizableError(`Line ${line}: Invalid register scaling syntax for '${regName}' in memory operand`, {
            messageKey: 'engine.errors.invalidRegScaleSyntax',
            messageParams: { line, reg: regName },
          });
        }

        const { value: scaleVal } = this.evaluateMemoryConstantTokens(scaleTokens, line);
        if (scaleVal !== 1 && scaleVal !== 2 && scaleVal !== 4 && scaleVal !== 8) {
          throw new LocalizableError(
            `Line ${line}: Invalid index scale factor '${scaleVal}' for register '${regName}' (must be 1, 2, 4, or 8)`,
            {
              messageKey: 'engine.errors.invalidScaleFactor',
              messageParams: { line, scale: scaleVal, reg: regName },
            }
          );
        }

        if (scaleVal === 1) {
          unscaledRegs.push(regName);
        } else {
          scaledRegs.push({ reg: regName, scale: scaleVal });
        }
        continue;
      }

      // Displacement term
      const evaluated = this.evaluateMemoryConstantTokens(term.tokens, line);
      displacement += term.sign * evaluated.value;
      if (evaluated.symbolRef !== undefined) {
        symbolRef = evaluated.symbolRef;
      }
      if (evaluated.varSize !== undefined) {
        varSize = evaluated.varSize;
      }
    }

    if (scaledRegs.length > 1) {
      throw new LocalizableError(`Line ${line}: Only one register can have a scale multiplier in a memory operand`, {
        messageKey: 'engine.errors.multipleScaledRegs',
        messageParams: { line },
      });
    }
    if (unscaledRegs.length + scaledRegs.length > 2) {
      throw new LocalizableError(
        `Line ${line}: Too many registers in memory operand (maximum 1 base + 1 index register)`,
        {
          messageKey: 'engine.errors.tooManyMemRegs',
          messageParams: { line },
        }
      );
    }

    let baseReg: string | undefined;
    let indexReg: string | undefined;
    let scale: 1 | 2 | 4 | 8 = 1;

    if (scaledRegs.length === 1) {
      indexReg = scaledRegs[0].reg;
      scale = scaledRegs[0].scale;
      baseReg = unscaledRegs[0];
    } else {
      baseReg = unscaledRegs[0];
      indexReg = unscaledRegs[1];
      scale = 1;
    }

    return {
      kind: 'memory',
      baseReg,
      indexReg,
      scale,
      displacement: displacement >>> 0,
      symbolRef,
      size: ptrSize ?? varSize,
      ptrSize,
    };
  }

  private validateInstruction(mnemonic: string, operands: Operand[], line: number): void {
    const m = mnemonic.toLowerCase();

    // 0-operand instructions
    const noOpInstrs = [
      'ret', 'pushad', 'popad', 'pushfd', 'popfd',
      'clc', 'stc', 'cmc', 'lahf', 'sahf',
      'cbw', 'cwd', 'cdq', 'exit', 'crlf', 'clrscr', 'dumpregs', 'waitmsg',
    ];
    if (noOpInstrs.includes(m)) {
      if (operands.length > 0) {
        this.errors.push(
          ErrorEngine.create(line, `'${m.toUpperCase()}' does not take any operands.`, undefined, undefined, {
            messageKey: 'engine.errors.noOperandsAllowed',
            messageParams: { mnemonic: m.toUpperCase() },
          })
        );
      }
      return;
    }

    // 1-operand instructions
    const oneOpInstrs = [
      'inc', 'dec', 'neg', 'not', 'push', 'pop', 'mul', 'div', 'idiv',
      'call', 'jmp',
      'jz', 'je', 'jnz', 'jne', 'jc', 'jnc', 'js', 'jns', 'jo', 'jno',
      'jp', 'jpe', 'jnp', 'jpo', 'jcxz', 'jecxz',
      'ja', 'jnbe', 'jae', 'jnb', 'jb', 'jnae', 'jbe', 'jna',
      'jg', 'jnle', 'jge', 'jnl', 'jl', 'jnge', 'jle', 'jng',
      'loop', 'loope', 'loopz', 'loopne', 'loopnz',
    ];
    if (oneOpInstrs.includes(m)) {
      if (operands.length !== 1) {
        this.errors.push(
          ErrorEngine.create(line, `Expected 1 operand for '${m.toUpperCase()}', found ${operands.length}.`, undefined, undefined, {
            messageKey: 'engine.errors.expectedOneOperand',
            messageParams: { mnemonic: m.toUpperCase(), count: operands.length },
          })
        );
        return;
      }
    }

    // 2-operand instructions
    const twoOpInstrs = [
      'mov', 'movzx', 'movsx', 'xchg', 'lea', 'add', 'sub', 'adc', 'sbb', 'cmp',
      'and', 'or', 'xor', 'test', 'shl', 'shr', 'sal', 'sar', 'rol', 'ror', 'rcl', 'rcr'
    ];
    if (twoOpInstrs.includes(m)) {
      if (operands.length !== 2) {
        this.errors.push(
          ErrorEngine.create(line, `Expected 2 operands for '${m.toUpperCase()}', found ${operands.length}.`, undefined, undefined, {
            messageKey: 'engine.errors.expectedTwoOperands',
            messageParams: { mnemonic: m.toUpperCase(), count: operands.length },
          })
        );
        return;
      }
    }

    // 3-operand double-precision shift instructions (SHLD, SHRD)
    if (m === 'shld' || m === 'shrd') {
      if (operands.length !== 3) {
        this.errors.push(
          ErrorEngine.create(line, `Expected 3 operands for '${m.toUpperCase()}', found ${operands.length}.`, undefined, undefined, {
            messageKey: 'engine.errors.shldShrdOperands',
            messageParams: { mnemonic: m.toUpperCase(), count: operands.length },
          })
        );
        return;
      }
    }

    // IMUL can be 1, 2, or 3 operands
    if (m === 'imul') {
      if (operands.length < 1 || operands.length > 3) {
        this.errors.push(
          ErrorEngine.create(line, `Expected 1, 2, or 3 operands for 'IMUL', found ${operands.length}.`, undefined, undefined, {
            messageKey: 'engine.errors.expectedImulOperands',
            messageParams: { count: operands.length },
          })
        );
        return;
      }
    }

    // Reject unresolved symbol / un-prefixed hex / C-style 0x literals on non-branch instructions
    const branchInstrs = new Set([
      'call', 'jmp',
      'jz', 'je', 'jnz', 'jne', 'jc', 'jnc', 'js', 'jns', 'jo', 'jno',
      'jp', 'jpe', 'jnp', 'jpo', 'jcxz', 'jecxz',
      'ja', 'jnbe', 'jae', 'jnb', 'jb', 'jnae', 'jbe', 'jna',
      'jg', 'jnle', 'jge', 'jnl', 'jl', 'jnge', 'jle', 'jng',
      'loop', 'loope', 'loopz', 'loopne', 'loopnz',
    ]);
    if (!branchInstrs.has(m)) {
      for (const op of operands) {
        if (op.kind === 'label') {
          const tokStr = op.rawText ?? op.symbolRef ?? '';
          if (/^0x[0-9a-f]+$/i.test(tokStr)) {
            const masmHex = /^[a-f]/i.test(tokStr.slice(2)) ? `0${tokStr.slice(2)}h` : `${tokStr.slice(2)}h`;
            this.errors.push(
              ErrorEngine.create(
                line,
                `C-style hex literal '${tokStr}' is not valid MASM syntax (use '${masmHex}').`,
                `Replace '${tokStr}' with '${masmHex}'.`,
                undefined,
                {
                  messageKey: 'engine.errors.cStyleHexForbidden',
                  messageParams: { token: tokStr, masmHex },
                  suggestionKey: 'engine.suggestions.useMasmHex',
                  suggestionParams: { token: tokStr, masmHex },
                }
              )
            );
            return;
          }
          if (/^[a-f][0-9a-f]*h$/i.test(tokStr)) {
            const fixed = `0${tokStr}`;
            this.errors.push(
              ErrorEngine.create(
                line,
                `Hex literal '${tokStr}' starting with a letter must begin with '0' (use '${fixed}').`,
                `Change '${tokStr}' to '${fixed}'.`,
                undefined,
                {
                  messageKey: 'engine.errors.hexMissingLeadingZero',
                  messageParams: { token: tokStr, fixed },
                  suggestionKey: 'engine.suggestions.addLeadingZero',
                  suggestionParams: { token: tokStr, fixed },
                }
              )
            );
            return;
          }
          const closest = ErrorEngine.findClosestMatch(tokStr.toLowerCase(), Array.from(this.symbols.keys()));
          const sug = closest ? `Did you mean '${closest}'?` : undefined;
          this.errors.push(
            ErrorEngine.create(line, `Undefined symbol '${tokStr}'.`, sug, undefined, {
              messageKey: 'engine.errors.undefinedSymbol',
              messageParams: { symbol: tokStr },
              suggestionKey: closest ? 'engine.suggestions.didYouMean' : undefined,
              suggestionParams: closest ? { candidate: closest } : undefined,
            })
          );
          return;
        }
      }
    }

    // Disallow immediate destinations
    const writeDestInstrs = [
      'mov', 'movzx', 'movsx', 'add', 'sub', 'adc', 'sbb', 'inc', 'dec', 'neg', 'not',
      'pop', 'shl', 'shr', 'sal', 'sar', 'rol', 'ror', 'rcl', 'rcr', 'shld', 'shrd', 'and', 'or', 'xor'
    ];
    if (writeDestInstrs.includes(m) && operands.length >= 1 && operands[0].kind === 'immediate') {
      this.errors.push(
        ErrorEngine.create(line, `Cannot use immediate constant as destination in '${m.toUpperCase()}'.`, undefined, undefined, {
          messageKey: 'engine.errors.immediateDest',
          messageParams: { mnemonic: m.toUpperCase() },
        })
      );
    }

    // XCHG cannot use immediate operands
    if (m === 'xchg') {
      if (operands.some((op) => op.kind === 'immediate')) {
        this.errors.push(
          ErrorEngine.create(line, 'XCHG instruction cannot accept an immediate constant.', undefined, undefined, {
            messageKey: 'engine.errors.xchgImmediate',
          })
        );
      }
      if (operands[0]?.kind === 'memory' && operands[1]?.kind === 'memory') {
        this.errors.push(
          ErrorEngine.create(line, 'XCHG cannot exchange two memory operands directly.', undefined, undefined, {
            messageKey: 'engine.errors.xchgMemToMem',
          })
        );
      }
    }

    // LEA: destination must be register, source must be memory
    if (m === 'lea') {
      if (operands[0]?.kind !== 'register') {
        this.errors.push(
          ErrorEngine.create(line, 'LEA destination must be a general-purpose register.', undefined, undefined, {
            messageKey: 'engine.errors.leaDestNotReg',
          })
        );
      }
      if (operands[1]?.kind !== 'memory') {
        this.errors.push(
          ErrorEngine.create(line, 'LEA source operand must be a memory reference.', undefined, undefined, {
            messageKey: 'engine.errors.leaSrcNotMem',
          })
        );
      }
    }

    // Memory to memory check
    if (['mov', 'add', 'sub', 'adc', 'sbb', 'cmp', 'and', 'or', 'xor', 'test'].includes(m)) {
      if (operands.length === 2 && operands[0].kind === 'memory' && operands[1].kind === 'memory') {
        this.errors.push(
          ErrorEngine.create(
            line,
            `x86 architecture cannot perform memory-to-memory '${m.toUpperCase()}'.`,
            `Load the source into a register first: e.g. 'mov eax, source' then '${m} dest, eax'.`,
            undefined,
            {
              messageKey: 'engine.errors.memToMem',
              messageParams: { mnemonic: m.toUpperCase() },
              suggestionKey: 'engine.suggestions.memToMem',
              suggestionParams: { mnemonic: m },
            }
          )
        );
      }
    }

    // Operand size inference for untyped memory operands
    if (['mov', 'xchg', 'add', 'sub', 'adc', 'sbb', 'cmp', 'and', 'or', 'xor', 'test'].includes(m)) {
      if (operands[0]?.kind === 'memory' && operands[0].size === undefined && operands[1]?.kind === 'register' && operands[1].size !== undefined) {
        operands[0].size = operands[1].size;
      }
      if (operands[1]?.kind === 'memory' && operands[1].size === undefined && operands[0]?.kind === 'register' && operands[0].size !== undefined) {
        operands[1].size = operands[0].size;
      }
    } else if (m === 'imul' && (operands.length === 2 || operands.length === 3)) {
      if (operands[1]?.kind === 'memory' && operands[1].size === undefined && operands[0]?.kind === 'register' && operands[0].size !== undefined) {
        operands[1].size = operands[0].size;
      }
    } else if (m === 'movzx' || m === 'movsx') {
      if (operands[1]?.kind === 'immediate') {
        this.errors.push(
          ErrorEngine.create(line, `${m.toUpperCase()} source operand cannot be an immediate constant.`, undefined, undefined, {
            messageKey: 'engine.errors.movxSrcImmediate',
            messageParams: { mnemonic: m.toUpperCase() },
          })
        );
      } else if (operands[1]?.kind === 'memory' && operands[1].size === undefined) {
        if (operands[0]?.size === 2) {
          operands[1].size = 1;
        } else {
          this.errors.push(
            ErrorEngine.create(
              line,
              `Ambiguous memory operand size in '${m.toUpperCase()}': specify 'BYTE PTR' or 'WORD PTR'.`,
              undefined,
              undefined,
              {
                messageKey: 'engine.errors.movxAmbiguousMemSize',
                messageParams: { mnemonic: m.toUpperCase() },
              }
            )
          );
          return;
        }
      }
    } else if (m === 'lea') {
      if (operands[1]?.kind === 'memory' && operands[1].size === undefined) {
        operands[1].size = 4;
      }
    } else if (m === 'push' || m === 'pop') {
      if (operands[0]?.kind === 'memory' && operands[0].size === undefined) {
        operands[0].size = 4;
      }
      if (operands[0]?.size === 1) {
        this.errors.push(
          ErrorEngine.create(
            line,
            `'${m.toUpperCase()}' cannot operate on an 8-bit operand in x86 assembly.`,
            undefined,
            undefined,
            {
              messageKey: 'engine.errors.pushPop8Bit',
              messageParams: { mnemonic: m.toUpperCase() },
            }
          )
        );
      }
    } else if (['mul', 'div', 'idiv'].includes(m)) {
      if (operands[0]?.kind === 'immediate') {
        this.errors.push(
          ErrorEngine.create(
            line,
            `'${m.toUpperCase()}' cannot take an immediate constant directly; use a register or memory operand.`,
            undefined,
            undefined,
            {
              messageKey: 'engine.errors.mulDivImmediate',
              messageParams: { mnemonic: m.toUpperCase() },
            }
          )
        );
      }
    } else if (['shl', 'shr', 'sal', 'sar', 'rol', 'ror', 'rcl', 'rcr'].includes(m)) {
      const countOp = operands[1];
      const isValidCl = countOp?.kind === 'register' && countOp.register?.toLowerCase() === 'cl';
      const isValidImm8 =
        countOp?.kind === 'immediate' &&
        countOp.immediate !== undefined &&
        countOp.immediate >= 0 &&
        countOp.immediate <= 255;
      if (!isValidCl && !isValidImm8) {
        this.errors.push(
          ErrorEngine.create(
            line,
            `Shift/rotate count in '${m.toUpperCase()}' must be 'CL' or an 8-bit immediate (0–255).`,
            undefined,
            undefined,
            {
              messageKey: 'engine.errors.invalidShiftCount',
              messageParams: { mnemonic: m.toUpperCase() },
            }
          )
        );
      }
    } else if (m === 'shld' || m === 'shrd') {
      if (operands[0]?.kind === 'memory' && operands[0].size === undefined && operands[1]?.kind === 'register' && operands[1].size !== undefined) {
        operands[0].size = operands[1].size;
      }
      if (operands[1]?.kind !== 'register') {
        this.errors.push(
          ErrorEngine.create(
            line,
            `Second operand of '${m.toUpperCase()}' must be a 16-bit or 32-bit register.`,
            undefined,
            undefined,
            {
              messageKey: 'engine.errors.shldShrdSrcNotReg',
              messageParams: { mnemonic: m.toUpperCase() },
            }
          )
        );
      } else if (operands[0]?.size === 1 || operands[1]?.size === 1) {
        this.errors.push(
          ErrorEngine.create(
            line,
            `'${m.toUpperCase()}' only supports 16-bit or 32-bit operands (8-bit operands are invalid).`,
            undefined,
            undefined,
            {
              messageKey: 'engine.errors.shldShrd8Bit',
              messageParams: { mnemonic: m.toUpperCase() },
            }
          )
        );
      } else if (operands[0]?.size && operands[1]?.size && operands[0].size !== operands[1].size) {
        this.errors.push(
          ErrorEngine.create(
            line,
            `Operand size mismatch in '${m.toUpperCase()}': destination is ${operands[0].size * 8}-bit, but source is ${operands[1].size * 8}-bit.`,
            undefined,
            undefined,
            {
              messageKey: 'engine.errors.sizeMismatch',
              messageParams: {
                mnemonic: m.toUpperCase(),
                destBits: operands[0].size * 8,
                srcBits: operands[1].size * 8,
              },
            }
          )
        );
      }
      const countOp = operands[2];
      const isValidCl = countOp?.kind === 'register' && countOp.register?.toLowerCase() === 'cl';
      const isValidImm8 =
        countOp?.kind === 'immediate' &&
        countOp.immediate !== undefined &&
        countOp.immediate >= 0 &&
        countOp.immediate <= 255;
      if (!isValidCl && !isValidImm8) {
        this.errors.push(
          ErrorEngine.create(
            line,
            `Shift/rotate count in '${m.toUpperCase()}' must be 'CL' or an 8-bit immediate (0–255).`,
            undefined,
            undefined,
            {
              messageKey: 'engine.errors.invalidShiftCount',
              messageParams: { mnemonic: m.toUpperCase() },
            }
          )
        );
      }
    }

    // Reject any remaining unresolved memory operand sizes
    for (const op of operands) {
      if (op.kind === 'memory' && op.size === undefined) {
        this.errors.push(
          ErrorEngine.create(
            line,
            `Instruction operand must have size in '${m.toUpperCase()}' (memory operand has no inferred size).`,
            `Specify 'BYTE PTR', 'WORD PTR', or 'DWORD PTR' before the memory operand.`,
            undefined,
            {
              messageKey: 'engine.errors.unresolvedMemSize',
              messageParams: { mnemonic: m.toUpperCase() },
              suggestionKey: 'engine.suggestions.specifyPtrSize',
            }
          )
        );
      }
    }

    // MOVZX / MOVSX validation
    if (m === 'movzx' || m === 'movsx') {
      if (operands[0]?.kind !== 'register') {
        this.errors.push(
          ErrorEngine.create(line, `${m.toUpperCase()} destination must be a register.`, undefined, undefined, {
            messageKey: 'engine.errors.movxDestNotReg',
            messageParams: { mnemonic: m.toUpperCase() },
          })
        );
      }
      if (operands[0]?.size && operands[1]?.size && operands[0].size <= operands[1].size) {
        this.errors.push(
          ErrorEngine.create(
            line,
            `${m.toUpperCase()} destination (${operands[0].size * 8}-bit) must be larger than source (${operands[1].size * 8}-bit).`,
            undefined,
            undefined,
            {
              messageKey: 'engine.errors.movxDestTooSmall',
              messageParams: {
                mnemonic: m.toUpperCase(),
                destBits: operands[0].size * 8,
                srcBits: operands[1].size * 8,
              },
            }
          )
        );
      }
    }

    // Size mismatch check between register and memory or register and register
    if (
      operands.length === 2 &&
      operands[0].size &&
      operands[1].size &&
      operands[1].kind !== 'immediate' &&
      !['movzx', 'movsx', 'lea', 'shl', 'shr', 'sal', 'sar', 'rol', 'ror', 'rcl', 'rcr'].includes(m)
    ) {
      if (operands[0].size !== operands[1].size) {
        this.errors.push(
          ErrorEngine.create(
            line,
            `Operand size mismatch in '${m.toUpperCase()}': destination is ${operands[0].size * 8}-bit, but source is ${operands[1].size * 8}-bit.`,
            undefined,
            undefined,
            {
              messageKey: 'engine.errors.sizeMismatch',
              messageParams: {
                mnemonic: m.toUpperCase(),
                destBits: operands[0].size * 8,
                srcBits: operands[1].size * 8,
              },
            }
          )
        );
      }
    }
  }

  private getRegisterSize(reg: string): 1 | 2 | 4 {
    const r = reg.toLowerCase();
    if (['al', 'ah', 'bl', 'bh', 'cl', 'ch', 'dl', 'dh'].includes(r)) return 1;
    if (['ax', 'bx', 'cx', 'dx', 'si', 'di', 'bp', 'sp'].includes(r)) return 2;
    return 4;
  }

  private getDataType(name: string): DataType {
    const n = name.toLowerCase();
    if (n === 'byte' || n === 'sbyte') return DataType.BYTE;
    if (n === 'word' || n === 'sword') return DataType.WORD;
    return DataType.DWORD;
  }

  private isAtEnd(): boolean {
    return this.pos >= this.tokens.length || this.peek().type === TokenType.EOF;
  }

  private peek(): Token {
    return this.tokens[this.pos];
  }

  private advance(): Token {
    if (!this.isAtEnd()) this.pos++;
    return this.tokens[this.pos - 1];
  }

  private check(type: TokenType): boolean {
    if (this.isAtEnd()) return false;
    return this.peek().type === type;
  }

  private checkNext(type: TokenType): boolean {
    if (this.pos + 1 >= this.tokens.length) return false;
    return this.tokens[this.pos + 1].type === type;
  }

  private checkValue(val: string): boolean {
    if (this.isAtEnd()) return false;
    return this.peek().value.toLowerCase() === val.toLowerCase();
  }

  private checkNextValue(val: string): boolean {
    if (this.pos + 1 >= this.tokens.length) return false;
    return this.tokens[this.pos + 1].value.toLowerCase() === val.toLowerCase();
  }

  private match(type: TokenType): boolean {
    if (this.check(type)) {
      this.advance();
      return true;
    }
    return false;
  }

  private matchValue(val: string): boolean {
    if (this.checkValue(val)) {
      this.advance();
      return true;
    }
    return false;
  }

  private isAtLineEnd(): boolean {
    return this.isAtEnd() || this.check(TokenType.NEWLINE) || this.check(TokenType.COMMENT);
  }

  private consumeToEndOfLine(): void {
    while (!this.isAtEnd() && !this.check(TokenType.NEWLINE)) {
      this.advance();
    }
    if (this.check(TokenType.NEWLINE)) {
      this.advance();
    }
  }

  private collectUntilNewline(): Token[] {
    const list: Token[] = [];
    while (!this.isAtLineEnd()) {
      list.push(this.advance());
    }
    this.consumeToEndOfLine();
    return list;
  }
}
