"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProjectParser = void 0;
const fs = require("fs");
const path = require("path");
const types_1 = require("./types");

const EXCLUDE_PATTERNS = ['node_modules', '.git', '.idea', '.vscode', '__pycache__', '.pytest_cache', 'dist', 'build', 'target', '.vscode-test'];
const CONFIG_FILE_NAMES = ['package.json', 'pom.xml', 'build.gradle', 'tsconfig.json', '.gitignore', 'requirements.txt', 'go.mod', 'Cargo.toml', 'setup.py', 'setup.cfg', 'pyproject.toml', 'Makefile'];
const LANG_EXTENSIONS = {
    '.java': types_1.ProgrammingLanguage.JAVA, '.py': types_1.ProgrammingLanguage.PYTHON,
    '.js': types_1.ProgrammingLanguage.JAVASCRIPT, '.jsx': types_1.ProgrammingLanguage.JAVASCRIPT,
    '.ts': types_1.ProgrammingLanguage.TYPESCRIPT, '.tsx': types_1.ProgrammingLanguage.TYPESCRIPT,
    '.go': types_1.ProgrammingLanguage.GO, '.cpp': types_1.ProgrammingLanguage.CPP,
    '.cc': types_1.ProgrammingLanguage.CPP, '.cxx': types_1.ProgrammingLanguage.CPP,
    '.c': types_1.ProgrammingLanguage.C, '.rs': types_1.ProgrammingLanguage.RUST,
    '.rb': types_1.ProgrammingLanguage.RUBY, '.php': types_1.ProgrammingLanguage.PHP
};

class ProjectParser {
    async parse(projectPath) {
        if (!fs.existsSync(projectPath)) { throw new Error(`项目路径不存在: ${projectPath}`); }
        const stat = fs.statSync(projectPath);
        if (!stat.isDirectory()) { throw new Error('指定的路径不是一个目录'); }
        const files = this.scanFiles(projectPath);
        const language = this.detectLanguage(files);
        const dependencies = this.parseDependencies(projectPath, language);
        const complexity = this.calculateComplexity(files);
        const projectType = this.determineProjectType(files);
        const estimatedLearningTime = this.estimateLearningTime(files, complexity);
        return { name: path.basename(projectPath), language, type: projectType, rootPath: projectPath, files, dependencies, complexity, estimatedLearningTime };
    }

    getFileContent(filePath) { return fs.readFileSync(filePath, 'utf-8'); }

    scanFiles(projectPath) {
        const files = [];
        this.walkDir(projectPath, projectPath, files);
        return files;
    }

    walkDir(dir, rootPath, files) {
        try {
            const entries = fs.readdirSync(dir, { withFileTypes: true });
            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);
                const relativePath = path.relative(rootPath, fullPath);
                if (EXCLUDE_PATTERNS.some(p => entry.name === p)) { continue; }
                if (entry.isDirectory()) { this.walkDir(fullPath, rootPath, files); }
                else if (entry.isFile()) {
                    try {
                        const stat = fs.statSync(fullPath);
                        if (stat.size > 1024 * 1024) { continue; }
                        files.push({
                            path: relativePath, name: entry.name,
                            type: this.determineFileType(entry.name), size: stat.size,
                            language: this.detectFileLanguage(entry.name), dependencies: [],
                            lastModified: stat.mtime, isTest: this.isTestFile(entry.name),
                            isConfig: CONFIG_FILE_NAMES.includes(entry.name)
                        });
                    } catch (e) { /* skip */ }
                }
            }
        } catch (e) { /* skip */ }
    }

    determineFileType(fileName) {
        const ext = path.extname(fileName).toLowerCase();
        if (CONFIG_FILE_NAMES.includes(fileName)) { return types_1.FileType.CONFIG; }
        if (['.md', '.txt', '.doc', '.pdf'].includes(ext)) { return types_1.FileType.DOCUMENTATION; }
        if (this.isTestFile(fileName)) { return types_1.FileType.TEST; }
        if (['.json', '.xml', '.yaml', '.yml', '.properties', '.env'].includes(ext)) { return types_1.FileType.RESOURCE; }
        if (['.sh', '.bat', '.ps1', '.cmd'].includes(ext)) { return types_1.FileType.SCRIPT; }
        return types_1.FileType.SOURCE;
    }

    detectFileLanguage(fileName) {
        const ext = path.extname(fileName).toLowerCase();
        return LANG_EXTENSIONS[ext] || types_1.ProgrammingLanguage.UNKNOWN;
    }

    isTestFile(fileName) {
        const lower = fileName.toLowerCase();
        return lower.includes('test') || lower.includes('spec');
    }

    detectLanguage(files) {
        const configNames = files.filter(f => f.isConfig).map(f => f.name);
        if (configNames.includes('pom.xml') || configNames.includes('build.gradle')) { return types_1.ProgrammingLanguage.JAVA; }
        if (configNames.includes('requirements.txt') || configNames.includes('setup.py') || configNames.includes('pyproject.toml')) { return types_1.ProgrammingLanguage.PYTHON; }
        if (configNames.includes('package.json')) { return types_1.ProgrammingLanguage.TYPESCRIPT; }
        if (configNames.includes('go.mod')) { return types_1.ProgrammingLanguage.GO; }
        if (configNames.includes('Cargo.toml')) { return types_1.ProgrammingLanguage.RUST; }
        const counts = new Map();
        for (const file of files) {
            if (file.type === types_1.FileType.SOURCE && file.language !== types_1.ProgrammingLanguage.UNKNOWN) {
                counts.set(file.language, (counts.get(file.language) || 0) + 1);
            }
        }
        let maxCount = 0, primary = types_1.ProgrammingLanguage.UNKNOWN;
        for (const [lang, count] of counts.entries()) {
            if (count > maxCount) { maxCount = count; primary = lang; }
        }
        return primary;
    }

    parseDependencies(projectPath, language) {
        const deps = [];
        try {
            if (language === types_1.ProgrammingLanguage.JAVA) {
                const pomPath = path.join(projectPath, 'pom.xml');
                if (fs.existsSync(pomPath)) {
                    const content = fs.readFileSync(pomPath, 'utf-8');
                    const regex = /<dependency>\s*<groupId>(.*?)<\/groupId>\s*<artifactId>(.*?)<\/artifactId>\s*(?:<version>(.*?)<\/version>)?/g;
                    let match;
                    while ((match = regex.exec(content)) !== null) {
                        deps.push({ name: `${match[1]}:${match[2]}`, version: match[3] || 'LATEST', type: 'maven', isDevDependency: false });
                    }
                }
            }
            if (language === types_1.ProgrammingLanguage.PYTHON) {
                const reqPath = path.join(projectPath, 'requirements.txt');
                if (fs.existsSync(reqPath)) {
                    const lines = fs.readFileSync(reqPath, 'utf-8').split('\n').filter(l => l.trim() && !l.startsWith('#'));
                    for (const line of lines) {
                        const match = line.match(/^([a-zA-Z0-9_-]+)(?:==(.+))?$/);
                        if (match) { deps.push({ name: match[1], version: match[2] || 'LATEST', type: 'pip', isDevDependency: false }); }
                    }
                }
            }
            if (language === types_1.ProgrammingLanguage.JAVASCRIPT || language === types_1.ProgrammingLanguage.TYPESCRIPT) {
                const pkgPath = path.join(projectPath, 'package.json');
                if (fs.existsSync(pkgPath)) {
                    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
                    if (pkg.dependencies) { for (const [name, version] of Object.entries(pkg.dependencies)) { deps.push({ name, version, type: 'npm', isDevDependency: false }); } }
                    if (pkg.devDependencies) { for (const [name, version] of Object.entries(pkg.devDependencies)) { deps.push({ name, version, type: 'npm', isDevDependency: true }); } }
                }
            }
        } catch (e) { /* ignore */ }
        return deps;
    }

    calculateComplexity(files) {
        const count = files.length;
        if (count < 10) { return types_1.ComplexityLevel.SIMPLE; }
        if (count < 50) { return types_1.ComplexityLevel.MEDIUM; }
        if (count < 200) { return types_1.ComplexityLevel.COMPLEX; }
        return types_1.ComplexityLevel.VERY_COMPLEX;
    }

    determineProjectType(files) {
        const names = files.map(f => f.name.toLowerCase());
        if (names.some(f => f.includes('controller') || f.includes('router') || f.includes('api'))) { return types_1.ProjectType.API_SERVICE; }
        if (names.some(f => f.includes('cli') || f.includes('main'))) { return types_1.ProjectType.CLI_TOOL; }
        if (names.some(f => f.includes('lib'))) { return types_1.ProjectType.LIBRARY; }
        return types_1.ProjectType.UNKNOWN;
    }

    estimateLearningTime(files, complexity) {
        const sourceCount = files.filter(f => f.type === types_1.FileType.SOURCE).length;
        const baseTime = 300;
        const multiplier = { simple: 1, medium: 1.5, complex: 2, very_complex: 2.5 }[complexity] || 1;
        return sourceCount * baseTime * multiplier;
    }
}
exports.ProjectParser = ProjectParser;