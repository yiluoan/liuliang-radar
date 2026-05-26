# 📡 流量雷达

Chrome 插件 + Next.js 后端 — 自媒体数据分析助手

支持 **小红书 / B站 / 抖音 / 微博** 四大平台的数据抓取与 AI 分析。

## 项目结构

```
liuliang-radar/
├── extension/          # Chrome 插件 (Manifest V3)
│   ├── manifest.json
│   ├── background.js           # Service Worker
│   ├── content/                # 各平台数据抓取脚本
│   │   ├── xiaohongshu.js
│   │   ├── bilibili.js
│   │   ├── douyin.js
│   │   └── weibo.js
│   ├── sidebar/                # 侧边栏 UI
│   │   ├── sidebar.html
│   │   ├── sidebar.css
│   │   └── sidebar.js
│   ├── popup/                  # 弹出窗口
│   ├── assets/icons/           # 图标
│   └── generate-icons.html     # 图标生成器
│
└── web/                # Next.js 后端 (部署到 Vercel)
    ├── app/
    │   ├── api/                # API 路由
    │   │   ├── analyze/        # AI 分析
    │   │   ├── payment/        # 支付 (创建/回调)
    │   │   ├── user/status/    # 用户状态
    │   │   └── competitors/    # 竞品推荐
    │   ├── admin/              # 管理后台
    │   └── layout.js
    ├── lib/
    │   ├── supabase.js         # Supabase 客户端
    │   ├── claude.js           # Claude API
    │   └── xunhu.js            # 虎皮椒支付
    └── .env.local.example
```

## 功能

### Chrome 插件
- 自动识别平台和页面类型（作品页 / 个人主页）
- 实时抓取互动数据（点赞、评论、播放量、粉丝等）
- 侧边栏展示关键指标 + 互动率计算
- AI 内容分析（Claude API）
- 竞品账号推荐
- 账号健康评分
- Robinhood/TradingView 风格的深色主题 UI

### 付费体系
| 功能 | 免费版 | 付费版 |
|------|--------|--------|
| AI分析 | 3次/天 | 无限 |
| 基础数据 | ✅ | ✅ |
| 竞品推荐 | 1个 | 10个 |
| 历史趋势 | ❌ | ✅ |
| 数据导出 | ❌ | ✅ |
| 价格 | 免费 | ¥1.99单次 / ¥39.9包月 |

### 后端 API
| 接口 | 说明 |
|------|------|
| POST /api/analyze | AI分析页面数据 |
| POST /api/payment/create | 创建支付订单 |
| POST /api/payment/callback | 支付回调 |
| GET /api/user/status | 用户付费状态 |
| GET /api/competitors | 竞品推荐列表 |
| /admin | 管理后台 |

## 部署步骤

### 1. 准备账号和密钥

| 服务 | 地址 | 获取 |
|------|------|------|
| Supabase | supabase.com | 免费注册，创建项目 |
| Anthropic API | console.anthropic.com | API Keys |
| 虎皮椒支付 | xunhupay.com | 注册获取 AppID/AppSecret |
| Vercel | vercel.com | 免费部署 (GitHub登录) |

### 2. 配置 Supabase 数据库

1. 在 Supabase 创建新项目
2. 进入 SQL Editor
3. 复制 `web/lib/supabase.js` 中的 `INIT_SQL` 内容并执行
4. 记录项目 URL 和 `anon` key

### 3. 部署后端到 Vercel

```bash
# 1. 将项目推送到 GitHub
git init
git add .
git commit -m "Init: 流量雷达"
git remote add origin <你的GitHub仓库>
git push -u origin main

# 2. 在 Vercel 导入 GitHub 仓库
# 设置 Root Directory 为 web
# 配置环境变量（见下方）

# 3. Vercel 自动部署
```

#### Vercel 环境变量

```
ANTHROPIC_API_KEY=sk-ant-xxx
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
XUNHU_APPID=your_app_id
XUNHU_APPSECRET=your_app_secret
NEXT_PUBLIC_BASE_URL=https://your-app.vercel.app
```

### 4. 安装 Chrome 插件

1. 打开 `extension/generate-icons.html` 生成图标
2. 将下载的PNG图标放入 `extension/assets/icons/`
3. 修改 `extension/background.js` 中的 `API_BASE` 为你的 Vercel 域名
4. 修改 `extension/manifest.json` 中 `host_permissions` 的域名为你的 Vercel 域名
5. 打开 Chrome → `chrome://extensions/`
6. 开启「开发者模式」
7. 点击「加载已解压的扩展程序」
8. 选择 `extension/` 文件夹

### 5. 本地开发

```bash
# 后端本地开发
cd web
cp .env.local.example .env.local
# 编辑 .env.local 填入真实密钥
npm install
npm run dev
# → http://localhost:3000
```

## 环境变量说明

| 变量 | 说明 | 必填 |
|------|------|------|
| ANTHROPIC_API_KEY | Claude API密钥 | ✅ |
| SUPABASE_URL | Supabase项目URL | ✅ |
| SUPABASE_ANON_KEY | Supabase匿名密钥 | ✅ |
| XUNHU_APPID | 虎皮椒AppID | 可选(支付功能) |
| XUNHU_APPSECRET | 虎皮椒AppSecret | 可选(支付功能) |
| NEXT_PUBLIC_BASE_URL | 网站域名 | ✅ |

## 技术栈

- **Chrome 插件**: Manifest V3, Vanilla JS
- **后端**: Next.js 14, App Router
- **数据库**: Supabase (PostgreSQL)
- **AI**: Claude API (Sonnet 4.6)
- **支付**: 虎皮椒 (xunhupay.com)
- **部署**: Vercel

## 注意事项

1. 各平台DOM结构可能变化，content script中的选择器需要定期更新
2. 虎皮椒支付需要实名认证后才能使用
3. 生产环境请将 `API_BASE` 改为实际的 Vercel 域名
4. 首次使用请在 Supabase SQL Editor 中执行初始化SQL
