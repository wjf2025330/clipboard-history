# 架构设计

## 系统架构

```
┌─────────────────────────────────────────┐
│           Windows 系统                    │
│                                          │
│  ┌──────────────┐    ┌───────────────┐   │
│  │  PowerShell  │    │  浏览器 App   │   │
│  │  (剪贴板读写) │    │  模式窗口     │   │
│  └──────┬───────┘    └───────▲───────┘   │
│         │                    │           │
│  ┌──────▼────────────────────┴───────┐   │
│  │        Node.js 服务器              │   │
│  │                                   │   │
│  │  ┌─────────┐  ┌────────────────┐  │   │
│  │  │ 剪贴板   │  │  Express API  │  │   │
│  │  │ Poller   │  │  /api/clips    │  │   │
│  │  │ (500ms)  │  │  /api/settings │  │   │
│  │  └────┬─────┘  └───────┬────────┘  │   │
│  │       │                │           │   │
│  │  ┌────▼────────────────▼────────┐  │   │
│  │  │       JSON 文件存储          │  │   │
│  │  │  clips.json / settings.json  │  │   │
│  │  └──────────────────────────────┘  │   │
│  └────────────────────────────────────┘   │
└──────────────────────────────────────────┘
```

## 数据流

```
用户 Ctrl+C → 系统剪贴板更新
    │
    ▼
Node.js Poller (每 500ms)
    │
    ├── 执行 powershell Get-Clipboard / 图片检测
    ├── 对比上次内容，有变化则写入 clips.json
    └── 无变化 → 跳过
    
前端 (React):
    │
    ├── 页面加载 → GET /api/clips → 渲染列表
    ├── 搜索 → GET /api/clips?q=xxx
    ├── 复制 → POST /api/clips/:id/copy (Powershell Set-Clipboard)
    ├── 置顶 → PATCH /api/clips/:id/pin
    ├── 删除 → DELETE /api/clips/:id
    └── 设置 → PUT /api/settings
```

## API 设计

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | /api/clips | 获取剪贴记录列表 (?q=搜索关键词) |
| POST | /api/clips/:id/copy | 将指定记录写回系统剪贴板 |
| PATCH | /api/clips/:id/pin | 切换置顶状态 |
| DELETE | /api/clips/:id | 删除记录 |
| GET | /api/settings | 获取设置 |
| PUT | /api/settings | 更新设置 |

## 数据文件

### clips.json
```json
[
  {
    "id": 1715779200000,
    "type": "text",
    "content": "复制的内容",
    "pinned": false,
    "created_at": 1715779200000
  }
]
```

### settings.json
```json
{
  "retention_days": "3"
}
```

存储位置：`%APPDATA%/clipboard-history/`

## 过期清理

- 启动时执行一次
- 每 30 分钟执行一次
- `created_at < now - retention_days * 86400000` 且 `pinned = false`
