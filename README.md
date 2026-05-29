# Idea Bazaar

一个创意交易平台，用户可以发布、购买和出售创意点子。

## 功能特性

- 用户认证（邮箱/密码登录）
- 创意发布与管理
- 创意浏览与搜索
- 购买创意（Stripe 支付集成）
- 响应式设计

## 技术栈

- **前端**: Next.js 14 + React + TypeScript + Tailwind CSS + shadcn/ui
- **后端**: Next.js API Routes + Supabase
- **数据库**: PostgreSQL (Supabase)
- **支付**: Stripe
- **部署**: Vercel

## 快速开始

### 1. 克隆项目

```bash
git clone <repository-url>
cd idea-bazaar
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

复制环境变量模板文件：

```bash
cp .env.local.example .env.local
```

编辑 `.env.local` 文件，填入你的配置：

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Stripe Configuration
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_stripe_webhook_secret

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. 设置数据库

1. 在 [Supabase](https://supabase.com) 创建新项目
2. 在 SQL 编辑器中执行 `supabase/migrations/001_initial_schema.sql` 文件中的 SQL

### 5. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

## 生产部署

### Vercel 部署

1. 将代码推送到 GitHub
2. 在 [Vercel](https://vercel.com) 导入项目
3. 配置环境变量（使用 `.env.production.example` 作为参考）
4. 部署

### 环境变量说明

#### Supabase 配置
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase 项目 URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase 匿名密钥（客户端使用）
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase 服务角色密钥（服务端使用，用于管理员操作）

#### Stripe 配置
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: Stripe 可公开密钥（pk_live_ 开头）
- `STRIPE_SECRET_KEY`: Stripe 密钥（sk_live_ 开头）
- `STRIPE_WEBHOOK_SECRET`: Stripe Webhook 密钥（用于验证支付回调）

#### 应用配置
- `NEXT_PUBLIC_APP_URL`: 应用域名（如 https://your-domain.com）

### Stripe Webhook 配置

1. 在 Stripe Dashboard 创建 Webhook Endpoint
2. 端点 URL: `https://your-domain.com/api/webhooks/stripe`
3. 选择事件: `checkout.session.completed`
4. 复制 Webhook 密钥到环境变量 `STRIPE_WEBHOOK_SECRET`

## 项目结构

```
idea-bazaar/
├── app/                    # Next.js App Router
│   ├── api/               # API 路由
│   ├── auth/              # 认证页面
│   ├── ideas/             # 创意相关页面
│   ├── page.tsx           # 首页
│   └── layout.tsx         # 根布局
├── components/            # React 组件
│   └── ui/               # shadcn/ui 组件
├── hooks/                # 自定义 React Hooks
├── lib/                  # 工具函数和类型
├── supabase/             # Supabase 相关文件
│   └── migrations/       # 数据库迁移文件
├── public/               # 静态资源
└── ...
```

## 开发命令

```bash
# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 启动生产服务器
npm start

# 运行代码检查
npm run lint

# 格式化代码
npm run format
```

## 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建 Pull Request

## 许可证

MIT License
