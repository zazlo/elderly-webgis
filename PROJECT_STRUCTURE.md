# 项目结构说明

## 📂 完整目录结构

```
vue-project/
│
├── 📄 配置文件
│   ├── package.json                    # 项目依赖配置
│   ├── vite.config.ts                  # Vite 构建配置
│   ├── tsconfig.json                   # TypeScript 配置
│   ├── .editorconfig                   # 编辑器配置
│   ├── .prettierrc.json                # 代码格式化配置
│   └── eslint.config.ts                # ESLint 配置
│
├── 📚 文档
│   ├── README.md                       # 项目说明
│   ├── README_LAYOUT.md                # Layout 详细文档 ⭐
│   ├── ELEMENT_PLUS_SETUP.md           # Element Plus 安装指南 ⭐
│   ├── IMPLEMENTATION_SUMMARY.md       # 实现总结 ⭐
│   ├── QUICK_REFERENCE.md              # 快速参考卡片 ⭐
│   └── PROJECT_STRUCTURE.md            # 本文档
│
├── 🛠️ 安装脚本
│   ├── setup.sh                        # Linux/Mac 安装脚本
│   └── setup.bat                       # Windows 安装脚本
│
├── 📁 public/                          # 静态资源
│   └── favicon.ico
│
└── 📁 src/                             # 源代码目录
    │
    ├── 📄 main.ts                      # 应用入口 ⭐
    ├── 📄 App.vue                      # 根组件
    ├── 📄 env.d.ts                     # 环境类型定义
    │
    ├── 📁 assets/                      # 资源文件
    │   ├── base.css
    │   ├── main.css
    │   └── logo.svg
    │
    ├── 📁 layout/                      # 布局组件 ⭐
    │   └── MainLayout.vue              # 主布局（顶部导航）
    │
    ├── 📁 stores/                      # 状态管理 ⭐
    │   ├── city.ts                     # 城市状态（核心）
    │   └── counter.ts                  # 示例 Store
    │
    ├── 📁 router/                      # 路由配置 ⭐
    │   └── index.ts                    # 路由定义
    │
    ├── 📁 components/                  # 通用组件
    │   ├── TheWelcome.vue
    │   ├── WelcomeItem.vue
    │   └── icons/                      # 图标组件
    │
    └── 📁 views/                       # 页面组件 ⭐
        │
        ├── 📁 dashboard/               # 工作台模块
        │   └── Index.vue               # 工作台首页
        │
        ├── 📁 map/                     # 地图模块
        │   └── MapViewer.vue           # 地图浏览器
        │
        ├── 📁 analysis/                # 空间分析模块
        │   ├── Heatmap.vue             # 热力图分析
        │   ├── BlindSpot.vue           # 盲区识别
        │   ├── Evaluation.vue          # 资源评估
        │   └── SiteSelection.vue       # 选址建议
        │
        ├── 📁 application/             # 应用服务模块
        │   ├── DataQuery.vue           # 数据查询
        │   ├── Showcase.vue            # 成果展示
        │   └── Feedback.vue            # 意见反馈
        │
        ├── 📁 admin/                   # 系统管理模块
        │   └── Config.vue              # 系统配置
        │
        └── _template.vue               # 页面模板（参考）
```

## 🎯 核心文件说明

### ⭐ 必须了解的文件

#### 1. `src/main.ts`
**作用**: 应用入口，配置 Vue 实例

```typescript
// 需要在此文件中引入 Element Plus
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'

app.use(ElementPlus, { locale: zhCn })
```

#### 2. `src/layout/MainLayout.vue`
**作用**: 主布局组件，包含顶部导航和路由视图

**特性**:
- 60px 高度顶部导航
- 左中右三区布局
- 城市切换功能
- 用户头像下拉菜单

#### 3. `src/stores/city.ts`
**作用**: 城市状态管理（Pinia Store）

**接口**:
```typescript
interface City {
  code: string
  name: string
}

// 使用
const cityStore = useCityStore()
cityStore.currentCity      // 当前城市
cityStore.cityList         // 城市列表
cityStore.setCity(city)    // 切换城市
```

#### 4. `src/router/index.ts`
**作用**: 路由配置

**结构**:
```typescript
{
  path: '/',
  component: MainLayout,
  children: [
    { path: 'dashboard', component: Dashboard },
    // ... 其他路由
  ]
}
```

## 📋 页面模块分类

### 1️⃣ 工作台模块 (`dashboard/`)
- **Index.vue**: 首页，展示统计数据和快速操作

### 2️⃣ 地图模块 (`map/`)
- **MapViewer.vue**: 地图浏览器，支持图层控制

### 3️⃣ 空间分析模块 (`analysis/`)
- **Heatmap.vue**: 热力图分析
- **BlindSpot.vue**: 盲区识别
- **Evaluation.vue**: 资源评估
- **SiteSelection.vue**: 选址建议

### 4️⃣ 应用服务模块 (`application/`)
- **DataQuery.vue**: 数据查询（表格、分页）
- **Showcase.vue**: 成果展示（项目、报告）
- **Feedback.vue**: 意见反馈（表单、记录）

### 5️⃣ 系统管理模块 (`admin/`)
- **Config.vue**: 系统配置（设置、权限、日志）

## 🔄 数据流向

```
用户操作
   ↓
MainLayout (城市切换)
   ↓
cityStore.setCity()
   ↓
Pinia Store 更新
   ↓
watch 监听触发
   ↓
子页面响应
   ↓
重新加载数据
```

## 🎨 样式组织

### 全局样式
- `src/assets/base.css` - 基础样式
- `src/assets/main.css` - 主样式

### 组件样式
- 使用 `<style scoped>` 避免样式污染
- 主题色统一使用 `#10b981`

## 📦 依赖关系

```
App.vue
  └── router-view
      └── MainLayout.vue
          ├── el-header (导航栏)
          │   ├── Logo + 标题
          │   ├── el-menu (导航菜单)
          │   └── 城市选择 + 用户头像
          └── el-main
              └── router-view (子页面)
                  ├── Dashboard
                  ├── MapViewer
                  ├── Analysis/*
                  ├── Application/*
                  └── Admin/*
```

## 🔧 配置文件说明

### `package.json`
- 项目依赖管理
- 脚本命令定义

### `vite.config.ts`
- Vite 构建配置
- 路径别名 `@` → `src/`

### `tsconfig.json`
- TypeScript 编译配置
- 类型检查规则

### `eslint.config.ts`
- 代码规范检查
- 自动修复规则

## 📝 文件命名规范

### 组件文件
- 使用 **PascalCase**: `MainLayout.vue`, `DataQuery.vue`

### 目录
- 使用 **kebab-case**: `analysis/`, `application/`

### Store 文件
- 使用 **kebab-case**: `city.ts`, `counter.ts`

### 路由路径
- 使用 **kebab-case**: `/data-query`, `/site-selection`

## 🚀 开发流程

### 1. 添加新页面

```bash
# 1. 创建页面文件
src/views/new-module/NewPage.vue

# 2. 添加路由
src/router/index.ts

# 3. 添加菜单项（可选）
src/layout/MainLayout.vue
```

### 2. 添加新状态

```bash
# 创建 Store 文件
src/stores/new-store.ts

# 在组件中使用
import { useNewStore } from '@/stores/new-store'
```

### 3. 添加新组件

```bash
# 创建组件文件
src/components/NewComponent.vue

# 在页面中使用
import NewComponent from '@/components/NewComponent.vue'
```

## 📊 代码统计

| 类型 | 数量 | 说明 |
|------|------|------|
| 布局组件 | 1 | MainLayout.vue |
| 页面组件 | 11 | 所有业务页面 |
| Store | 2 | city.ts, counter.ts |
| 路由 | 11 | 所有页面路由 |
| 文档 | 6 | 各类说明文档 |

## 🎯 关键路径

### 启动流程
```
index.html
  → src/main.ts
    → App.vue
      → router-view
        → MainLayout.vue
          → 子页面
```

### 状态管理
```
组件
  → useCityStore()
    → Pinia Store
      → 响应式数据
```

### 路由导航
```
用户点击菜单
  → handleMenuSelect()
    → router.push()
      → 路由切换
        → 组件渲染
```

## 💡 最佳实践

### ✅ 推荐
- 使用 Composition API
- 使用 TypeScript 类型
- 组件使用 `<script setup>`
- 样式使用 `scoped`
- 路由使用懒加载

### ❌ 避免
- 直接修改 Store 数据（使用 actions）
- 在组件中硬编码路径
- 全局样式污染
- 过度嵌套组件

## 🔍 快速定位

| 需求 | 文件位置 |
|------|---------|
| 修改导航菜单 | `src/layout/MainLayout.vue` |
| 添加路由 | `src/router/index.ts` |
| 修改城市列表 | `src/stores/city.ts` |
| 修改主题色 | `src/layout/MainLayout.vue` (style) |
| 添加新页面 | `src/views/` |
| 查看安装步骤 | `ELEMENT_PLUS_SETUP.md` |

---

**提示**: 使用 VS Code 的文件搜索功能 (Ctrl+P) 快速定位文件！
