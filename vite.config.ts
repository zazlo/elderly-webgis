import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  // 生产构建的资源前缀。GitHub Pages 子路径部署需要它。
  // 默认 '/elderly-webgis/' 对应仓库名为 elderly-webgis 的情况。
  // 如果你换了仓库名，改这里，或在 .env.production 里设 VITE_BASE_URL。
  base: process.env.VITE_BASE_URL || '/elderly-webgis/',
  plugins: [vue(), vueJsx(), vueDevTools()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      // 代理百度地图 Web 服务 API
      '/api/baidu': {
        target: 'https://api.map.baidu.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/baidu/, ''),
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            console.log('[Proxy] 请求百度地图 API:', req.url)
          })
        },
      },
      // 代理百度路况 API
      '/baidu-traffic-api': {
        target: 'https://api.map.baidu.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/baidu-traffic-api/, ''),
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            console.log('[Proxy] 请求百度路况 API:', req.url)
          })
        },
      },
    },
  },
})
