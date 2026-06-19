// projectParser.ts - 项目解析器

import * as fs from 'fs';
import * as path from 'path';
import {
  ProjectInfo,
  FileInfo,
  ProgrammingLanguage,
  ProjectType,
  ComplexityLevel,
  FileType,
  Dependency
} from './types';

const EXCLUDE_PATTERNS = [
  'node_modules', '.git', '.idea', '.vscode',
  '__pycache__', '.pytest_cache', 'dist', 'build',
  'target', '*.pyc', '*.class', '.vscode-test'
];

const CONFIG_FILE_NAMES = [
  'package.json', 'pom.xml', 'build.gradle', 'tsconfig.json',
  '.gitignore', 'requirements.txt', 'go.mod', 'Cargo.toml',
  'setup.py', 'setup.cfg', 'pyproject.toml', 'Makefile'
];

const LANG_EXTENSIONS: Record<string, ProgrammingLanguage> = {
  '.java': ProgrammingLanguage.JAVA,
  '.py': ProgrammingLanguage.PYTHON,
  '.js': ProgrammingLanguage.JAVASCRIPT,
  '.jsx': ProgrammingLanguage.JAVASCRIPT,
  '.ts': ProgrammingLanguage.TYPESCRIPT,
  '.tsx': ProgrammingLanguage.TYPESCRIPT,
  '.go': ProgrammingLanguage.GO,
  '.cpp': ProgrammingLanguage.CPP,
  '.cc': ProgrammingLanguage.CPP,
  '.cxx': ProgrammingLanguage.CPP,
  '.c': ProgrammingLanguage.C,
  '.rs': ProgrammingLanguage.RUST,
  '.rb': ProgrammingLanguage.RUBY,
  '.php': ProgrammingLanguage.PHP
};

export class ProjectParser {

  async parse(projectPath: string): Promise<ProjectInfo> {
    // 验证路径
    if (!fs.existsSync(projectPath)) {
      throw new Error(`项目路径不存在: ${projectPath}`);
    }

    const stat = fs.statSync(projectPath);
    if (!stat.isDirectory()) {
      throw new Error('指定的路径不是一个目录');
    }

    // 扫描文件
    const files = this.scanFiles(projectPath);

    // 识别语言
    const language = this.detectLanguage(files);

    // 解析依赖
    const dependencies = this.parseDependencies(projectPath, language);

    // 计算复杂度
    const complexity = this.calculateComplexity(files);

    // 确定项目类型
    const projectType = this.determineProjectType(files);

    // 估算学习时间
    const estimatedLearningTime = this.estimateLearningTime(files, complexity);

    return {
      name: path.basename(projectPath),
      language,
      type: projectType,
      rootPath: projectPath,
      files,
      dependencies,
      complexity,
      estimatedLearningTime
    };
  }

  getFileContent(filePath: string): string {
    return fs.readFileSync(filePath, 'utf-8');
  }

  private scanFiles(projectPath: string): FileInfo[] {
    const files: FileInfo[] = [];
    this.walkDir(projectPath, projectPath, files);
    return files;
  }

  private walkDir(dir: string, rootPath: string, files: FileInfo[]): void {
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relativePath = path.relative(rootPath, fullPath);

        // 排除模式
        if (EXCLUDE_PATTERNS.some(p => entry.name === p || entry.name.match(new RegExp(p.replace('*', '.*'))))) {
          continue;
        }

        if (entry.isDirectory()) {
          this.walkDir(fullPath, rootPath, files);
        } else if (entry.isFile()) {
          try {
            const stat = fs.statSync(fullPath);
            // 跳过大于1MB的文件
            if (stat.size > 1024 * 1024) { continue; }

            files.push({
              path: relativePath,
              name: entry.name,
              type: this.determineFileType(entry.name),
              size: stat.size,
              language: this.detectFileLanguage(entry.name),
              dependencies: [],
              lastModified: stat.mtime,
              isTest: this.isTestFile(entry.name),
              isConfig: CONFIG_FILE_NAMES.includes(entry.name)
            });
          } catch {
            // 跳过无法读取的文件
          }
        }
      }
    } catch {
      // 跳过无法读取的目录
    }
  }

  private determineFileType(fileName: string): FileType {
    const ext = path.extname(fileName).toLowerCase();
    if (CONFIG_FILE_NAMES.includes(fileName)) { return FileType.CONFIG; }
    if (['.md', '.txt', '.doc', '.pdf'].includes(ext)) { return FileType.DOCUMENTATION; }
    if (this.isTestFile(fileName)) { return FileType.TEST; }
    if (['.json', '.xml', '.yaml', '.yml', '.properties', '.env'].includes(ext)) { return FileType.RESOURCE; }
    if (['.sh', '.bat', '.ps1', '.cmd'].includes(ext)) { return FileType.SCRIPT; }
    return FileType.SOURCE;
  }

  private detectFileLanguage(fileName: string): ProgrammingLanguage {
    const ext = path.extname(fileName).toLowerCase();
    return LANG_EXTENSIONS[ext] || ProgrammingLanguage.UNKNOWN;
  }

  private isTestFile(fileName: string): boolean {
    const lower = fileName.toLowerCase();
    return lower.includes('test') || lower.includes('spec');
  }

  private detectLanguage(files: FileInfo[]): ProgrammingLanguage {
    // 先根据配置文件检测
    const configNames = files.filter(f => f.isConfig).map(f => f.name);
    if (configNames.includes('pom.xml') || configNames.includes('build.gradle')) {
      return ProgrammingLanguage.JAVA;
    }
    if (configNames.includes('requirements.txt') || configNames.includes('setup.py') || configNames.includes('pyproject.toml')) {
      return ProgrammingLanguage.PYTHON;
    }
    if (configNames.includes('package.json')) {
      return ProgrammingLanguage.TYPESCRIPT;
    }
    if (configNames.includes('go.mod')) {
      return ProgrammingLanguage.GO;
    }
    if (configNames.includes('Cargo.toml')) {
      return ProgrammingLanguage.RUST;
    }

    // 统计源代码文件
    const counts: Map<ProgrammingLanguage, number> = new Map();
    for (const file of files) {
      if (file.type === FileType.SOURCE && file.language !== ProgrammingLanguage.UNKNOWN) {
        counts.set(file.language, (counts.get(file.language) || 0) + 1);
      }
    }

    let maxCount = 0;
    let primary = ProgrammingLanguage.UNKNOWN;
    for (const [lang, count] of counts.entries()) {
      if (count > maxCount) {
        maxCount = count;
        primary = lang;
      }
    }

    return primary;
  }

  private parseDependencies(projectPath: string, language: ProgrammingLanguage): Dependency[] {
    const deps: Dependency[] = [];

    try {
      if (language === ProgrammingLanguage.JAVA) {
        const pomPath = path.join(projectPath, 'pom.xml');
        if (fs.existsSync(pomPath)) {
          const content = fs.readFileSync(pomPath, 'utf-8');
          const regex = /<dependency>\s*<groupId>(.*?)<\/groupId>\s*<artifactId>(.*?)<\/artifactId>\s*(?:<version>(.*?)<\/version>)?/g;
          let match;
          while ((match = regex.exec(content)) !== null) {
            deps.push({
              name: `${match[1]}:${match[2]}`,
              version: match[3] || 'LATEST',
              type: 'maven',
              isDevDependency: false
            });
          }
        }
      }

      if (language === ProgrammingLanguage.PYTHON) {
        const reqPath = path.join(projectPath, 'requirements.txt');
        if (fs.existsSync(reqPath)) {
          const lines = fs.readFileSync(reqPath, 'utf-8').split('\n')
            .filter(l => l.trim() && !l.startsWith('#'));
          for (const line of lines) {
            const match = line.match(/^([a-zA-Z0-9_-]+)(?:==(.+))?$/);
            if (match) {
              deps.push({
                name: match[1],
                version: match[2] || 'LATEST',
                type: 'pip',
                isDevDependency: false
              });
            }
          }
        }
      }

      if (language === ProgrammingLanguage.JAVASCRIPT || language === ProgrammingLanguage.TYPESCRIPT) {
        const pkgPath = path.join(projectPath, 'package.json');
        if (fs.existsSync(pkgPath)) {
          const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
          if (pkg.dependencies) {
            for (const [name, version] of Object.entries(pkg.dependencies)) {
              deps.push({ name, version: version as string, type: 'npm', isDevDependency: false });
            }
          }
          if (pkg.devDependencies) {
            for (const [name, version] of Object.entries(pkg.devDependencies)) {
              deps.push({ name, version: version as string, type: 'npm', isDevDependency: true });
            }
          }
        }
      }
    } catch {
      // 忽略依赖解析错误
    }

    return deps;
  }

  private calculateComplexity(files: FileInfo[]): ComplexityLevel {
    const count = files.length;
    if (count < 10) { return ComplexityLevel.SIMPLE; }
    if (count < 50) { return ComplexityLevel.MEDIUM; }
    if (count < 200) { return ComplexityLevel.COMPLEX; }
    return ComplexityLevel.VERY_COMPLEX;
  }

  private determineProjectType(files: FileInfo[]): ProjectType {
    const names = files.map(f => f.name.toLowerCase());
    if (names.some(f => f.includes('controller') || f.includes('router') || f.includes('api'))) {
      return ProjectType.API_SERVICE;
    }
    if (names.some(f => f.includes('cli') || f.includes('main'))) {
      return ProjectType.CLI_TOOL;
    }
    if (names.some(f => f.includes('lib'))) {
      return ProjectType.LIBRARY;
    }
    return ProjectType.UNKNOWN;
  }

  private estimateLearningTime(files: FileInfo[], complexity: ComplexityLevel): number {
    const sourceCount = files.filter(f => f.type === FileType.SOURCE).length;
    const baseTime = 300; // 5分钟/文件
    const multiplier = {
      [ComplexityLevel.SIMPLE]: 1,
      [ComplexityLevel.MEDIUM]: 1.5,
      [ComplexityLevel.COMPLEX]: 2,
      [ComplexityLevel.VERY_COMPLEX]: 2.5
    }[complexity];
    return sourceCount * baseTime * multiplier;
  }
}