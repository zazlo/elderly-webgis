# 智慧养老资源空间评估系统 - Layout 实现文档

## 📋 项目概述

本项目实现了一个基于 Vue3 + Element Plus 的纯顶部导航系统布局，专为智慧养老资源空间评估系统设计。

## ✨ 核心特性

### 1. 纯顶部导航设计
- ✅ 无侧边栏，所有导航集中在顶部
- ✅ 60px 高度的顶部导航栏
- ✅ 纯白背景 (#ffffff) + 轻柔阴影
- ✅ 左中右三区布局

### 2. 视觉设计
- **主题色**：清新绿 (#10b981)
- **选中状态**：绿色文字 + 2px 底部下划线
- **背景色**：浅灰 (#f8fafc)
- **字体色**：深灰 (#334155) / 次级灰 (#64748b)

### 3. 功能特性
- ✅ 全局城市切换（Pinia 状态管理）
- ✅ 响应式布局（主体区域 calc(100vh - 60px)）
- ✅ 路由切换动画
- ✅ 用户头像下拉菜单
- ✅ 子页面自动响应城市变化

## 📁 文件结构

```
src/
├── layout/
│   └── MainLayout.vue          # 主布局组件
├── stores/
│   ├── city.ts                 # 城市状态管理
│   └── counter.ts              # 示例 Store
├── router/
│   └── index.ts                # 路由配置
├── views/
│   ├── dashboard/
│   │   └── Index.vue           # 工作台（示例页面）
│   ├── map/
│   │   └── MapViewer.vue       # 地图浏览（示例页面）
│   ├── analysis/               # 空间分析模块
│   │   ├── Heatmap.vue
│   │   ├── BlindSpot.vue
│   │   ├── Evaluation.vue
│   │   └── SiteSelection.vue
│   ├── application/            # 应用服务模块
│   │   ├── DataQuery.vue
│   │   ├── Showcase.vue
│   │   └── Feedback.vue
│   └── admin/                  # 系统管理模块
│       └── Config.vue
└── main.ts                     # 应用入口
```

## 🚀 快速开始

### 1. 安装 Element Plus

```bash
npm install element-plus
npm install @element-plus/icons-vue
```

### 2. 更新 main.ts

```typescript
import './assets/main.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/es/locale/lang/zh-cn'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(ElementPlus, { locale: zhCn })

app.mount('#app')
```

### 3. 启动项目

```bash
npm run dev
```

## 🎯 核心组件说明

### MainLayout.vue

**布局结构：**
```
el-container
├── el-header (60px)
│   ├── header-left (Logo + 标题)
│   ├── header-center (导航菜单)
│   └── header-right (城市切换 + 用户头像)
└── el-main (calc(100vh - 60px))
    └── router-view (子页面内容)
```

**导航菜单项：**
- 工作台 (`/dashboard`)
- 空间分析（子菜单）
  - 热力图分析 (`/analysis/heatmap`)
  - 盲区识别 (`/analysis/blindspot`)
  - 资源评估 (`/analysis/evaluation`)
  - 选址建议 (`/analysis/site-selection`)
- 应用服务（子菜单）
  - 数据查询 (`/application/data-query`)
  - 成果展示 (`/application/showcase`)
  - 意见反馈 (`/application/feedback`)
- 地图浏览 (`/map`)
- 系统配置 (`/admin/config`)

### 城市状态管理 (city.ts)

```typescript
import { useCityStore } from '@/stores/city'

const cityStore = useCityStore()

// 获取当前城市
console.log(cityStore.currentCity.name)

// 切换城市
cityStore.setCity({ code: 'shanghai', name: '上海市' })

// 监听城市变化
watch(
  () => cityStore.currentCity,
  (newCity) => {
    console.log('城市已切换至:', newCity.name)
    // 执行数据刷新、地图更新等操作
  },
  { deep: true }
)
```

## 💡 使用示例

### 在子页面中监听城市变化

```vue
<template>
  <div class="page-container">
    <h2>当前城市：{{ cityStore.currentCity.name }}</h2>
    <!-- 页面内容 -->
  </div>
</template>

<script setup lang="ts">
import { watch } from 'vue'
import { useCityStore } from '@/stores/city'

const cityStore = useCityStore()

// 监听城市变化
watch(
  () => cityStore.currentCity,
  (newCity) => {
    console.log('城市已切换至:', newCity.name)
    // 重新加载数据
    loadData(newCity.code)
  },
  { deep: true }
)

const loadData = (cityCode: string) => {
  // 调用 API 加载城市数据
}
</script>
```

### 地图组件集成示例

```vue
<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { useCityStore } from '@/stores/city'

const cityStore = useCityStore()
let map: any = null

onMounted(() => {
  // 初始化地图
  initMap()
})

watch(
  () => cityStore.currentCity,
  (newCity) => {
    // 更新地图中心点
    const coords = getCityCoordinates(newCity.code)
    map?.setCenter(coords)
    
    // 重新加载地图数据
    loadMapData(newCity.code)
  },
  { deep: true }
)
</script>
```

## 🎨 样式定制

### 修改主题色

在 `MainLayout.vue` 中修改以下颜色变量：

```css
/* 主题绿色 */
color: #10b981;
border-bottom-color: #10b981;

/* 深灰色（标题） */
color: #334155;

/* 次级灰（菜单项） */
color: #64748b;

/* 浅灰背景 */
background: #f8fafc;
```

### 修改导航栏高度

```css
.layout-header {
  height: 60px !important;  /* 修改此值 */
}

.layout-main {
  height: calc(100vh - 60px);  /* 同步修改 */
}
```

## 📦 按需导入优化（可选）

安装自动导入插件：

```bash
npm install -D unplugin-vue-components unplugin-auto-import
```

更新 `vite.config.ts`：

```typescript
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

export default defineConfig({
  plugins: [
    vue(),
    AutoImport({
      resolvers: [ElementPlusResolver()],
    }),
    Components({
      resolvers: [ElementPlusResolver()],
    }),
  ],
})
```

## 🔧 常见问题

### Q1: 如何添加新的菜单项？

在 `MainLayout.vue` 的 `<el-menu>` 中添加：

```vue
<el-menu-item index="/new-page">
  <span>新页面</span>
</el-menu-item>
```

同时在 `router/index.ts` 中添加对应路由。

### Q2: 如何添加新的城市？

编辑 `stores/city.ts` 中的 `cityList`：

```typescript
const cityList = ref<City[]>([
  { code: 'beijing', name: '北京市' },
  { code: 'new-city', name: '新城市' },
  // ...
])
```

### Q3: 如何自定义用户头像？

在 `MainLayout.vue` 中修改 `<el-avatar>` 的 `src` 属性：

```vue
<el-avatar :size="36" :src="userAvatar" />
```

### Q4: 主体区域出现滚动条怎么办？

确保子页面容器没有设置固定高度，或使用：

```css
.page-container {
  height: 100%;
  overflow: hidden;
}
```

## 📝 待完成的页面

以下页面文件已在路由中配置，但需要创建具体内容：

- `src/views/analysis/Heatmap.vue` - 热力图分析
- `src/views/analysis/BlindSpot.vue` - 盲区识别
- `src/views/analysis/Evaluation.vue` - 资源评估
- `src/views/analysis/SiteSelection.vue` - 选址建议
- `src/views/application/DataQuery.vue` - 数据查询
- `src/views/application/Showcase.vue` - 成果展示
- `src/views/application/Feedback.vue` - 意见反馈
- `src/views/admin/Config.vue` - 系统配置

可以参考 `dashboard/Index.vue` 和 `map/MapViewer.vue` 的实现方式。

## 🌟 最佳实践

1. **状态管理**：所有全局状态（如城市、用户信息）都应通过 Pinia Store 管理
2. **路由守卫**：可在 `router/index.ts` 中添加权限验证
3. **API 封装**：建议创建 `src/api/` 目录统一管理接口调用
4. **类型定义**：建议创建 `src/types/` 目录管理 TypeScript 类型
5. **组件复用**：将通用组件提取到 `src/components/` 目录

## 📚 相关文档

- [Vue 3 官方文档](https://cn.vuejs.org/)
- [Element Plus 官方文档](https://element-plus.org/zh-CN/)
- [Pinia 官方文档](https://pinia.vuejs.org/zh/)
- [Vue Router 官方文档](https://router.vuejs.org/zh/)

## 📄 许可证

MIT License
