# 古法编程学习插件 (Learning Plugin)

一款帮助初学者通过手动编写代码来学习编程的 VS Code 插件。

## ✨ 功能特性

- 📂 **智能项目解析** - 自动识别项目结构、语言和依赖
- 📝 **有序学习步骤** - 根据文件依赖关系生成合理的学习顺序
- 💡 **多层次代码提示** - 最小提示 → 部分提示 → 完整代码，逐步引导
- ✅ **实时代码验证** - 语法检查和代码相似度对比
- 📊 **学习进度追踪** - 可视化展示学习进度和统计数据
- 🏆 **学习报告** - 生成详细的学习报告

## 🚀 使用方法

### 安装

1. 克隆本仓库
2. 运行 `npm install` 安装依赖
3. 运行 `npm run compile` 编译项目
4. 按 `F5` 启动扩展开发主机

### 开始学习

1. 在扩展开发主机中，点击侧边栏的「古法编程」图标
2. 点击「加载项目」选择要学习的项目文件夹
3. 按照步骤提示，逐步编写代码
4. 使用「标记完成」记录进度

## 🛠️ 开发

```bash
# 安装依赖
npm install

# 编译
npm run compile

# 监听模式
npm run watch

# 打包
npm run package
```

## 📋 支持的语言

| 语言 | 扩展名 |
|------|--------|
| Java | `.java` |
| Python | `.py` |
| JavaScript | `.js`, `.jsx` |
| TypeScript | `.ts`, `.tsx` |
| Go | `.go` |
| C/C++ | `.c`, `.cpp`, `.cc`, `.cxx` |
| Rust | `.rs` |
| Ruby | `.rb` |
| PHP | `.php` |

## 📁 项目结构

```
├── src/
│   ├── extension.ts          # 插件主入口
│   ├── learningPanel.ts      # 学习面板 (Webview)
│   ├── progressProvider.ts   # 进度视图提供者
│   ├── projectParser.ts      # 项目解析器
│   ├── stepManager.ts        # 步骤管理器
│   ├── stepsProvider.ts      # 步骤视图提供者
│   ├── types.ts              # 类型定义
│   └── validationEngine.ts   # 验证引擎
├── media/
│   └── learning.svg          # 活动栏图标
├── package.json              # 插件配置
└── tsconfig.json             # TypeScript 配置
```

## 📄 许可证

MIT License