// stepManager.ts - 步骤管理器

import * as fs from 'fs';
import * as path from 'path';
import {
  ProjectInfo, Step, Hint, HintLevel,
  DifficultyLevel, FileType, FileInfo
} from './types';

export class StepManager {
  private steps: Map<number, Step> = new Map();

  generateSteps(projectInfo: ProjectInfo): Step[] {
    this.steps.clear();

    // 过滤可学习的文件
    const learnableFiles = projectInfo.files.filter(file =>
      file.type === FileType.SOURCE || file.type === FileType.CONFIG
    );

    // 排序：配置文件优先，然后按路径
    const sortedFiles = this.topologicalSort(learnableFiles);

    const steps: Step[] = [];
    let stepId = 1;

    for (const file of sortedFiles) {
      const step = this.createStep(file, projectInfo, stepId);
      steps.push(step);
      this.steps.set(stepId, step);
      stepId++;
    }

    return steps;
  }

  getStep(stepId: number): Step | undefined {
    return this.steps.get(stepId);
  }

  getNextStep(currentStepId: number): Step | undefined {
    return this.steps.get(currentStepId + 1);
  }

  getPrevStep(currentStepId: number): Step | undefined {
    return this.steps.get(currentStepId - 1);
  }

  getHint(stepId: number, level: HintLevel): Hint | undefined {
    const step = this.steps.get(stepId);
    if (!step) { return undefined; }
    return step.hints.find(h => h.level === level);
  }

  getTotalSteps(): number {
    return this.steps.size;
  }

  private topologicalSort(files: FileInfo[]): FileInfo[] {
    const configFiles = files.filter(f => f.type === FileType.CONFIG);
    const sourceFiles = files.filter(f => f.type === FileType.SOURCE);

    // 配置文件优先排序
    configFiles.sort((a, b) => {
      const priority = ['pom.xml', 'package.json', 'build.gradle', 'requirements.txt', 'go.mod', 'Cargo.toml'];
      const aP = priority.indexOf(a.name);
      const bP = priority.indexOf(b.name);
      return (aP === -1 ? 999 : aP) - (bP === -1 ? 999 : bP);
    });

    sourceFiles.sort((a, b) => a.path.localeCompare(b.path));

    return [...configFiles, ...sourceFiles];
  }

  private createStep(file: FileInfo, projectInfo: ProjectInfo, stepId: number): Step {
    const filePath = path.join(projectInfo.rootPath, file.path);
    let codeSnippet = '';

    try {
      if (fs.existsSync(filePath)) {
        codeSnippet = fs.readFileSync(filePath, 'utf-8');
      }
    } catch {
      // 忽略读取错误
    }

    return {
      id: stepId,
      fileName: file.name,
      filePath: file.path,
      description: this.generateDescription(file),
      codeSnippet,
      explanation: this.generateExplanation(file, codeSnippet),
      hints: this.generateHints(file, codeSnippet),
      commonErrors: this.generateCommonErrors(file),
      knowledgePoints: this.extractKnowledgePoints(file, codeSnippet),
      estimatedTime: this.estimateTime(codeSnippet),
      dependencies: [],
      fileType: file.type,
      difficulty: this.evaluateDifficulty(codeSnippet),
      isOptional: false
    };
  }

  private generateDescription(file: FileInfo): string {
    const typeDesc = file.type === FileType.CONFIG ? '配置文件' : '源代码文件';
    return `创建 ${typeDesc}: ${file.name}`;
  }

  private generateExplanation(file: FileInfo, code: string): string {
    if (file.type === FileType.CONFIG) {
      if (file.name === 'pom.xml') { return 'pom.xml 是 Maven 项目的核心配置文件，定义了项目的基本信息、依赖和构建配置。'; }
      if (file.name === 'package.json') { return 'package.json 是 Node.js 项目的核心配置文件，定义了项目信息、依赖和脚本命令。'; }
      if (file.name === 'requirements.txt') { return 'requirements.txt 定义了 Python 项目的依赖包列表。'; }
      if (file.name === 'build.gradle') { return 'build.gradle 是 Gradle 项目的构建配置文件。'; }
      if (file.name === 'go.mod') { return 'go.mod 是 Go 模块的依赖管理文件。'; }
      if (file.name === 'Cargo.toml') { return 'Cargo.toml 是 Rust 项目的配置和依赖管理文件。'; }
      return '这是项目的配置文件，用于定义项目的结构和依赖关系。';
    }

    if (code.includes('public class')) { return '这是一个 Java 类文件，包含了项目的业务逻辑。'; }
    if (code.includes('def ')) { return '这是一个 Python 模块，包含了函数和类定义。'; }
    if (code.includes('function ') || code.includes('const ') || code.includes('export ')) { return '这是一个 JavaScript/TypeScript 模块，包含了函数和导出。'; }
    if (code.includes('func ')) { return '这是一个 Go 源文件，包含了函数定义。'; }
    if (code.includes('fn ')) { return '这是一个 Rust 源文件，包含了函数定义。'; }

    return '这是项目的一个源代码文件。';
  }

  private generateHints(file: FileInfo, code: string): Hint[] {
    const hints: Hint[] = [];

    // 完整提示
    hints.push({
      level: HintLevel.FULL,
      content: code || '// 请在此处编写代码',
      description: '完整的代码参考'
    });

    // 部分提示
    hints.push({
      level: HintLevel.PARTIAL,
      content: this.extractKeyStructures(code),
      description: '关键代码结构'
    });

    // 最小提示
    hints.push({
      level: HintLevel.MINIMAL,
      content: `创建文件: ${file.name}\n功能: ${this.generateDescription(file)}`,
      description: '文件名提示'
    });

    return hints;
  }

  private extractKeyStructures(code: string): string {
    if (!code) { return '// 请编写代码'; }
    const lines = code.split('\n');
    const keyLines: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('import ') ||
          trimmed.startsWith('class ') ||
          trimmed.startsWith('def ') ||
          trimmed.startsWith('function ') ||
          trimmed.startsWith('public ') ||
          trimmed.startsWith('private ') ||
          trimmed.startsWith('protected ') ||
          trimmed.startsWith('const ') ||
          trimmed.startsWith('let ') ||
          trimmed.startsWith('export ') ||
          trimmed.startsWith('package ') ||
          trimmed.startsWith('from ') ||
          trimmed.startsWith('#include') ||
          trimmed.startsWith('fn ') ||
          trimmed.startsWith('func ')) {
        keyLines.push(line);
      }
    }

    return keyLines.join('\n') || '// 请编写代码';
  }

  private extractKnowledgePoints(file: FileInfo, code: string): string[] {
    const points: string[] = [];

    if (file.type === FileType.CONFIG) {
      points.push('项目配置管理');
      if (file.name === 'pom.xml') { points.push('Maven 构建系统', '依赖管理'); }
      if (file.name === 'package.json') { points.push('npm 包管理', '脚本命令'); }
      if (file.name === 'requirements.txt') { points.push('Python 依赖管理'); }
    }

    if (code.includes('import ') || code.includes('require(') || code.includes('#include')) {
      points.push('模块导入');
    }
    if (code.includes('class ')) { points.push('面向对象编程'); }
    if (code.includes('function ') || code.includes('def ') || code.includes('func ')) { points.push('函数定义'); }
    if (code.includes('async ') || code.includes('await ')) { points.push('异步编程'); }
    if (code.includes('try') || code.includes('catch') || code.includes('except')) { points.push('异常处理'); }

    return points;
  }

  private generateCommonErrors(file: FileInfo): string[] {
    const errors: string[] = [];

    if (file.type === FileType.CONFIG) {
      errors.push('JSON/XML 格式错误');
      errors.push('缺少必要的配置项');
    }
    if (file.language === 'java' || file.name.endsWith('.java')) {
      errors.push('类名与文件名不一致');
      errors.push('缺少必要的导入语句');
      errors.push('分号遗漏');
    }
    if (file.language === 'python' || file.name.endsWith('.py')) {
      errors.push('缩进错误');
      errors.push('缺少冒号');
    }
    if (file.name.endsWith('.ts') || file.name.endsWith('.js')) {
      errors.push('未声明变量');
      errors.push('缺少分号或括号');
    }

    return errors;
  }

  private evaluateDifficulty(code: string): DifficultyLevel {
    if (!code) { return DifficultyLevel.EASY; }
    const lineCount = code.split('\n').length;
    if (lineCount < 20) { return DifficultyLevel.EASY; }
    if (lineCount < 50) { return DifficultyLevel.MEDIUM; }
    if (lineCount < 100) { return DifficultyLevel.HARD; }
    return DifficultyLevel.EXPERT;
  }

  private estimateTime(code: string): number {
    if (!code) { return 60; }
    const lineCount = code.split('\n').length;
    return lineCount * 15; // 每行15秒
  }
}