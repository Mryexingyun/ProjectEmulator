// learningPanel.ts - 学习面板（Webview）

import * as vscode from 'vscode';
import { Step, HintLevel } from './types';

export class LearningPanel {
  public static currentPanel: LearningPanel | undefined;
  private readonly _panel: vscode.WebviewPanel;
  private _disposables: vscode.Disposable[] = [];
  private currentStep: Step | null = null;
  private currentHintLevel: HintLevel = HintLevel.MINIMAL;

  public static createOrShow(extensionUri?: vscode.Uri): void {
    const column = vscode.ViewColumn.One;

    if (LearningPanel.currentPanel) {
      LearningPanel.currentPanel._panel.reveal(column);
      return;
    }

    const panel = vscode.window.createWebviewPanel(
      'learningPanel',
      '古法编程学习',
      column,
      {
        enableScripts: true,
        retainContextWhenHidden: true
      }
    );

    LearningPanel.currentPanel = new LearningPanel(panel);
  }

  private constructor(panel: vscode.WebviewPanel) {
    this._panel = panel;

    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

    this._panel.webview.onDidReceiveMessage(
      message => {
        switch (message.command) {
          case 'showHint':
            this.showHint(message.level);
            return;
          case 'validateCode':
            vscode.commands.executeCommand('learning-plugin.validateCode');
            return;
          case 'nextStep':
            vscode.commands.executeCommand('learning-plugin.nextStep');
            return;
          case 'prevStep':
            vscode.commands.executeCommand('learning-plugin.prevStep');
            return;
          case 'markComplete':
            vscode.commands.executeCommand('learning-plugin.markComplete');
            return;
        }
      },
      null,
      this._disposables
    );

    this.update();
  }

  public setStep(step: Step): void {
    this.currentStep = step;
    this.currentHintLevel = HintLevel.MINIMAL;
    this.update();
  }

  private showHint(level: HintLevel): void {
    this.currentHintLevel = level;
    this.update();
  }

  public dispose(): void {
    LearningPanel.currentPanel = undefined;
    this._panel.dispose();
    while (this._disposables.length) {
      const x = this._disposables.pop();
      if (x) { x.dispose(); }
    }
  }

  private update(): void {
    this._panel.webview.html = this.currentStep
      ? this.getStepHtml(this.currentStep)
      : this.getWelcomeHtml();
  }

  private getWelcomeHtml(): string {
    return `<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>古法编程学习</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      padding: 40px 20px;
      background-color: var(--vscode-editor-background);
      color: var(--vscode-editor-foreground);
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 80vh;
    }
    .container { max-width: 600px; text-align: center; }
    h1 { color: var(--vscode-textLink-foreground); font-size: 2em; margin-bottom: 20px; }
    .subtitle { font-size: 1.2em; line-height: 1.8; margin-bottom: 40px; opacity: 0.8; }
    .features { text-align: left; margin: 30px 0; }
    .feature { padding: 12px 0; display: flex; align-items: center; gap: 12px; }
    .feature-icon { font-size: 1.5em; }
    button {
      padding: 14px 32px; border: none; border-radius: 8px; font-size: 1.1em;
      cursor: pointer; margin: 10px; transition: all 0.2s;
      background-color: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
    }
    button:hover { background-color: var(--vscode-button-hoverBackground); }
  </style>
</head>
<body>
  <div class="container">
    <h1>🎯 古法编程学习</h1>
    <div class="subtitle">
      <p>通过手动编写代码来学习编程</p>
      <p>理解项目从无到有的构建过程</p>
    </div>
    <div class="features">
      <div class="feature"><span class="feature-icon">📂</span> 智能解析项目结构</div>
      <div class="feature"><span class="feature-icon">📝</span> 生成有序学习步骤</div>
      <div class="feature"><span class="feature-icon">💡</span> 多层次代码提示</div>
      <div class="feature"><span class="feature-icon">✅</span> 实时代码验证</div>
      <div class="feature"><span class="feature-icon">📊</span> 学习进度追踪</div>
    </div>
    <button onclick="loadProject()">📂 加载项目开始学习</button>
  </div>
  <script>
    const vscode = acquireVsCodeApi();
    function loadProject() {
      vscode.postMessage({ command: 'loadProject' });
    }
  </script>
</body>
</html>`;
  }

  private getStepHtml(step: Step): string {
    const hint = step.hints.find(h => h.level === this.currentHintLevel);
    const hintContent = hint ? this.escapeHtml(hint.content) : '暂无提示';

    return `<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>步骤 ${step.id}: ${this.escapeHtml(step.fileName)}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      padding: 20px; line-height: 1.6;
      background-color: var(--vscode-editor-background);
      color: var(--vscode-editor-foreground);
    }
    .container { max-width: 900px; margin: 0 auto; }
    .header {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 20px; padding-bottom: 15px;
      border-bottom: 1px solid var(--vscode-panel-border);
    }
    h1 { color: var(--vscode-textLink-foreground); margin: 0 0 10px 0; font-size: 1.5em; }
    .step-meta { display: flex; gap: 15px; font-size: 0.9em; opacity: 0.7; }
    .badge { padding: 3px 10px; border-radius: 12px; font-size: 0.85em; }
    .badge-easy { background: #4caf50; color: white; }
    .badge-medium { background: #ff9800; color: white; }
    .badge-hard { background: #f44336; color: white; }
    .badge-expert { background: #9c27b0; color: white; }
    .section {
      margin: 20px 0; padding: 15px;
      background-color: var(--vscode-input-background);
      border-radius: 8px;
    }
    .section h2 { margin-top: 0; color: var(--vscode-textLink-foreground); font-size: 1.1em; }
    .tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .tag {
      padding: 4px 12px; border-radius: 15px; font-size: 0.85em;
      background-color: var(--vscode-badge-background);
      color: var(--vscode-badge-foreground);
    }
    .hint-selector { display: flex; gap: 8px; margin-bottom: 12px; }
    .hint-btn {
      padding: 6px 14px; border: 1px solid var(--vscode-button-border);
      background: transparent; color: var(--vscode-button-foreground);
      border-radius: 4px; cursor: pointer; font-size: 0.9em;
    }
    .hint-btn.active {
      background-color: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
    }
    .hint-content {
      padding: 15px; border-radius: 6px; overflow-x: auto;
      background-color: var(--vscode-textCodeBlock-background);
    }
    pre { margin: 0; white-space: pre-wrap; word-wrap: break-word; }
    code { font-family: 'Consolas', 'Monaco', 'Courier New', monospace; font-size: 0.9em; }
    .error-item {
      padding: 8px 12px; margin: 5px 0;
      background-color: var(--vscode-inputValidation-errorBackground);
      border-left: 3px solid var(--vscode-inputValidation-errorBorder);
      border-radius: 0 4px 4px 0;
    }
    .suggestion-item {
      padding: 8px 12px; margin: 5px 0;
      background-color: var(--vscode-inputValidation-warningBackground);
      border-left: 3px solid var(--vscode-inputValidation-warningBorder);
      border-radius: 0 4px 4px 0;
    }
    .nav {
      display: flex; justify-content: space-between; align-items: center;
      margin-top: 30px; padding-top: 15px;
      border-top: 1px solid var(--vscode-panel-border);
    }
    button.nav-btn {
      padding: 10px 20px; border: none; border-radius: 6px;
      font-size: 1em; cursor: pointer;
      background-color: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
    }
    button.nav-btn:hover { background-color: var(--vscode-button-hoverBackground); }
    button.nav-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    button.complete-btn {
      padding: 10px 24px; border: none; border-radius: 6px;
      font-size: 1em; cursor: pointer;
      background-color: var(--vscode-terminal-ansiGreen); color: white;
    }
    button.complete-btn:hover { opacity: 0.9; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>步骤 ${step.id}: ${this.escapeHtml(step.fileName)}</h1>
        <div class="step-meta">
          <span class="badge badge-${step.difficulty}">${this.getDifficultyLabel(step.difficulty)}</span>
          <span>⏱ ${this.formatTime(step.estimatedTime)}</span>
          <span>📄 ${step.fileType}</span>
        </div>
      </div>
    </div>

    <div class="section">
      <h2>📝 任务描述</h2>
      <p>${this.escapeHtml(step.description)}</p>
    </div>

    <div class="section">
      <h2>📖 详细说明</h2>
      <p>${this.escapeHtml(step.explanation)}</p>
    </div>

    ${step.knowledgePoints.length > 0 ? `
    <div class="section">
      <h2>📚 相关知识点</h2>
      <div class="tags">
        ${step.knowledgePoints.map(p => `<span class="tag">${this.escapeHtml(p)}</span>`).join('')}
      </div>
    </div>` : ''}

    <div class="section">
      <h2>💡 代码提示</h2>
      <div class="hint-selector">
        <button class="hint-btn ${this.currentHintLevel === HintLevel.MINIMAL ? 'active' : ''}"
                onclick="setHintLevel('minimal')">🔍 最小提示</button>
        <button class="hint-btn ${this.currentHintLevel === HintLevel.PARTIAL ? 'active' : ''}"
                onclick="setHintLevel('partial')">📋 部分提示</button>
        <button class="hint-btn ${this.currentHintLevel === HintLevel.FULL ? 'active' : ''}"
                onclick="setHintLevel('full')">📄 完整代码</button>
      </div>
      <div class="hint-content">
        <pre><code>${hintContent}</code></pre>
      </div>
    </div>

    ${step.commonErrors.length > 0 ? `
    <div class="section">
      <h2>⚠️ 常见错误</h2>
      ${step.commonErrors.map(e => `<div class="error-item">${this.escapeHtml(e)}</div>`).join('')}
    </div>` : ''}

    <div class="section">
      <h2>💬 建议</h2>
      <div class="suggestion-item">先尝试自己编写代码，遇到困难再查看提示</div>
      <div class="suggestion-item">从最小提示开始，逐步增加提示级别</div>
    </div>

    <div class="nav">
      <button class="nav-btn" onclick="prevStep()" ${step.id <= 1 ? 'disabled' : ''}>⬅ 上一步</button>
      <button class="complete-btn" onclick="markComplete()">✅ 标记完成</button>
      <button class="nav-btn" onclick="nextStep()">下一步 ➡</button>
    </div>
  </div>
  <script>
    const vscode = acquireVsCodeApi();
    function setHintLevel(level) { vscode.postMessage({ command: 'showHint', level: level }); }
    function validateCode() { vscode.postMessage({ command: 'validateCode' }); }
    function nextStep() { vscode.postMessage({ command: 'nextStep' }); }
    function prevStep() { vscode.postMessage({ command: 'prevStep' }); }
    function markComplete() { vscode.postMessage({ command: 'markComplete' }); }
  </script>
</body>
</html>`;
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&')
      .replace(/</g, '<')
      .replace(/>/g, '>')
      .replace(/"/g, '"')
      .replace(/'/g, '&#39;');
  }

  private getDifficultyLabel(difficulty: string): string {
    const labels: Record<string, string> = {
      'easy': '简单', 'medium': '中等', 'hard': '困难', 'expert': '专家'
    };
    return labels[difficulty] || '未知';
  }

  private formatTime(seconds: number): string {
    if (seconds < 60) { return `${seconds} 秒`; }
    if (seconds < 3600) { return `${Math.round(seconds / 60)} 分钟`; }
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.round((seconds % 3600) / 60);
    return `${hours}时${minutes}分`;
  }
}