"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StepManager = void 0;
const fs = require("fs");
const path = require("path");
const types_1 = require("./types");

class StepManager {
    constructor() { this.steps = new Map(); }

    generateSteps(projectInfo) {
        this.steps.clear();
        const learnableFiles = projectInfo.files.filter(f => f.type === types_1.FileType.SOURCE || f.type === types_1.FileType.CONFIG);
        const sortedFiles = this.topologicalSort(learnableFiles);
        const steps = [];
        let stepId = 1;
        for (const file of sortedFiles) {
            const step = this.createStep(file, projectInfo, stepId);
            steps.push(step);
            this.steps.set(stepId, step);
            stepId++;
        }
        return steps;
    }

    getStep(stepId) { return this.steps.get(stepId); }
    getNextStep(id) { return this.steps.get(id + 1); }
    getPrevStep(id) { return this.steps.get(id - 1); }
    getTotalSteps() { return this.steps.size; }

    getHint(stepId, level) {
        const step = this.steps.get(stepId);
        if (!step) { return undefined; }
        return step.hints.find(h => h.level === level);
    }

    topologicalSort(files) {
        const configFiles = files.filter(f => f.type === types_1.FileType.CONFIG);
        const sourceFiles = files.filter(f => f.type === types_1.FileType.SOURCE);
        configFiles.sort((a, b) => {
            const priority = ['pom.xml', 'package.json', 'build.gradle', 'requirements.txt', 'go.mod', 'Cargo.toml'];
            return (priority.indexOf(a.name) === -1 ? 999 : priority.indexOf(a.name)) - (priority.indexOf(b.name) === -1 ? 999 : priority.indexOf(b.name));
        });
        sourceFiles.sort((a, b) => a.path.localeCompare(b.path));
        return [...configFiles, ...sourceFiles];
    }

    createStep(file, projectInfo, stepId) {
        const filePath = path.join(projectInfo.rootPath, file.path);
        let codeSnippet = '';
        try { if (fs.existsSync(filePath)) { codeSnippet = fs.readFileSync(filePath, 'utf-8'); } } catch (e) {}
        return {
            id: stepId, fileName: file.name, filePath: file.path,
            description: this.generateDescription(file), codeSnippet,
            explanation: this.generateExplanation(file, codeSnippet),
            hints: this.generateHints(file, codeSnippet),
            commonErrors: this.generateCommonErrors(file),
            knowledgePoints: this.extractKnowledgePoints(file, codeSnippet),
            estimatedTime: this.estimateTime(codeSnippet),
            dependencies: [], fileType: file.type,
            difficulty: this.evaluateDifficulty(codeSnippet), isOptional: false
        };
    }

    generateDescription(file) {
        return `创建 ${file.type === types_1.FileType.CONFIG ? '配置文件' : '源代码文件'}: ${file.name}`;
    }

    generateExplanation(file, code) {
        if (file.type === types_1.FileType.CONFIG) {
            const map = { 'pom.xml': 'pom.xml 是 Maven 项目的核心配置文件，定义了项目的基本信息、依赖和构建配置。', 'package.json': 'package.json 是 Node.js 项目的核心配置文件，定义了项目信息、依赖和脚本命令。', 'requirements.txt': 'requirements.txt 定义了 Python 项目的依赖包列表。', 'build.gradle': 'build.gradle 是 Gradle 项目的构建配置文件。', 'go.mod': 'go.mod 是 Go 模块的依赖管理文件。', 'Cargo.toml': 'Cargo.toml 是 Rust 项目的配置和依赖管理文件。' };
            return map[file.name] || '这是项目的配置文件，用于定义项目的结构和依赖关系。';
        }
        if (code.includes('public class')) { return '这是一个 Java 类文件，包含了项目的业务逻辑。'; }
        if (code.includes('def ')) { return '这是一个 Python 模块，包含了函数和类定义。'; }
        if (code.includes('function ') || code.includes('const ') || code.includes('export ')) { return '这是一个 JavaScript/TypeScript 模块，包含了函数和导出。'; }
        if (code.includes('func ')) { return '这是一个 Go 源文件，包含了函数定义。'; }
        if (code.includes('fn ')) { return '这是一个 Rust 源文件，包含了函数定义。'; }
        return '这是项目的一个源代码文件。';
    }

    generateHints(file, code) {
        return [
            { level: types_1.HintLevel.FULL, content: code || '// 请在此处编写代码', description: '完整的代码参考' },
            { level: types_1.HintLevel.PARTIAL, content: this.extractKeyStructures(code), description: '关键代码结构' },
            { level: types_1.HintLevel.MINIMAL, content: `创建文件: ${file.name}\n功能: ${this.generateDescription(file)}`, description: '文件名提示' }
        ];
    }

    extractKeyStructures(code) {
        if (!code) { return '// 请编写代码'; }
        const keyLines = code.split('\n').filter(line => {
            const t = line.trim();
            return t.startsWith('import ') || t.startsWith('class ') || t.startsWith('def ') || t.startsWith('function ') || t.startsWith('public ') || t.startsWith('private ') || t.startsWith('protected ') || t.startsWith('const ') || t.startsWith('let ') || t.startsWith('export ') || t.startsWith('package ') || t.startsWith('from ') || t.startsWith('#include') || t.startsWith('fn ') || t.startsWith('func ');
        });
        return keyLines.join('\n') || '// 请编写代码';
    }

    extractKnowledgePoints(file, code) {
        const points = [];
        if (file.type === types_1.FileType.CONFIG) { points.push('项目配置管理'); }
        if (file.name === 'pom.xml') { points.push('Maven 构建系统', '依赖管理'); }
        if (file.name === 'package.json') { points.push('npm 包管理'); }
        if (code.includes('import ')) { points.push('模块导入'); }
        if (code.includes('class ')) { points.push('面向对象编程'); }
        if (code.includes('function ') || code.includes('def ')) { points.push('函数定义'); }
        if (code.includes('async ')) { points.push('异步编程'); }
        if (code.includes('try') || code.includes('except')) { points.push('异常处理'); }
        return points;
    }

    generateCommonErrors(file) {
        const errors = [];
        if (file.type === types_1.FileType.CONFIG) { errors.push('JSON/XML 格式错误', '缺少必要的配置项'); }
        if (file.name.endsWith('.java')) { errors.push('类名与文件名不一致', '缺少必要的导入语句'); }
        if (file.name.endsWith('.py')) { errors.push('缩进错误', '缺少冒号'); }
        if (file.name.endsWith('.ts') || file.name.endsWith('.js')) { errors.push('未声明变量', '缺少分号或括号'); }
        return errors;
    }

    evaluateDifficulty(code) {
        if (!code) { return types_1.DifficultyLevel.EASY; }
        const n = code.split('\n').length;
        if (n < 20) { return types_1.DifficultyLevel.EASY; }
        if (n < 50) { return types_1.DifficultyLevel.MEDIUM; }
        if (n < 100) { return types_1.DifficultyLevel.HARD; }
        return types_1.DifficultyLevel.EXPERT;
    }

    estimateTime(code) { return code ? code.split('\n').length * 15 : 60; }
}
exports.StepManager = StepManager;