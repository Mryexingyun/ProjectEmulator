// types.ts - 核心类型定义

export enum ProgrammingLanguage {
  JAVA = 'java',
  PYTHON = 'python',
  JAVASCRIPT = 'javascript',
  TYPESCRIPT = 'typescript',
  GO = 'go',
  CPP = 'cpp',
  C = 'c',
  RUST = 'rust',
  RUBY = 'ruby',
  PHP = 'php',
  UNKNOWN = 'unknown'
}

export enum ProjectType {
  WEB_APP = 'web_app',
  CLI_TOOL = 'cli_tool',
  LIBRARY = 'library',
  API_SERVICE = 'api_service',
  DATA_PROCESSING = 'data_processing',
  UNKNOWN = 'unknown'
}

export enum ComplexityLevel {
  SIMPLE = 'simple',
  MEDIUM = 'medium',
  COMPLEX = 'complex',
  VERY_COMPLEX = 'very_complex'
}

export enum FileType {
  SOURCE = 'source',
  CONFIG = 'config',
  RESOURCE = 'resource',
  TEST = 'test',
  DOCUMENTATION = 'documentation',
  BUILD = 'build',
  SCRIPT = 'script'
}

export enum HintLevel {
  FULL = 'full',
  PARTIAL = 'partial',
  MINIMAL = 'minimal'
}

export enum DifficultyLevel {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
  EXPERT = 'expert'
}

export enum ErrorSeverity {
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info'
}

export interface FileInfo {
  path: string;
  name: string;
  type: FileType;
  size: number;
  language: ProgrammingLanguage;
  dependencies: string[];
  lastModified: Date;
  isTest: boolean;
  isConfig: boolean;
  description?: string;
}

export interface Dependency {
  name: string;
  version: string;
  type: string;
  isDevDependency: boolean;
  description?: string;
}

export interface ProjectInfo {
  name: string;
  language: ProgrammingLanguage;
  type: ProjectType;
  rootPath: string;
  files: FileInfo[];
  dependencies: Dependency[];
  complexity: ComplexityLevel;
  estimatedLearningTime: number;
  description?: string;
}

export interface Hint {
  level: HintLevel;
  content: string;
  codeSnippet?: string;
  description: string;
}

export interface Step {
  id: number;
  fileName: string;
  filePath: string;
  description: string;
  codeSnippet: string;
  explanation: string;
  hints: Hint[];
  commonErrors: string[];
  knowledgePoints: string[];
  estimatedTime: number;
  dependencies: number[];
  fileType: FileType;
  difficulty: DifficultyLevel;
  isOptional: boolean;
}

export interface SyntaxError {
  line: number;
  column: number;
  message: string;
  severity: ErrorSeverity;
  errorCode?: string;
  fixSuggestion?: string;
}

export interface ValidationResult {
  isValid: boolean;
  syntaxErrors: SyntaxError[];
  similarityScore: number;
  warnings: string[];
  suggestions: string[];
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlockedAt: Date;
}

export interface LearningStatistics {
  totalTime: number;
  averageTimePerStep: number;
  fastestStep: number;
  slowestStep: number;
  studyFrequency: number;
  streakDays: number;
}

export interface Progress {
  projectId: string;
  projectName: string;
  startDate: Date;
  lastAccessDate: Date;
  totalSteps: number;
  completedSteps: number[];
  currentStep: number;
  timePerStep: Record<number, number>;
  notes: Record<number, string>;
  bookmarks: number[];
  achievements: Achievement[];
  statistics: LearningStatistics;
}

export interface ProjectSummary {
  id: string;
  name: string;
  language: ProgrammingLanguage;
  completionPercentage: number;
  totalSteps: number;
  completedSteps: number;
  lastAccessDate: Date;
  status: 'active' | 'completed' | 'paused';
}

export interface LearningReport {
  projectId: string;
  projectName: string;
  generatedAt: Date;
  totalTime: number;
  completedSteps: number;
  totalSteps: number;
  averageTimePerStep: number;
  completionPercentage: number;
  strengths: string[];
  areasForImprovement: string[];
  nextSteps: string[];
}