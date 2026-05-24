# Element Plus 安装和配置指南

## 1. 安装 Element Plus

在项目根目录运行以下命令安装 Element Plus 及其图标库：

```bash
npm install element-plus
npm install @element-plus/icons-vue
```

## 2. 更新 main.ts

将 `src/main.ts` 文件更新为以下内容：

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
app.use(ElementPlus, {
  locale: zhCn,
})

app.mount('#app')
```

## 3. 更新 vite.config.ts（可选 - 按需导入优化）

如果需要按需导入以减小打包体积，可以安装并配置自动导入插件：

```bash
npm install -D unplugin-vue-components unplugin-auto-import
```

然后更新 `vite.config.ts`：

```typescript
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

export default defineConfig({
  plugins: [
    vue(),
    vueJsx(),
    AutoImport({
      resolvers: [ElementPlusResolver()],
    }),
    Components({
      resolvers: [ElementPlusResolver()],
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})
```

## 4. 启动项目

```bash
npm run dev
```

## 5. 功能说明

### MainLayout 组件特性

- ✅ **纯顶部导航设计**：无侧边栏，所有导航集中在顶部
- ✅ **三区布局**：左侧 Logo + 标题，中部导航菜单，右侧城市切换 + 用户头像
- ✅ **清新绿主题**：选中状态使用 #10b981 绿色，底部 2px 下划线指示器
- ✅ **城市状态管理**：使用 Pinia Store 管理全局城市数据
- ✅ **响应式高度**：主体区域高度为 calc(100vh - 60px)，确保地图组件完美铺满
- ✅ **优雅阴影**：顶部导航栏带有轻柔阴影 (0 1px 4px rgba(0,21,41,0.08))
- ✅ **页面切换动画**：路由切换时带有淡入淡出效果

### 城市切换功能

所有子页面可以通过以下方式监听城市变化：

```vue
<script setup lang="ts">
import { watch } from 'vue'
import { useCityStore } from '@/stores/city'

const cityStore = useCityStore()

// 监听城市变化
watch(
  () => cityStore.currentCity,
  (newCity) => {
    console.log('城市已切换至:', newCity.name)
    // 在这里执行数据刷新、地图更新等操作
  },
  { deep: true }
)
</script>
```

### 路由结构

- `/dashboard` - 工作台
- `/map` - 地图浏览
- `/analysis/heatmap` - 热力图分析
- `/analysis/blindspot` - 盲区识别
- `/analysis/evaluation` - 资源评估
- `/analysis/site-selection` - 选址建议
- `/application/data-query` - 数据查询
- `/application/showcase` - 成果展示
- `/application/feedback` - 意见反馈
- `/admin/config` - 系统配置

## 6. 自定义配置

### 修改城市列表

编辑 `src/stores/city.ts` 中的 `cityList` 数组：

```typescript
const cityList = ref<City[]>([
  { code: 'beijing', name: '北京市' },
  { code: 'shanghai', name: '上海市' },
  // 添加更多城市...
])
```

### 修改菜单项

编辑 `src/layout/MainLayout.vue` 中的 `<el-menu>` 部分。

### 修改主题色

在 `MainLayout.vue` 的 `<style>` 部分修改颜色变量：

- 主题绿色：`#10b981`
- 深灰色：`#334155`
- 次级灰：`#64748b`
- 浅灰背景：`#f8fafc`
