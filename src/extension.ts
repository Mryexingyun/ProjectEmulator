// extension.ts - VS Code 插件主入口

import * as vscode from 'vscode';
import { ProjectParser } from './projectParser';
import { StepManager } from './stepManager';
import { ValidationEngine } from './validationEngine';
import { StepsProvider } from './stepsProvider';
import { ProgressProvider } from './progressProvider';
import { LearningPanel } from './learningPanel';
import { Step, ProgrammingLanguage } from './types';

let parser: ProjectParser;
let stepManager: StepManager;
let validationEngine: ValidationEngine;
let stepsProvider: StepsProvider;
let progressProvider: ProgressProvider;
let currentProjectName: string = '';
let stepStartTime: number = 0;
let totalTimeSpent: number = 0;

export function activate(context: vscode.ExtensionContext) {
  console.log('古法编程学习插件已激活');

  // 初始化核心组件
  parser = new ProjectParser();
  stepManager = new StepManager();
  validationEngine = new ValidationEngine();

  // 注册视图
  stepsProvider = new StepsProvider();
  progressProvider = new ProgressProvider();

  vscode.window.registerTreeDataProvider('learningSteps', stepsProvider);
  vscode.window.registerTreeDataProvider('learningProgress', progressProvider);

  // 注册命令
  context.subscriptions.push(
    vscode.commands.registerCommand('learning-plugin.loadProject', () => loadProject()),
    vscode.commands.registerCommand('learning-plugin.showSteps', () => stepsProvider.refresh()),
    vscode.commands.registerCommand('learning-plugin.validateCode', () => validateCurrentCode()),
    vscode.commands.registerCommand('learning-plugin.showProgress', () => progressProvider.refresh()),
    vscode.commands.registerCommand('learning-plugin.showReport', () => showReport()),
    vscode.commands.registerCommand('learning-plugin.openStep', (step: Step) => openStep(step)),
    vscode.commands.registerCommand('learning-plugin.nextStep', () => navigateStep(1)),
    vscode.commands.registerCommand('learning-plugin.prevStep', () => navigateStep(-1)),
    vscode.commands.registerCommand('learning-plugin.markComplete', () => markCurrentStepComplete())
  );

  // 显示学习面板
  LearningPanel.createOrShow(context.extensionUri);
}

async function loadProject(): Promise<void> {
  const folderUri = await vscode.window.showOpenDialog({
    canSelectFiles: false,
    canSelectFolders: true,
    canSelectMany: false,
    openLabel: '选择项目文件夹'
  });

  if (!folderUri || folderUri.length === 0) {
    return;
  }

  const projectPath = folderUri[0].fsPath;

  await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: '正在加载项目...',
      cancellable: false
    },
    async (progress) => {
      try {
        // 解析项目
        progress.report({ message: '解析项目结构...' });
        const projectInfo = await parser.parse(projectPath);

        // 生成步骤
        progress.report({ message: '生成学习步骤...' });
        const steps = stepManager.generateSteps(projectInfo);

        // 更新状态
        currentProjectName = projectInfo.name;
        totalTimeSpent = 0;

        // 更新视图
        stepsProvider.setSteps(steps);
        progressProvider.updateProgress(
          projectInfo.name,
          steps.length,
          0,
          0
        );

        vscode.window.showInformationMessage(
          `项目 "${projectInfo.name}" 加载成功！共 ${steps.length} 个学习步骤。`
        );

        // 显示学习面板并打开第一步
        LearningPanel.createOrShow();
        if (steps.length > 0) {
          openStep(steps[0]);
        }

      } catch (error: any) {
        vscode.window.showErrorMessage(`加载项目失败: ${error.message || error}`);
      }
    }
  );
}

function openStep(step: Step): void {
  stepStartTime = Date.now();
  LearningPanel.createOrShow();
  if (LearningPanel.currentPanel) {
    LearningPanel.currentPanel.setStep(step);
  }
}

function navigateStep(direction: number): void {
  const steps = stepsProvider.getSteps();
  if (steps.length === 0) {
    vscode.window.showWarningMessage('请先加载一个项目');
    return;
  }

  // 找到当前步骤
  const currentPanel = LearningPanel.currentPanel;
  if (!currentPanel) {
    openStep(steps[0]);
    return;
  }

  // 获取当前步骤ID（从面板标题或步骤列表推断）
  const nextId = direction > 0 ? steps[steps.length - 1].id + 1 : 0;
  
  // 简单方案：从已完成的步骤推断当前步骤
  const completedCount = stepsProvider.getCompletedCount();
  const currentStepId = completedCount + 1;
  
  const targetId = currentStepId + (direction > 0 ? 0 : -1);
  const targetStep = direction > 0 
    ? stepManager.getStep(targetId)
    : stepManager.getStep(Math.max(1, targetId - 1));

  if (targetStep) {
    openStep(targetStep);
  } else if (direction > 0) {
    vscode.window.showInformationMessage('🎉 恭喜！你已完成所有学习步骤！');
  }
}

function markCurrentStepComplete(): void {
  const steps = stepsProvider.getSteps();
  if (steps.length === 0) {
    return;
  }

  const completedCount = stepsProvider.getCompletedCount();
  const currentStepId = completedCount + 1;
  const currentStep = stepManager.getStep(currentStepId);

  if (currentStep) {
    stepsProvider.markStepCompleted(currentStepId);

    // 计算时间
    if (stepStartTime > 0) {
      const elapsed = (Date.now() - stepStartTime) / 1000;
      totalTimeSpent += elapsed;
    }

    // 更新进度
    progressProvider.updateProgress(
      currentProjectName,
      steps.length,
      stepsProvider.getCompletedCount(),
      totalTimeSpent
    );

    vscode.window.showInformationMessage(
      `✅ 步骤 ${currentStepId} 已完成！ (${stepsProvider.getCompletedCount()}/${steps.length})`
    );

    // 自动进入下一步
    const nextStep = stepManager.getNextStep(currentStepId);
    if (nextStep) {
      openStep(nextStep);
    } else {
      vscode.window.showInformationMessage('🎉 恭喜！你已完成所有学习步骤！');
    }
  }
}

async function validateCurrentCode(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showWarningMessage('请先打开一个代码文件');
    return;
  }

  const document = editor.document;
  const userCode = document.getText();
  const language = detectLanguage(document.languageId);

  // 获取当前步骤的源代码作为参考
  const completedCount = stepsProvider.getCompletedCount();
  const currentStep = stepManager.getStep(completedCount + 1);
  const sourceCode = currentStep ? currentStep.codeSnippet : userCode;

  const result = validationEngine.validate(userCode, sourceCode, language);

  if (result.isValid) {
    let msg = '✅ 代码验证通过！';
    if (result.similarityScore > 0) {
      msg += ` 相似度: ${Math.round(result.similarityScore * 100)}%`;
    }
    vscode.window.showInformationMessage(msg);
  } else {
    const errors = result.syntaxErrors
      .filter(e => e.severity === 'error')
      .map(e => `第 ${e.line} 行: ${e.message}`)
      .join('\n');

    vscode.window.showErrorMessage(`代码验证失败:\n${errors}`);
  }

  // 显示警告和建议
  if (result.warnings.length > 0) {
    result.warnings.forEach(w => vscode.window.showWarningMessage(w));
  }
  if (result.suggestions.length > 0) {
    result.suggestions.forEach(s => vscode.window.showInformationMessage(`💡 ${s}`));
  }
}

async function showReport(): Promise<void> {
  const steps = stepsProvider.getSteps();
  if (steps.length === 0) {
    vscode.window.showInformationMessage('还没有学习记录，请先加载一个项目');
    return;
  }

  const completedCount = stepsProvider.getCompletedCount();
  const completion = Math.round((completedCount / steps.length) * 100);

  const panel = vscode.window.createWebviewPanel(
    'learningReport',
    '学习报告',
    vscode.ViewColumn.One,
    {}
  );

  panel.webview.html = `<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="UTF-8">
  <title>学习报告</title>
  <style>
    body { font-family: -apple-system, sans-serif; padding: 30px; background: var(--vscode-editor-background); color: var(--vscode-editor-foreground); }
    .container { max-width: 700px; margin: 0 auto; }
    h1 { color: var(--vscode-textLink-foreground); border-bottom: 2px solid var(--vscode-textLink-foreground); padding-bottom: 10px; }
    .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin: 25px 0; }
    .stat-card { background: var(--vscode-input-background); padding: 20px; border-radius: 10px; text-align: center; }
    .stat-value { font-size: 2.2em; font-weight: bold; color: var(--vscode-textLink-foreground); }
    .stat-label { color: var(--vscode-descriptionForeground); margin-top: 5px; }
    .progress-bar { width: 100%; height: 24px; background: var(--vscode-input-background); border-radius: 12px; overflow: hidden; margin: 20px 0; }
    .progress-fill { height: 100%; background: var(--vscode-terminal-ansiGreen); border-radius: 12px; transition: width 0.3s; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; }
    .section { margin: 25px 0; }
    .section h2 { color: var(--vscode-textLink-foreground); }
    ul { list-style: none; padding: 0; }
    li { padding: 8px 12px; margin: 5px 0; background: var(--vscode-input-background); border-radius: 6px; }
    li:before { content: "✓ "; color: var(--vscode-terminal-ansiGreen); }
  </style>
</head>
<body>
  <div class="container">
    <h1>📊 学习报告 - ${currentProjectName}</h1>
    <p>生成时间: ${new Date().toLocaleString()}</p>

    <div class="progress-bar">
      <div class="progress-fill" style="width: ${completion}%">${completion}%</div>
    </div>

    <div class="stats">
      <div class="stat-card">
        <div class="stat-value">${completedCount}</div>
        <div class="stat-label">已完成步骤</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${steps.length}</div>
        <div class="stat-label">总步骤数</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${formatTime(totalTimeSpent)}</div>
        <div class="stat-label">学习时间</div>
      </div>
    </div>

    <div class="section">
      <h2>📋 步骤详情</h2>
      <ul>
        ${steps.map(s => {
          const done = stepsProvider.isStepCompleted(s.id);
          return `<li style="opacity: ${done ? 1 : 0.5}">${done ? '✅' : '⬜'} 步骤 ${s.id}: ${s.fileName} - ${s.description}</li>`;
        }).join('')}
      </ul>
    </div>
  </div>
</body>
</html>`;
}

function detectLanguage(languageId: string): ProgrammingLanguage {
  const map: Record<string, ProgrammingLanguage> = {
    'java': ProgrammingLanguage.JAVA,
    'python': ProgrammingLanguage.PYTHON,
    'javascript': ProgrammingLanguage.JAVASCRIPT,
    'typescript': ProgrammingLanguage.TYPESCRIPT,
    'go': ProgrammingLanguage.GO,
    'cpp': ProgrammingLanguage.CPP,
    'c': ProgrammingLanguage.C,
    'rust': ProgrammingLanguage.RUST,
  };
  return map[languageId] || ProgrammingLanguage.UNKNOWN;
}

function formatTime(seconds: number): string {
  if (seconds < 60) { return `${Math.round(seconds)}秒`; }
  if (seconds < 3600) { return `${Math.round(seconds / 60)}分钟`; }
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return `${h}时${m}分`;
}

export function deactivate() {
  console.log('古法编程学习插件已停用');
}