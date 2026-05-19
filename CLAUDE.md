# CLAUDE.md — 历史粘贴板项目指南

## 项目简介

一款 Windows 桌面历史粘贴板工具（Node.js + React + PowerShell），自动记录文字/图片复制历史，支持搜索、置顶、删除、按天清理。通过 Edge/Chrome App 模式呈现为无边框桌面窗口。

## 工作规范

### 核心原则
- **稳扎稳打**：按阶段推进，一个阶段完成并验证后再进入下一阶段
- **每阶段结束后**：更新 `dev-logs/YYYY-MM-DD.md`，记录完成事项和待办事项
- **遇到问题**：记录到当日日志的"问题与风险"章节
- **代码质量**：干净、可读、无冗余注释，不过度抽象

### 标准文档路径

| 文档 | 路径 |
|---|---|
| 产品需求 | [docs/requirements.md](docs/requirements.md) |
| 技术栈 | [docs/tech-stack.md](docs/tech-stack.md) |
| UI设计规范 | [docs/design-spec.md](docs/design-spec.md) |
| 架构设计 | [docs/architecture.md](docs/architecture.md) |
| 开发执行计划 | [docs/dev-plan.md](docs/dev-plan.md) |
| 开发日志 | [dev-logs/YYYY-MM-DD.md](dev-logs/) |

### 开发前必读
1. 先读 `docs/dev-plan.md` 确认当前阶段
2. 再读当日 `dev-logs/` 了解进展和待办
3. 执行任务前，对照 `docs/requirements.md` 和 `docs/design-spec.md` 确认规格
4. 涉及架构变更时，先更新 `docs/architecture.md`

### 开发流程
1. 开始某个阶段 → 更新 `dev-logs/` 标记 in_progress
2. 完成阶段内某步骤 → 打勾标记
3. 整阶段完成 → 验证功能，更新日志，标记 completed
4. 进入下一阶段

### 当前状态
- **进度**：核心功能已完成，可运行
- **启动方式**：双击 `start.bat` 或运行 `npm run start`
- **下一步**：用户手动验证 → 开机自启配置 → 应用图标
- **环境**：Windows 11, Node.js v24, npm 11
- **目录**：`d:\.minecraft\历史粘贴小工具\`
- **数据目录**：`%APPDATA%/clipboard-history/`

### 快速启动
```bash
# 开发模式（前端热更新 + 后端）
npm run dev      # 终端1：Vite dev server (port 5173)
npm run server   # 终端2：Node.js API server (port 21777)

# 生产模式（双击即可）
start.bat        # 构建前端 → 启动服务器 → 打开 Edge 窗口
```
