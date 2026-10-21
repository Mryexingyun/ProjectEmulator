# 古法编程学习插件（ProjectEmulator）

> 一款把**现成项目变成手写练习册**的 VS Code 扩展：选中任意代码仓库，插件会解析它的结构、生成一串有序的学习步骤，你从"最小提示"开始，一个文件一个文件地把整个项目重新敲出来。

「古法编程」= 不复制、不粘贴、不 AI 生成，**亲手把别人的项目重写一遍**，以此理解一个项目是如何从无到有长出来的。

**License MIT** · **TypeScript** · **VS Code ≥ 1.80** · **零运行时依赖**（只依赖 `vscode` API + Node `fs`/`path`）

---

## 目录

- [它解决什么问题](#它解决什么问题)
- [功能一览](#功能一览)
- [环境与安装](#环境与安装)
- [本地运行与调试](#本地运行与调试)
- [打包与发布](#打包与发布)
- [使用流程](#使用流程)
- [命令与视图速查](#命令与视图速查)
- [三级提示机制](#三级提示机制)
- [架构与模块](#架构与模块)
- [实现细节与算法阈值](#实现细节与算法阈值)
- [支持的语言](#支持的语言)
- [已知限制](#已知限制)
- [常见问题](#常见问题)
- [路线图](#路线图)
- [项目结构](#项目结构)
- [许可证](#许可证)

---

## 它解决什么问题

看开源项目时常见的困境：读得懂单个文件，却不知道**从哪个文件开始抄起**、也不知道自己写的和原版差在哪。

这个插件把"读项目"变成"重建项目"：

1. **解析**目标项目 → 得到语言、依赖、复杂度、预计学习时长；
2. **排序**成步骤序列（配置文件在前，源代码按路径推进）；
3. 每个步骤给出**三档提示**（只给文件名 → 只给关键结构行 → 给完整代码）；
4. 你写完后点**验证代码**，插件做括号配平、语言习惯检查，并与参考实现算**行级相似度**；
5. **标记完成**后自动跳到下一步，侧边栏实时显示进度条与累计学习时间，最后可导出**学习报告**页面。

## 功能一览

| 能力 | 说明 | 对应模块 |
|---|---|---|
| 📂 项目解析 | 递归扫描目录、识别语言/依赖/项目类型/复杂度，估算学习时长 | `src/projectParser.ts` |
| 📝 步骤生成 | 把 SOURCE/CONFIG 文件转成带提示、知识点、常见错误的步骤 | `src/stepManager.ts` |
| 💡 分级提示 | FULL / PARTIAL / MINIMAL 三档，按需解锁，避免直接看答案 | `src/stepManager.ts`、`src/learningPanel.ts` |
| ✅ 代码验证 | 括号栈检查 + Java/Python/JS 语言规则 + 行级 F1 相似度 | `src/validationEngine.ts` |
| 📊 进度追踪 | 侧边栏"学习步骤 / 学习进度"两个 TreeView，含 `█░` 文本进度条 | `src/stepsProvider.ts`、`src/progressProvider.ts` |
| 🏆 学习报告 | Webview 报告页：完成率、步骤明细、累计用时 | `src/extension.ts` |
| 🖥 学习面板 | 单例 Webview，展示任务描述/详解/知识点标签/常见错误/导航按钮 | `src/learningPanel.ts` |

## 环境与安装

| 依赖 | 版本要求 | 用途 |
|---|---|---|
| VS Code | ≥ 1.80（`engines.vscode: ^1.80.0`） | 宿主 |
| Node.js | 建议 20.x（`@types/node ^20.11.0`） | 编译与打包 |
| TypeScript | ^5.3.0（devDependency） | `tsc -p ./` 编译到 `out/` |
| @vscode/vsce | ^2.22.0（devDependency） | `vsce package` 打 `.vsix` |

```bash
# 1. 获取代码
git clone https://github.com/Mryexingyun/ProjectEmulator.git
cd ProjectEmulator

# 2. 安装依赖（package-lock.json 已提交，可直接 npm ci）
npm install

# 3. 编译，产物 out/extension.js（package.json 的 main 指向它）
npm run compile
```

> 插件包名是 `learning-plugin`，`displayName` 为「古法编程学习插件」，编译入口 `./out/extension.js`，扩展激活后会在侧边栏活动栏出现「古法编程」图标（`media/learning.svg`）。

## 本地运行与调试

仓库里**没有** `.vscode/launch.json`（`.gitignore` 也忽略了 `.vscode/`），所以直接按 `F5` 不会有扩展调试配置。首次运行请先在项目根目录新建 `.vscode/` 目录并放入下面两个文件。

`.vscode/tasks.json`

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "type": "npm",
      "script": "compile",
      "label": "npm: compile",
      "problemMatcher": "$tsc",
      "group": { "kind": "build", "isDefault": true }
    },
    {
      "type": "npm",
      "script": "watch",
      "label": "npm: watch",
      "problemMatcher": "$tsc-watch",
      "isBackground": true,
      "group": { "kind": "build", "isDefault": true }
    }
  ]
}
```

`.vscode/launch.json`

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "运行扩展开发主机",
      "type": "extensionHost",
      "request": "launch",
      "args": ["--extensionDevelopmentPath=${workspaceFolder}"],
      "outFiles": ["${workspaceFolder}/out/**/*.js"],
      "preLaunchTask": "npm: compile"
    }
  ]
}
```

操作步骤：

1. `npm install` → 按 `F5` 启动 **Extension Development Host**（扩展开发主机新窗口）；
2. 在新窗口点击活动栏的「古法编程」图标，或按 `Ctrl+Shift+P` 执行 `Learning: 加载项目`；
3. 选择一个**已有的代码项目文件夹**作为练习目标（建议先用 10～50 个文件的小项目）；
4. 插件弹出提示「项目 "xxx" 加载成功！共 N 个学习步骤」，同时自动打开学习面板并定位到第 1 步；
5. 在编辑器里手写该文件 → 点「✅ 标记完成」或执行 `Learning: 验证代码` 检查。

> 调试期建议另开终端跑 `npm run watch`，改完 TS 后在开发主机窗口按 `Ctrl+R` 即可重载扩展。

## 打包与发布

```bash
# 生成 learning-plugin-1.0.0.vsix（vscode:prepublish 会自动先 compile）
npm run package

# 本地安装验证
npm run install-local            # 等价于 code --install-extension learning-plugin-1.0.0.vsix

# 发布到 Marketplace：需先把 package.json 的 "publisher" 改成你申请到的发布者 ID
# （当前值为占位符 "learning-plugin"，未改名前 vsce publish 会失败）
npx @vscode/vsce publish
```

`.vscodeignore` 当前排除了 `.vscode/**`、`src/**`、`tsconfig.json`，因此 `.vsix` 内只包含 `out/`、`media/`、`package.json`、`README.md`、`LICENSE`。

## 使用流程

```mermaid
flowchart TD
    A[点击古法编程图标] --> B["Learning: 加载项目"]
    B --> C[ProjectParser.parse 扫描目录]
    C --> D[StepManager.generateSteps 生成步骤]
    D --> E[学习步骤 TreeView 列表]
    E --> F[点击某一步 → 学习面板 Webview]
    F --> G[选择提示档位 最小/部分/完整]
    G --> H[在编辑器手写代码]
    H --> I["Learning: 验证代码"]
    I --> J{有 error 级问题?}
    J -- 是 --> H
    J -- 否 --> K[标记完成 → 记录用时 → 自动下一步]
    K --> L{全部完成?}
    L -- 否 --> F
    L -- 是 --> M["Learning: 生成学习报告"]
```

## 命令与视图速查

`package.json → contributes.commands` 声明了 7 条命令，分类名均为 `Learning`；`extension.ts` 另外注册了 2 条未声明的命令（供 UI 调用，不会出现在命令面板）。

| 命令 ID | 面板标题 | 触发方式 | 作用 |
|---|---|---|---|
| `learning-plugin.loadProject` | 加载项目 | 命令面板 / 「学习步骤」视图标题栏 `+` | 选择文件夹 → 解析 → 生成步骤 → 打开面板第 1 步 |
| `learning-plugin.showSteps` | 显示学习步骤 | 命令面板 | 刷新步骤 TreeView |
| `learning-plugin.validateCode` | 验证代码 | 命令面板 / 面板按钮 | 校验当前编辑器文件与参考代码 |
| `learning-plugin.showProgress` | 显示学习进度 | 命令面板 | 刷新进度 TreeView |
| `learning-plugin.showReport` | 生成学习报告 | 命令面板 | 打开报告 Webview |
| `learning-plugin.nextStep` | 下一步 | 面板按钮 | 前进一个步骤 |
| `learning-plugin.prevStep` | 上一步 | 面板按钮 | 后退一个步骤 |
| `learning-plugin.openStep` | *（未声明）* | 点击步骤树节点 | 在面板中渲染该步骤详情 |
| `learning-plugin.markComplete` | *（未声明）* | 面板「✅ 标记完成」按钮 | 记录完成、累加用时、自动跳下一步 |

侧边栏视图（视图容器 `learning`，标题「古法编程」）：

| 视图 ID | 名称 | 内容 |
|---|---|---|
| `learningSteps` | 学习步骤 | 每个步骤一行，按难度着色：简单=绿、中等=黄、困难=红、专家=紫星标；已完成显示 `✓ 文件名 (已完成)` |
| `learningProgress` | 学习进度 | 四行：项目名 + `x/y 步骤 (z%)`、学习时间、当前进度百分比、`████░░░░░░` 文本进度条；未加载项目时显示「尚未加载项目」 |

> 当前 `contributes` 中没有 `keybindings`（无默认快捷键）也没有 `configuration`（**没有任何设置项**），全部行为由内置阈值决定。

## 三级提示机制

每个步骤预生成三档提示，在面板里通过按钮切换，档位默认从「最小提示」开始：

| 档位 | 内容 | 设计意图 |
|---|---|---|
| 🔍 `minimal` 最小提示 | 仅 `创建文件: <文件名>` + 任务描述 | 只知道要写哪个文件，结构全靠自己想 |
| 📋 `partial` 部分提示 | 抽取「关键结构行」：以 `import / package / from / class / def / function / func / fn / public / private / protected / const / let / export / #include` 开头的行 | 给出骨架，让你填实现 |
| 📄 `full` 完整代码 | 该文件的**原文全部内容** | 兜底参考（也用于相似度对比基准） |

若文件读取失败或内容为空，关键结构行会回退为注释 `// 请编写代码`。

## 架构与模块

```mermaid
graph LR
    subgraph VSCode[VS Code 扩展宿主]
        EXT[extension.ts<br/>命令注册与状态编排]
        SP[stepsProvider.ts<br/>步骤 TreeView]
        PP[progressProvider.ts<br/>进度 TreeView]
        LP[learningPanel.ts<br/>Webview 面板]
        RP[report Webview<br/>extension.ts 内联]
    end
    subgraph Core[核心引擎]
        PARSE[projectParser.ts<br/>目录扫描/语言/依赖/复杂度]
        STEP[stepManager.ts<br/>步骤生成/提示/知识点]
        VAL[validationEngine.ts<br/>语法检查/相似度]
    end
    TYPES[types.ts<br/>枚举与接口]
    FS[(磁盘上的目标项目)]

    EXT --> PARSE
    EXT --> STEP
    EXT --> VAL
    PARSE --> FS
    STEP --> FS
    PARSE --> TYPES
    STEP --> TYPES
    VAL --> TYPES
    EXT --> SP
    EXT --> PP
    EXT --> LP
    LP -->|postMessage| EXT
    SP -->|openStep| EXT
```

| 模块 | 关键导出 | 职责要点 |
|---|---|---|
| `types.ts` | `ProgrammingLanguage`、`ProjectType`、`ComplexityLevel`、`FileType`、`HintLevel`、`DifficultyLevel`、`ErrorSeverity`；`FileInfo`/`ProjectInfo`/`Step`/`Hint`/`ValidationResult`/`Progress`/`LearningReport` 等接口 | 全域类型定义（其中 `Progress`、`Achievement`、`ProjectSummary` 等接口已定义但尚未被持久化逻辑使用） |
| `projectParser.ts` | `ProjectParser.parse()` / `getFileContent()` | 递归扫描、分类、语言与依赖识别、复杂度与学习时长估算 |
| `stepManager.ts` | `StepManager.generateSteps()` / `getStep()` / `getNextStep()` / `getPrevStep()` / `getHint()` / `getTotalSteps()` | 步骤排序、内容读取、提示/知识点/常见错误/难度/耗时生成 |
| `validationEngine.ts` | `ValidationEngine.validate()` / `syntaxCheck()` / `calculateSimilarity()` | 返回 `ValidationResult{isValid, syntaxErrors, similarityScore, warnings, suggestions}` |
| `stepsProvider.ts` | `StepsProvider`、`StepTreeItem` | 维护 `steps` 与 `completedSteps: Set<number>`，提供 `setSteps/markStepCompleted/isStepCompleted/getCompletedCount` |
| `progressProvider.ts` | `ProgressProvider`、`ProgressTreeItem` | `updateProgress(project, total, completed, seconds)` 渲染统计行与文本进度条 |
| `learningPanel.ts` | `LearningPanel`（单例 `currentPanel`） | Webview 欢迎页/步骤页；接收 `showHint/validateCode/nextStep/prevStep/markComplete` 消息 |

## 实现细节与算法阈值

插件没有任何可配置项，以下阈值全部硬编码，理解它们有助于判断「为什么我的项目被这样拆解」。

### 1. 目录扫描（`projectParser.ts`）

| 规则 | 具体值 |
|---|---|
| 排除目录/文件 | `node_modules`、`.git`、`.idea`、`.vscode`、`__pycache__`、`.pytest_cache`、`dist`、`build`、`target`、`*.pyc`、`*.class`、`.vscode-test` |
| 大文件跳过 | 单文件 **> 1 MB** 不纳入解析 |
| 异常处理 | 读不了的目录/文件静默跳过（`try/catch` 吞掉） |
| 配置文件白名单 | `package.json`、`pom.xml`、`build.gradle`、`tsconfig.json`、`.gitignore`、`requirements.txt`、`go.mod`、`Cargo.toml`、`setup.py`、`setup.cfg`、`pyproject.toml`、`Makefile` |

### 2. 文件类型判定（自上而下，命中即返回）

| 顺序 | 条件 | 结果 `FileType` |
|---|---|---|
| 1 | 文件名命中配置白名单 | `config` |
| 2 | 扩展名 `.md` `.txt` `.doc` `.pdf` | `documentation` |
| 3 | 文件名（小写）含 `test` 或 `spec` | `test` |
| 4 | 扩展名 `.json` `.xml` `.yaml` `.yml` `.properties` `.env` | `resource` |
| 5 | 扩展名 `.sh` `.bat` `.ps1` `.cmd` | `script` |
| 6 | 其余 | `source` |

> 只有 `source` 与 `config` 会生成学习步骤，`test`/`resource`/`script`/`documentation` 不会出现在步骤列表里。

### 3. 主语言判定

优先级：**配置文件 > 源码文件计数众数**

1. 存在 `pom.xml`/`build.gradle` → Java；`requirements.txt`/`setup.py`/`pyproject.toml` → Python；`package.json` → **TypeScript**（即使项目实际是纯 JS）；`go.mod` → Go；`Cargo.toml` → Rust；
2. 否则统计所有 `source` 文件扩展名的出现次数，取最多的一个；
3. 都没有 → `unknown`。

### 4. 依赖解析

| 语言 | 来源文件 | 解析方式 |
|---|---|---|
| Java | `pom.xml` | 正则抓 `<dependency>` 的 `groupId`/`artifactId`/可选 `version`，名称拼成 `group:artifact`，缺版本记作 `LATEST`，`type=maven` |
| Python | `requirements.txt` | 忽略空行与 `#` 注释，匹配 `name==version`，`type=pip` |
| JS/TS | `package.json` | `dependencies` 与 `devDependencies` 全部展开，后者标记 `isDevDependency=true`，`type=npm` |

> 说明：`FileInfo.dependencies` 字段目前恒为空数组，文件级依赖关系尚未参与步骤排序。

### 5. 复杂度、项目类型与时间估算

| 指标 | 计算方式 |
|---|---|
| 复杂度 | 按文件总数：`<10` simple、`<50` medium、`<200` complex、`≥200` very_complex |
| 项目类型 | 文件名启发式：含 `controller`/`router`/`api` → `api_service`；含 `cli`/`main` → `cli_tool`；含 `lib` → `library`；否则 `unknown` |
| 预计学习时长（秒） | `source 文件数 × 300 × 复杂度系数`，系数分别为 1 / 1.5 / 2 / 2.5 |

### 6. 步骤生成（`stepManager.ts`）

- 过滤出 `source` + `config` 文件；
- 排序方法名为 `topologicalSort`，**实际实现是两段排序**：配置文件按 `pom.xml → package.json → build.gradle → requirements.txt → go.mod → Cargo.toml` 的优先级排序（白名单外的配置文件统一置于其后），源代码文件再按 `path.localeCompare` 字典序排列；
- `id` 从 1 开始连续编号；`step.dependencies` 恒为 `[]`；`isOptional` 恒为 `false`；
- **难度**按参考代码行数：`<20` easy、`<50` medium、`<100` hard、`≥100` expert（空文件视为 easy）；
- **单步预计时间** = 行数 × 15 秒（空文件 60 秒）；
- **知识点**由关键字命中：`import`/`require(`/`#include` → 模块导入；`class` → 面向对象编程；`function`/`def`/`func` → 函数定义；`async`/`await` → 异步编程；`try`/`catch`/`except` → 异常处理；配置文件额外给出构建系统与依赖管理相关知识点；
- **常见错误**按文件类型与后缀给出（如 Java 的"类名与文件名不一致""分号遗漏"，Python 的"缩进错误""缺少冒号"，JS/TS 的"未声明变量"）。

### 7. 代码验证（`validationEngine.ts`）

`isValid` 的判定标准是：**不存在 `severity === "error"` 的问题**，warning 不影响通过。

| 检查项 | 触发条件 | 级别 |
|---|---|---|
| 空文件 | 内容 `trim()` 后为空（此时直接返回，不再执行其他检查） | warning |
| 括号配平 | 全文用栈匹配 `()`、`{}`、`[]`，遇到不匹配或栈非空 | **error** |
| Java 类声明 | `public class` 行内无 `{` 且下一行不以 `{` 开头 | warning |
| Python 缩进 | 前导空格数既不是 4 也不是 2 的倍数 | warning |
| Python 冒号 | `def/class/if/for/while/else/elif/try/except/finally` 行未以 `:` 结尾 | **error** |
| JS/TS 变量 | 行以 `var ` 开头，提示改用 `let/const` | warning |
| 相似度 | 用户代码与参考代码做**行级 F1**：两侧各自 `trim` 并去空行，`precision = match/userLines`，`recall = match/sourceLines`，`score = 2PR/(P+R)`；`< 0.3` 提示"可能遗漏了重要部分" | warning |
| 附加建议 | 代码中不含 `//`、`#`、`/*` → 建议补注释；字符长度不足参考代码 50% → 提示可能遗漏 | info |

验证交互：通过时提示「✅ 代码验证通过！相似度: N%」；失败时把所有 error 逐行拼成「第 X 行: 消息」以错误提示输出，warning 与建议再逐条弹出。

### 8. 进度与用时

- `openStep()` 记录 `stepStartTime = Date.now()`；`markComplete()` 时把 `(now - stepStartTime)/1000` 累加到 `totalTimeSpent`；
- 「当前步骤」的推断方式是 `已完成数量 + 1`，因此**跳步操作与真实进度可能错位**；
- 进度数据只存在内存（`Set<number>` + 若干模块级变量），**没有写入 `globalState` / `workspaceState`**。

## 支持的语言

| 语言 | 解析器识别的扩展名 | 校验器是否有专用规则 |
|---|---|---|
| Java | `.java` | ✅ `checkJava` |
| Python | `.py` | ✅ `checkPython` |
| JavaScript | `.js` `.jsx` | ✅ `checkJS` |
| TypeScript | `.ts` `.tsx` | ✅ `checkJS` |
| Go | `.go` | ❌ 仅解析 |
| C | `.c` | ❌ 仅解析 |
| C++ | `.cpp` `.cc` `.cxx` | ❌ 仅解析 |
| Rust | `.rs` | ❌ 仅解析 |
| Ruby | `.rb` | ❌ 仅解析 |
| PHP | `.php` | ❌ 仅解析 |

> 注意：编辑器语言 → 校验语言的映射表（`extension.ts` 的 `detectLanguage`）只覆盖 java/python/javascript/typescript/go/cpp/c/rust，**不含 Ruby 与 PHP**，这两类文件校验时按 `unknown` 走通用括号检查。

## 已知限制

诚实说明当前版本（v1.0.0）的行为边界，避免使用时踩坑：

1. **进度不持久化**：完成状态、用时只保存在内存。关闭窗口或重新加载 VS Code 后进度归零；`types.ts` 中定义的 `Progress`、`Achievement`、`ProjectSummary` 等接口尚无对应的持久化实现。
2. **验证基准可能错位**：`validateCode` 取的是「已完成步骤数 + 1」那个步骤的原文作为参考代码，而不是当前打开文件对应的步骤。若该步骤不存在（例如全部完成后再次验证），参考代码会回退成当前文件内容本身，此时**相似度恒为 100%**。
3. **上一步/下一步依赖完成数**：导航逻辑用 `getCompletedCount() + 1` 推断当前位置，因此不支持真正的自由跳转。
4. **Webview 转义不完整**：`LearningPanel.escapeHtml()` 中 `&`、`<`、`>`、`"` 的替换是**恒等替换**（替换回自身），仅 `'` 被转成 `&#39;`。文件名/代码片段直接插入 HTML，理论上存在 Webview 标记注入风险（面板仅启用 `enableScripts`，无 `localResourceRoots`/CSP 限制）。
5. **`createOrShow(extensionUri)` 的参数未被使用**：面板内没有做 `webview.asWebviewUri` 转换，因此暂时无法展示本地图片等资源。
6. **`npm run lint` 会失败**：脚本引用 `eslint`，但 `devDependencies` 里没有 `eslint` / `@typescript-eslint/*`，需要自行安装后方可使用。
7. **语法检查是启发式的**：括号配平不理解字符串、注释、字符字面量与模板串；Python 的"行尾必须有冒号"会误判多行表达式或以注释结尾的行。合法代码被判 error 是已知可能，此时可用「标记完成」跳过。
8. **练习覆盖不全**：`test`/`resource`/`script`/`documentation` 类文件（YAML、SQL、Dockerfile、`*.md`、`*.sh` 等）不会生成步骤。
9. **解析为同步 I/O**：`readdirSync/statSync/readFileSync` 一次性遍历整个项目（有 1 MB/文件上限、无并发分片），超大仓库会阻塞扩展宿主。
10. **空态缺少引导**：未声明 `viewsWelcome`，未加载项目时「学习步骤」视图是一片空白。

## 常见问题

**Q：按 `F5` 提示找不到调试配置？**
A：仓库未提供 `.vscode/launch.json`，请按[本地运行与调试](#本地运行与调试)中的 JSON 手动创建（同时创建 `tasks.json`，并把 `.vscode/` 从 `.gitignore` 中移除以便提交）。

**Q：加载完项目后步骤数是 0？**
A：说明该项目里除排除项外，没有判定为 `source`/`config` 的文件。常见于纯文档仓库、纯静态页面（`.html` 会被判为 `source`，但若只有图片/资源则没有步骤）、或所有文件名都含 `test`/`spec`。

**Q：提示「请先打开一个代码文件」？**
A：`validateCode` 读取的是 `window.activeTextEditor`。请把焦点切到手写代码的编辑器再执行命令。

**Q：相似度一直显示 100% 或 0%？**
A：100% 多半是参考基准回退成了当前文件（见已知限制第 2 条）；0% 通常是空行/缩进差异过大导致行级精确匹配全部落空——本插件做的是 **trim 后的整行相等匹配**，不忽略空白之外的差异。

**Q：能同时学习多个项目吗？**
A：不能。步骤、进度、用时都是单项目全局状态，重新加载会覆盖。

**Q：`vsce package` 报缺字段？**
A：`package.json` 目前没有 `repository`/`bugs`/`icon` 字段，vsce 会给出警告；发布到 Marketplace 还需把 `publisher` 换成你申请的发布者 ID，并配置 `VSCE_PAT`。

## 路线图

- [ ] 用 `context.globalState` 持久化 `Progress`，支持多项目列表与断点续学
- [ ] 基于 `import`/`require` 解析实现**真正的拓扑排序**，让被依赖文件先学
- [ ] 验证时按「当前编辑器文件路径」匹配步骤，消除基准错位
- [ ] 阈值可配置：新增 `contributes.configuration`（排除规则、难度分档、相似度告警线）
- [ ] 补齐 `escapeHtml` 并加上 CSP（`webview.cspSource`）
- [ ] 增加 `viewsWelcome` 空态引导、为 `openStep`/`markComplete` 补命令声明与快捷键
- [ ] 引入 `@vscode/test-electron` 单测，加入 `eslint` 依赖修复 `npm run lint`
- [ ] 更多语言规则（Go / Rust / C#）、相似度 diff 视图、报告导出 Markdown
- [ ] GitHub Actions 自动构建 `.vsix` 并附件到 Release

## 项目结构

```
ProjectEmulator/
├── .gitignore                    # 忽略 node_modules/、out/、*.vsix、.vscode/ 等
├── .vscodeignore                 # 打包排除 .vscode/、src/、tsconfig.json
├── LICENSE                       # MIT
├── README.md
├── package.json                  # 扩展清单：命令、视图、菜单、脚本、devDependencies
├── package-lock.json
├── tsconfig.json                 # commonjs / ES2020 / strict / rootDir=src → outDir=out
├── media/
│   └── learning.svg              # 活动栏图标
└── src/
    ├── extension.ts              # activate、9 条命令、加载/验证/报告/导航/标记完成
    ├── types.ts                  # 7 个枚举 + 10 余个接口
    ├── projectParser.ts          # 扫描、语言/依赖/复杂度/类型/时长
    ├── stepManager.ts            # 步骤排序与内容生成、三级提示
    ├── validationEngine.ts       # 括号栈、语言规则、行级 F1 相似度
    ├── stepsProvider.ts          # 学习步骤 TreeDataProvider
    ├── progressProvider.ts       # 学习进度 TreeDataProvider
    └── learningPanel.ts          # 学习面板 Webview（欢迎页 / 步骤页）
```

## 许可证

基于 [MIT License](LICENSE) 开源，可自由用于学习与二次分发。

---

如果这个项目帮你重新读懂了一个仓库，欢迎点个 ⭐；发现问题或想加语言规则，直接提 Issue / PR。




