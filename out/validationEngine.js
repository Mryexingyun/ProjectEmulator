"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationEngine = void 0;
const types_1 = require("./types");

class ValidationEngine {
    validate(userCode, sourceCode, language) {
        const result = { isValid: true, syntaxErrors: [], similarityScore: 0, warnings: [], suggestions: [] };
        result.syntaxErrors = this.syntaxCheck(userCode, language);
        if (result.syntaxErrors.some(e => e.severity === types_1.ErrorSeverity.ERROR)) { result.isValid = false; }
        result.similarityScore = this.calculateSimilarity(userCode, sourceCode);
        if (result.similarityScore < 0.3) { result.warnings.push('代码相似度较低，可能遗漏了重要部分'); }
        result.suggestions = this.generateSuggestions(userCode, sourceCode, language);
        return result;
    }

    syntaxCheck(code, language) {
        const errors = [];
        if (!code.trim()) { errors.push({ line: 1, column: 1, message: '文件为空，请编写代码', severity: types_1.ErrorSeverity.WARNING }); return errors; }
        const lines = code.split('\n');
        const bracketPairs = { '(': ')', '{': '}', '[': ']' };
        const stack = [];
        for (let i = 0; i < code.length; i++) {
            const char = code[i];
            if (bracketPairs[char]) { stack.push(char); }
            else if (Object.values(bracketPairs).includes(char)) {
                const last = stack.pop();
                if (!last || bracketPairs[last] !== char) { errors.push({ line: this.getLineFromOffset(code, i), column: 1, message: `未匹配的括号: ${char}`, severity: types_1.ErrorSeverity.ERROR }); }
            }
        }
        if (stack.length > 0) { errors.push({ line: 1, column: 1, message: '存在未闭合的括号', severity: types_1.ErrorSeverity.ERROR }); }
        if (language === types_1.ProgrammingLanguage.JAVA) { errors.push(...this.checkJava(lines)); }
        else if (language === types_1.ProgrammingLanguage.PYTHON) { errors.push(...this.checkPython(lines)); }
        else if (language === types_1.ProgrammingLanguage.JAVASCRIPT || language === types_1.ProgrammingLanguage.TYPESCRIPT) { errors.push(...this.checkJS(lines)); }
        return errors;
    }

    calculateSimilarity(userCode, sourceCode) {
        if (!userCode.trim() || !sourceCode.trim()) { return 0; }
        const userLines = userCode.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        const sourceLines = sourceCode.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        if (sourceLines.length === 0) { return 0; }
        let matchCount = 0;
        for (const ul of userLines) { if (sourceLines.includes(ul)) { matchCount++; } }
        const precision = userLines.length > 0 ? matchCount / userLines.length : 0;
        const recall = sourceLines.length > 0 ? matchCount / sourceLines.length : 0;
        if (precision + recall === 0) { return 0; }
        return 2 * (precision * recall) / (precision + recall);
    }

    checkJava(lines) {
        const errors = [];
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.includes('public class') && !line.includes('{') && i + 1 < lines.length && !lines[i + 1].trim().startsWith('{')) {
                errors.push({ line: i + 1, column: line.indexOf('class') + 1, message: '类声明缺少左花括号', severity: types_1.ErrorSeverity.WARNING });
            }
        }
        return errors;
    }

    checkPython(lines) {
        const errors = [];
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trim();
            if ((trimmed.startsWith('def ') || trimmed.startsWith('class ') || trimmed.startsWith('if ') || trimmed.startsWith('for ') || trimmed.startsWith('while ') || trimmed.startsWith('else') || trimmed.startsWith('elif ') || trimmed.startsWith('try') || trimmed.startsWith('except') || trimmed.startsWith('finally')) && !trimmed.endsWith(':')) {
                errors.push({ line: i + 1, column: line.length, message: '缺少冒号', severity: types_1.ErrorSeverity.ERROR });
            }
        }
        return errors;
    }

    checkJS(lines) {
        const errors = [];
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].trim().startsWith('var ')) { errors.push({ line: i + 1, column: 1, message: '建议使用 let 或 const 代替 var', severity: types_1.ErrorSeverity.WARNING }); }
        }
        return errors;
    }

    generateSuggestions(userCode, sourceCode, language) {
        const suggestions = [];
        if (!userCode.includes('//') && !userCode.includes('#') && !userCode.includes('/*')) { suggestions.push('建议添加注释说明代码功能'); }
        if (userCode.length < sourceCode.length * 0.5) { suggestions.push('代码量较少，可能遗漏了部分内容'); }
        return suggestions;
    }

    getLineFromOffset(code, offset) { return code.substring(0, offset).split('\n').length; }
}
exports.ValidationEngine = ValidationEngine;