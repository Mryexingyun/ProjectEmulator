// validationEngine.ts - 验证引擎

import {
  ValidationResult, SyntaxError, ErrorSeverity,
  ProgrammingLanguage
} from './types';

export class ValidationEngine {

  validate(userCode: string, sourceCode: string, language: ProgrammingLanguage): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      syntaxErrors: [],
      similarityScore: 0,
      warnings: [],
      suggestions: []
    };

    // 1. 语法检查
    const syntaxErrors = this.syntaxCheck(userCode, language);
    result.syntaxErrors = syntaxErrors;
    if (syntaxErrors.some(e => e.severity === ErrorSeverity.ERROR)) {
      result.isValid = false;
    }

    // 2. 相似度检查
    result.similarityScore = this.calculateSimilarity(userCode, sourceCode);
    if (result.similarityScore < 0.3) {
      result.warnings.push('代码相似度较低，可能遗漏了重要部分');
    }

    // 3. 生成建议
    result.suggestions = this.generateSuggestions(userCode, sourceCode, language);

    return result;
  }

  syntaxCheck(code: string, language: ProgrammingLanguage): SyntaxError[] {
    const errors: SyntaxError[] = [];

    if (!code.trim()) {
      errors.push({
        line: 1,
        column: 1,
        message: '文件为空，请编写代码',
        severity: ErrorSeverity.WARNING
      });
      return errors;
    }

    const lines = code.split('\n');

    // 通用检查
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNum = i + 1;

      // 检查未闭合的括号
      const openBrackets = (line.match(/\{/g) || []).length;
      const closeBrackets = (line.match(/\}/g) || []).length;
      if (openBrackets !== closeBrackets) {
        // 这不是错误，只是提示
      }
    }

    // 括号匹配检查（全文件）
    const bracketPairs: Record<string, string> = { '(': ')', '{': '}', '[': ']' };
    const stack: string[] = [];
    for (let i = 0; i < code.length; i++) {
      const char = code[i];
      if (bracketPairs[char]) {
        stack.push(char);
      } else if (Object.values(bracketPairs).includes(char)) {
        const last = stack.pop();
        if (!last || bracketPairs[last] !== char) {
          errors.push({
            line: this.getLineFromOffset(code, i),
            column: 1,
            message: `未匹配的括号: ${char}`,
            severity: ErrorSeverity.ERROR
          });
        }
      }
    }
    if (stack.length > 0) {
      errors.push({
        line: 1,
        column: 1,
        message: '存在未闭合的括号',
        severity: ErrorSeverity.ERROR
      });
    }

    // 语言特定检查
    if (language === ProgrammingLanguage.JAVA) {
      errors.push(...this.checkJava(code, lines));
    } else if (language === ProgrammingLanguage.PYTHON) {
      errors.push(...this.checkPython(code, lines));
    } else if (language === ProgrammingLanguage.JAVASCRIPT || language === ProgrammingLanguage.TYPESCRIPT) {
      errors.push(...this.checkJS(code, lines));
    }

    return errors;
  }

  calculateSimilarity(userCode: string, sourceCode: string): number {
    if (!userCode.trim() || !sourceCode.trim()) { return 0; }

    // 简单的相似度计算：基于行的比较
    const userLines = userCode.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const sourceLines = sourceCode.split('\n').map(l => l.trim()).filter(l => l.length > 0);

    if (sourceLines.length === 0) { return 0; }

    let matchCount = 0;
    for (const userLine of userLines) {
      if (sourceLines.includes(userLine)) {
        matchCount++;
      }
    }

    // 双向相似度
    const precision = userLines.length > 0 ? matchCount / userLines.length : 0;
    const recall = sourceLines.length > 0 ? matchCount / sourceLines.length : 0;

    if (precision + recall === 0) { return 0; }
    return 2 * (precision * recall) / (precision + recall);
  }

  private checkJava(code: string, lines: string[]): SyntaxError[] {
    const errors: SyntaxError[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      const lineNum = i + 1;

      // 检查类声明
      if (line.includes('public class') && !line.includes('{')) {
        if (i + 1 < lines.length && !lines[i + 1].trim().startsWith('{')) {
          errors.push({
            line: lineNum,
            column: line.indexOf('class') + 1,
            message: '类声明缺少左花括号',
            severity: ErrorSeverity.WARNING
          });
        }
      }

      // 检查语句结束分号
      if (line.length > 0 && !line.startsWith('//') && !line.startsWith('/*') && !line.startsWith('*') &&
          !line.endsWith('{') && !line.endsWith('}') && !line.endsWith(',') &&
          !line.endsWith('(') && !line.endsWith(')') && !line.endsWith(';') &&
          (line.startsWith('import ') || line.startsWith('return ') || line.includes('= ') || line.includes('new '))) {
        // 可能缺少分号（只是警告）
      }
    }

    return errors;
  }

  private checkPython(code: string, lines: string[]): SyntaxError[] {
    const errors: SyntaxError[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineNum = i + 1;

      // 检查缩进
      if (line.length > 0 && line !== line.trimStart()) {
        const leadingSpaces = line.length - line.trimStart().length;
        if (leadingSpaces % 4 !== 0 && leadingSpaces % 2 !== 0) {
          errors.push({
            line: lineNum,
            column: 1,
            message: '缩进不一致（建议使用4个空格）',
            severity: ErrorSeverity.WARNING
          });
        }
      }

      // 检查冒号
      const trimmed = line.trim();
      if ((trimmed.startsWith('def ') || trimmed.startsWith('class ') ||
           trimmed.startsWith('if ') || trimmed.startsWith('for ') ||
           trimmed.startsWith('while ') || trimmed.startsWith('else') ||
           trimmed.startsWith('elif ') || trimmed.startsWith('try') ||
           trimmed.startsWith('except') || trimmed.startsWith('finally')) &&
          !trimmed.endsWith(':')) {
        errors.push({
          line: lineNum,
          column: line.length,
          message: '缺少冒号',
          severity: ErrorSeverity.ERROR
        });
      }
    }

    return errors;
  }

  private checkJS(code: string, lines: string[]): SyntaxError[] {
    const errors: SyntaxError[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      const lineNum = i + 1;

      // 检查未声明变量（简单检查）
      if (line.startsWith('var ')) {
        errors.push({
          line: lineNum,
          column: 1,
          message: '建议使用 let 或 const 代替 var',
          severity: ErrorSeverity.WARNING
        });
      }
    }

    return errors;
  }

  private generateSuggestions(userCode: string, sourceCode: string, language: ProgrammingLanguage): string[] {
    const suggestions: string[] = [];

    if (!userCode.includes('//') && !userCode.includes('#') && !userCode.includes('/*')) {
      suggestions.push('建议添加注释说明代码功能');
    }

    if (userCode.length < sourceCode.length * 0.5) {
      suggestions.push('代码量较少，可能遗漏了部分内容');
    }

    return suggestions;
  }

  private getLineFromOffset(code: string, offset: number): number {
    return code.substring(0, offset).split('\n').length;
  }
}