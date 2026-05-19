# 技术栈说明

## 选型

| 层 | 技术 | 原因 |
|---|---|---|
| 运行时 | Node.js (v24) | 已有环境，无需额外安装 |
| 剪贴板 | PowerShell 命令 | Windows 自带，无依赖 |
| UI 框架 | React 19 + Vite 8 | 组件化、快速开发 |
| 样式 | Tailwind CSS 4 | 快速定制主题 |
| 后端 | Express | 轻量 HTTP 服务，提供 API |
| 存储 | JSON 文件 | 零依赖，满足数据量需求 |
| 窗口 | 浏览器 App 模式 | `msedge --app=` 实现无边框窗口 |
| 类型 | TypeScript | 仅前端使用 |

## 为什么不用 Electron

Electron 二进制（~100MB）托管在 GitHub，当前网络环境无法下载。改用 Node.js + PowerShell + 浏览器 App 模式，核心能力完全等价：
- 剪贴板读写 → PowerShell `Get-Clipboard` / `Set-Clipboard`
- 桌面窗口 → Edge/Chrome `--app` 模式（无地址栏、无标签页）
- 托盘图标 → 最小化到任务栏即可，Windows 原生支持

## 项目结构

```
历史粘贴小工具/
├── CLAUDE.md
├── docs/
│   ├── requirements.md
│   ├── tech-stack.md
│   ├── design-spec.md
│   ├── architecture.md
│   └── dev-plan.md
├── dev-logs/
│   └── YYYY-MM-DD.md
├── server/                   # Node.js 后端
│   └── index.js              # HTTP 服务 + 剪贴板轮询 + JSON 存储
├── src/                      # React 前端
│   ├── App.tsx
│   ├── main.tsx
│   └── styles/index.css
├── package.json
├── vite.config.ts
├── start.bat                 # 一键启动脚本
└── tsconfig.json
```

## 开发命令

| 命令 | 说明 |
|---|---|
| `npm run dev` | 启动开发模式（Vite 前端热更新） |
| `npm run server` | 启动后端服务 |
| `npm run build` | 构建前端生产版本 |
| `start.bat` | 一键启动（构建 + 服务器 + 窗口） |
