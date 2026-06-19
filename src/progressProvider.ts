// progressProvider.ts - 学习进度视图提供者

import * as vscode from 'vscode';

export class ProgressTreeItem extends vscode.TreeItem {
  constructor(
    public readonly itemLabel: string,
    public readonly itemDescription: string,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState,
    iconId?: string,
    cmd?: vscode.Command
  ) {
    super(itemLabel, collapsibleState);
    this.description = itemDescription;
    if (iconId) {
      this.iconPath = new vscode.ThemeIcon(iconId);
    }
    if (cmd) {
      this.command = cmd;
    }
  }
}

export class ProgressProvider implements vscode.TreeDataProvider<ProgressTreeItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<ProgressTreeItem | undefined | null | void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private projectName: string = '';
  private totalSteps: number = 0;
  private completedSteps: number = 0;
  private totalTime: number = 0;

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  updateProgress(projectName: string, totalSteps: number, completedSteps: number, totalTime: number): void {
    this.projectName = projectName;
    this.totalSteps = totalSteps;
    this.completedSteps = completedSteps;
    this.totalTime = totalTime;
    this.refresh();
  }

  getTreeItem(element: ProgressTreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: ProgressTreeItem): Thenable<ProgressTreeItem[]> {
    if (element) {
      return Promise.resolve([]);
    }

    const items: ProgressTreeItem[] = [];

    if (this.projectName) {
      const completion = this.totalSteps > 0
        ? Math.round((this.completedSteps / this.totalSteps) * 100)
        : 0;

      items.push(new ProgressTreeItem(
        `项目: ${this.projectName}`,
        `${this.completedSteps}/${this.totalSteps} 步骤 (${completion}%)`,
        vscode.TreeItemCollapsibleState.None,
        'project'
      ));

      items.push(new ProgressTreeItem(
        '学习时间',
        this.formatTime(this.totalTime),
        vscode.TreeItemCollapsibleState.None,
        'clock'
      ));

      items.push(new ProgressTreeItem(
        '当前进度',
        `${completion}%`,
        vscode.TreeItemCollapsibleState.None,
        'graph'
      ));

      // 进度条
      const progressBar = this.generateProgressBar(completion);
      items.push(new ProgressTreeItem(
        progressBar,
        '',
        vscode.TreeItemCollapsibleState.None,
        'dashboard'
      ));
    } else {
      items.push(new ProgressTreeItem(
        '尚未加载项目',
        '请先加载一个项目开始学习',
        vscode.TreeItemCollapsibleState.None,
        'info'
      ));
    }

    return Promise.resolve(items);
  }

  getParent(): vscode.ProviderResult<ProgressTreeItem> {
    return null;
  }

  private formatTime(seconds: number): string {
    if (seconds < 60) { return `${Math.round(seconds)} 秒`; }
    if (seconds < 3600) { return `${Math.round(seconds / 60)} 分钟`; }
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.round((seconds % 3600) / 60);
    return `${hours} 小时 ${minutes} 分钟`;
  }

  private generateProgressBar(percentage: number): string {
    const filled = Math.round(percentage / 10);
    const empty = 10 - filled;
    return '█'.repeat(filled) + '░'.repeat(empty);
  }
}