"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StepsProvider = exports.StepTreeItem = void 0;
const vscode = require("vscode");

class StepTreeItem extends vscode.TreeItem {
    constructor(step, collapsibleState) {
        super(step.fileName, collapsibleState);
        this.step = step;
        this.tooltip = step.description;
        this.description = step.description;
        this.iconPath = this.getIconForDifficulty(step.difficulty);
        this.command = { command: 'learning-plugin.openStep', title: '查看步骤详情', arguments: [step] };
    }
    getIconForDifficulty(difficulty) {
        switch (difficulty) {
            case 'easy': return new vscode.ThemeIcon('circle-filled', new vscode.ThemeColor('charts.green'));
            case 'medium': return new vscode.ThemeIcon('circle-filled', new vscode.ThemeColor('charts.yellow'));
            case 'hard': return new vscode.ThemeIcon('circle-filled', new vscode.ThemeColor('charts.red'));
            case 'expert': return new vscode.ThemeIcon('star', new vscode.ThemeColor('charts.purple'));
            default: return new vscode.ThemeIcon('circle-outline');
        }
    }
}
exports.StepTreeItem = StepTreeItem;

class StepsProvider {
    constructor() {
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        this.steps = [];
        this.completedSteps = new Set();
    }
    refresh() { this._onDidChangeTreeData.fire(); }
    setSteps(steps) { this.steps = steps; this.completedSteps.clear(); this.refresh(); }
    getSteps() { return this.steps; }
    markStepCompleted(stepId) { this.completedSteps.add(stepId); this.refresh(); }
    isStepCompleted(stepId) { return this.completedSteps.has(stepId); }
    getCompletedCount() { return this.completedSteps.size; }
    getTreeItem(element) { return element; }
    getChildren(element) {
        if (element || this.steps.length === 0) { return Promise.resolve([]); }
        const items = this.steps.map(step => {
            const done = this.completedSteps.has(step.id);
            const label = done ? `✓ ${step.fileName}` : step.fileName;
            const item = new StepTreeItem({ ...step, fileName: label }, vscode.TreeItemCollapsibleState.None);
            if (done) { item.description = '(已完成)'; }
            return item;
        });
        return Promise.resolve(items);
    }
    getParent() { return null; }
}
exports.StepsProvider = StepsProvider;