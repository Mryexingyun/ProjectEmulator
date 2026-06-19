"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deactivate = exports.activate = void 0;
const vscode = require("vscode");
const projectParser_1 = require("./projectParser");
const stepManager_1 = require("./stepManager");
const validationEngine_1 = require("./validationEngine");
const stepsProvider_1 = require("./stepsProvider");
const progressProvider_1 = require("./progressProvider");
const learningPanel_1 = require("./learningPanel");
const types_1 = require("./types");

let parser;
let stepManager;
let validationEngine;
let stepsProvider;
let progressProvider;
let currentProjectName = '';
let stepStartTime = 0;
let totalTimeSpent = 0;
let currentStepId = 1;

function activate(context) {
    console.log('古法编程学习插件已激活');
    parser = new projectParser_1.ProjectParser();
    stepManager = new stepManager_1.StepManager();
    validationEngine = new validationEngine_1.ValidationEngine();
    stepsProvider = new stepsProvider_1.StepsProvider();
    progressProvider = new progressProvider_1.ProgressProvider();

    vscode.window.registerTreeDataProvider('learningSteps', stepsProvider);
    vscode.window.registerTreeDataProvider('learningProgress', progressProvider);

    context.subscriptions.push(
        vscode.commands.registerCommand('learning-plugin.loadProject', () => loadProject()),
        vscode.commands.registerCommand('learning-plugin.showSteps', () => stepsProvider.refresh()),
        vscode.commands.registerCommand('learning-plugin.validateCode', () => validateCurrentCode()),
        vscode.commands.registerCommand('learning-plugin.showProgress', () => progressProvider.refresh()),
        vscode.commands.registerCommand('learning-plugin.showReport', () => showReport()),
        vscode.commands.registerCommand('learning-plugin.openStep', (step) => openStep(step)),
        vscode.commands.registerCommand('learning-plugin.nextStep', () => navigateStep(1)),
        vscode.commands.registerCommand('learning-plugin.prevStep', () => navigateStep(-1)),
        vscode.commands.registerCommand('learning-plugin.markComplete', () => markCurrentStepComplete())
    );

    learningPanel_1.LearningPanel.createOrShow(context.extensionUri);
}
exports.activate = activate;

async function loadProject() {
    const folderUri = await vscode.window.showOpenDialog({
        canSelectFiles: false, canSelectFolders: true, canSelectMany: false, openLabel: '选择项目文件夹'
    });
    if (!folderUri || folderUri.length === 0) { return; }
    const projectPath = folderUri[0].fsPath;

    await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: '正在加载项目...', cancellable: false },
        async (progress) => {
            try {
                progress.report({ message: '解析项目结构...' });
                const projectInfo = await parser.parse(projectPath);
                progress.report({ message: '生成学习步骤...' });
                const steps = stepManager.generateSteps(projectInfo);

                currentProjectName = projectInfo.name;
                totalTimeSpent = 0;
                currentStepId = 1;

                stepsProvider.setSteps(steps);
                progressProvider.updateProgress(projectInfo.name, steps.length, 0, 0);

                vscode.window.showInformationMessage(`项目 "${projectInfo.name}" 加载成功！共 ${steps.length} 个学习步骤。`);

                learningPanel_1.LearningPanel.createOrShow();
                if (steps.length > 0) { openStep(steps[0]); }
            } catch (error) {
                vscode.window.showErrorMessage(`加载项目失败: ${error.message || error}`);
            }
        }
    );
}

function openStep(step) {
    stepStartTime = Date.now();
    currentStepId = step.id;
    learningPanel_1.LearningPanel.createOrShow();
    if (learningPanel_1.LearningPanel.currentPanel) {
        learningPanel_1.LearningPanel.currentPanel.setStep(step);
    }
}

function navigateStep(direction) {
    const steps = stepsProvider.getSteps();
    if (steps.length === 0) {
        vscode.window.showWarningMessage('请先加载一个项目');
        return;
    }
    const targetId = currentStepId + direction;
    const targetStep = stepManager.getStep(targetId);
    if (targetStep) {
        openStep(targetStep);
    } else if (direction > 0) {
        vscode.window.showInformationMessage('🎉 恭喜！你已完成所有学习步骤！');
    }
}

function markCurrentStepComplete() {
    const steps = stepsProvider.getSteps();
    if (steps.length === 0) { return; }

    const step = stepManager.getStep(currentStepId);
    if (step) {
        stepsProvider.markStepCompleted(currentStepId);

        if (stepStartTime > 0) {
            totalTimeSpent += (Date.now() - stepStartTime) / 1000;
        }

        progressProvider.updateProgress(
            currentProjectName, steps.length, stepsProvider.getCompletedCount(), totalTimeSpent
        );

        vscode.window.showInformationMessage(
            `✅ 步骤 ${currentStepId} 已完成！ (${stepsProvider.getCompletedCount()}/${steps.length})`
        );

        const nextStep = stepManager.getNextStep(currentStepId);
        if (nextStep) { openStep(nextStep); }
        else { vscode.window.showInformationMessage('🎉 恭喜！你已完成所有学习步骤！'); }
    }
}

async function validateCurrentCode() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) { vscode.window.showWarningMessage('请先打开一个代码文件'); return; }

    const document = editor.document;
    const userCode = document.getText();
    const language = detectLanguage(document.languageId);

    const currentStep = stepManager.getStep(currentStepId);
    const sourceCode = currentStep ? currentStep.codeSnippet : userCode;

    const result = validationEngine.validate(userCode, sourceCode, language);

    if (result.isValid) {
        let msg = '✅ 代码验证通过！';
        if (result.similarityScore > 0) { msg += ` 相似度: ${Math.round(result.similarityScore * 100)}%`; }
        vscode.window.showInformationMessage(msg);
    } else {
        const errors = result.syntaxErrors.filter(e => e.severity === 'error').map(e => `第 ${e.line} 行: ${e.message}`).join('\n');
        vscode.window.showErrorMessage(`代码验证失败:\n${errors}`);
    }

    result.warnings.forEach(w => vscode.window.showWarningMessage(w));
    result.suggestions.forEach(s => vscode.window.showInformationMessage(`💡 ${s}`));
}

async function showReport() {
    const steps = stepsProvider.getSteps();
    if (steps.length === 0) { vscode.window.showInformationMessage('还没有学习记录，请先加载一个项目'); return; }

    const completedCount = stepsProvider.getCompletedCount();
    const completion = Math.round((completedCount / steps.length) * 100);

    const panel = vscode.window.createWebviewPanel('learningReport', '学习报告', vscode.ViewColumn.One, {});

    panel.webview.html = `<!DOCTYPE html>
<html lang="zh"><head><meta charset="UTF-8"><title>学习报告</title>
<style>
body{font-family:-apple-system,sans-serif;padding:30px;background:var(--vscode-editor-background);color:var(--vscode-editor-foreground);}
.container{max-width:700px;margin:0 auto;}
h1{color:var(--vscode-textLink-foreground);border-bottom:2px solid var(--vscode-textLink-foreground);padding-bottom:10px;}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin:25px 0;}
.stat-card{background:var(--vscode-input-background);padding:20px;border-radius:10px;text-align:center;}
.stat-value{font-size:2.2em;font-weight:bold;color:var(--vscode-textLink-foreground);}
.stat-label{color:var(--vscode-descriptionForeground);margin-top:5px;}
.progress-bar{width:100%;height:24px;background:var(--vscode-input-background);border-radius:12px;overflow:hidden;margin:20px 0;}
.progress-fill{height:100%;background:var(--vscode-terminal-ansiGreen);border-radius:12px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:bold;}
ul{list-style:none;padding:0;}
li{padding:8px 12px;margin:5px 0;background:var(--vscode-input-background);border-radius:6px;}
</style></head><body>
<div class="container">
<h1>📊 学习报告 - ${currentProjectName}</h1>
<p>生成时间: ${new Date().toLocaleString()}</p>
<div class="progress-bar"><div class="progress-fill" style="width:${completion}%">${completion}%</div></div>
<div class="stats">
<div class="stat-card"><div class="stat-value">${completedCount}</div><div class="stat-label">已完成步骤</div></div>
<div class="stat-card"><div class="stat-value">${steps.length}</div><div class="stat-label">总步骤数</div></div>
<div class="stat-card"><div class="stat-value">${formatTime(totalTimeSpent)}</div><div class="stat-label">学习时间</div></div>
</div>
<h2>📋 步骤详情</h2>
<ul>${steps.map(s => {
    const done = stepsProvider.isStepCompleted(s.id);
    return `<li style="opacity:${done?1:0.5}">${done?'✅':'⬜'} 步骤 ${s.id}: ${s.fileName} - ${s.description}</li>`;
}).join('')}</ul>
</div></body></html>`;
}

function detectLanguage(languageId) {
    const map = {
        'java': types_1.ProgrammingLanguage.JAVA, 'python': types_1.ProgrammingLanguage.PYTHON,
        'javascript': types_1.ProgrammingLanguage.JAVASCRIPT, 'typescript': types_1.ProgrammingLanguage.TYPESCRIPT,
        'go': types_1.ProgrammingLanguage.GO, 'cpp': types_1.ProgrammingLanguage.CPP,
        'c': types_1.ProgrammingLanguage.C, 'rust': types_1.ProgrammingLanguage.RUST,
    };
    return map[languageId] || types_1.ProgrammingLanguage.UNKNOWN;
}

function formatTime(seconds) {
    if (seconds < 60) { return `${Math.round(seconds)}秒`; }
    if (seconds < 3600) { return `${Math.round(seconds / 60)}分钟`; }
    return `${Math.floor(seconds / 3600)}时${Math.round((seconds % 3600) / 60)}分`;
}

function deactivate() { console.log('古法编程学习插件已停用'); }
exports.deactivate = deactivate;