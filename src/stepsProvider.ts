// stepsProvider.ts - 学习步骤视图提供者

import * as vscode from 'vscode';
import { Step, DifficultyLevel } from './types';

export class StepTreeItem extends vscode.TreeItem {
  constructor(
    public readonly step: Step,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState
  ) {
    super(step.fileName, collapsibleState);
    this.tooltip = step.description;
    this.description = step.description;
    this.iconPath = this.getIconForDifficulty(step.difficulty);
    this.command = {
      command: 'learning-plugin.openStep',
      title: '查看步骤详情',
      arguments: [step]
    };
  }

  private getIconForDifficulty(difficulty: DifficultyLevel): vscode.ThemeIcon {
    switch (difficulty) {
      case DifficultyLevel.EASY:
        return new vscode.ThemeIcon('circle-filled', new vscode.ThemeColor('charts.green'));
      case DifficultyLevel.MEDIUM:
        return new vscode.ThemeIcon('circle-filled', new vscode.ThemeColor('charts.yellow'));
      case DifficultyLevel.HARD:
        return new vscode.ThemeIcon('circle-filled', new vscode.ThemeColor('charts.red'));
      case DifficultyLevel.EXPERT:
        return new vscode.ThemeIcon('star', new vscode.ThemeColor('charts.purple'));
      default:
        return new vscode.ThemeIcon('circle-outline');
    }
  }
}

export class StepsProvider implements vscode.TreeDataProvider<StepTreeItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<StepTreeItem | undefined | null | void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private steps: Step[] = [];
  private completedSteps: Set<number> = new Set();

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  setSteps(steps: Step[]): void {
    this.steps = steps;
    this.completedSteps.clear();
    this.refresh();
  }

  getSteps(): Step[] {
    return this.steps;
  }

  markStepCompleted(stepId: number): void {
    this.completedSteps.add(stepId);
    this.refresh();
  }

  isStepCompleted(stepId: number): boolean {
    return this.completedSteps.has(stepId);
  }

  getCompletedCount(): number {
    return this.completedSteps.size;
  }

  getTreeItem(element: StepTreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: StepTreeItem): Thenable<StepTreeItem[]> {
    if (element) {
      return Promise.resolve([]);
    }

    if (this.steps.length === 0) {
      return Promise.resolve([]);
    }

    const items = this.steps.map(step => {
      const isCompleted = this.completedSteps.has(step.id);
      const label = isCompleted ? `✓ ${step.fileName}` : step.fileName;
      const item = new StepTreeItem(
        { ...step, fileName: label },
        vscode.TreeItemCollapsibleState.None
      );
      if (isCompleted) {
        item.description = '(已完成)';
      }
      return item;
    });

    return Promise.resolve(items);
  }

  getParent(): vscode.ProviderResult<StepTreeItem> {
    return null;
  }
}