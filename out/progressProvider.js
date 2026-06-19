"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProgressProvider = exports.ProgressTreeItem = void 0;
const vscode = require("vscode");

class ProgressTreeItem extends vscode.TreeItem {
    constructor(label, description, collapsibleState, iconId, cmd) {
        super(label, collapsibleState);
        this.description = description;
        if (iconId) { this.iconPath = new vscode.ThemeIcon(iconId); }
        if (cmd) { this.command = cmd; }
    }
}
exports.ProgressTreeItem = ProgressTreeItem;

class ProgressProvider {
    constructor() {
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        this.projectName = '';
        this.totalSteps = 0;
        this.completedSteps = 0;
        this.totalTime = 0;
    }
    refresh() { this._onDidChangeTreeData.fire(); }
    updateProgress(name, total, completed, time) {
        this.projectName = name;
        this.totalSteps = total;
        this.completedSteps = completed;
        this.totalTime = time;
        this.refresh();
    }
    getTreeItem(element) { return element; }
    getChildren(element) {
        if (element) { return Promise.resolve([]); }
        const items = [];
        if (this.projectName) {
            const completion = this.totalSteps > 0 ? Math.round((this.completedSteps / this.totalSteps) * 100) : 0;
            items.push(new ProgressTreeItem(`项目: ${this.projectName}`, `${this.completedSteps}/${this.totalSteps} 步骤 (${completion}%)`, vscode.TreeItemCollapsibleState.None, 'project'));
            items.push(new ProgressTreeItem('学习时间', this.formatTime(this.totalTime), vscode.TreeItemCollapsibleState.None, 'clock'));
            items.push(new ProgressTreeItem('当前进度', `${completion}%`, vscode.TreeItemCollapsibleState.None, 'graph'));
            const filled = Math.round(completion / 10);
            items.push(new ProgressTreeItem('█'.repeat(filled) + '░'.repeat(10 - filled), '', vscode.TreeItemCollapsibleState.None, 'dashboard'));
        } else {
            items.push(new ProgressTreeItem('尚未加载项目', '请先加载一个项目开始学习', vscode.TreeItemCollapsibleState.None, 'info'));
        }
        return Promise.resolve(items);
    }
    getParent() { return null; }
    formatTime(seconds) {
        if (seconds < 60) { return `${Math.round(seconds)} 秒`; }
        if (seconds < 3600) { return `${Math.round(seconds / 60)} 分钟`; }
        return `${Math.floor(seconds / 3600)} 小时 ${Math.round((seconds % 3600) / 60)} 分钟`;
    }
}
exports.ProgressProvider = ProgressProvider;