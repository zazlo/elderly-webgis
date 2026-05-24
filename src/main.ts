import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/es/locale/lang/zh-cn'

import App from './App.vue'
import router from './router'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
app.use(ElementPlus, { locale: zhCn })

app.mount('#app')

// 应用挂载后：先加载元数据（<1KB，极快），再懒加载省份数据
import { useDataStore } from './stores/data'
const dataStore = useDataStore()

// 第一步：加载 meta.json（仅 ~2KB，立即完成）
dataStore.initMeta().then(() => {
  // 第二步：默认加载北京市数据（首屏展示用）
  // 用户切换省份时会自动加载对应省份
  dataStore.loadProvince('北京市')
})
