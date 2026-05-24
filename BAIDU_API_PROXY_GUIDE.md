# 百度地图 API 代理配置说明

## 📋 问题说明

百度地图 Web 服务 API（Place API、地理编码等）**不支持直接从浏览器调用**，会遇到 CORS 跨域错误：

```
Access to fetch at 'https://api.map.baidu.com/place/v2/search' from origin 'http://localhost:5173'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present
```

## ✅ 解决方案

### 开发环境：使用 Vite 代理

已在 `vite.config.ts` 中配置代理：

```typescript
export default defineConfig({
  server: {
    proxy: {
      '/api/baidu': {
        target: 'https://api.map.baidu.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/baidu/, ''),
      },
    },
  },
})
```

**工作原理**：

1. 前端请求：`/api/baidu/place/v2/search`
2. Vite 代理转发到：`https://api.map.baidu.com/place/v2/search`
3. 绕过浏览器的 CORS 限制

### 生产环境：需要后端代理

生产环境需要配置后端服务器代理，有以下选择：

#### 方案 1：Nginx 反向代理

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /var/www/html;
        try_files $uri $uri/ /index.html;
    }

    # 百度地图 API 代理
    location /api/baidu/ {
        proxy_pass https://api.map.baidu.com/;
        proxy_set_header Host api.map.baidu.com;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_ssl_server_name on;
    }
}
```

#### 方案 2：Node.js 后端代理

创建 `server.js`：

```javascript
const express = require('express')
const { createProxyMiddleware } = require('http-proxy-middleware')

const app = express()

// 静态文件
app.use(express.static('dist'))

// 百度地图 API 代理
app.use(
  '/api/baidu',
  createProxyMiddleware({
    target: 'https://api.map.baidu.com',
    changeOrigin: true,
    pathRewrite: {
      '^/api/baidu': '',
    },
  }),
)

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000')
})
```

安装依赖：

```bash
npm install express http-proxy-middleware
```

运行：

```bash
node server.js
```

#### 方案 3：使用云函数/Serverless

**腾讯云函数示例**：

```javascript
exports.main_handler = async (event) => {
  const https = require('https')

  const url = `https://api.map.baidu.com${event.path}?${event.queryString}`

  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        let data = ''
        res.on('data', (chunk) => (data += chunk))
        res.on('end', () => {
          resolve({
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
            body: data,
          })
        })
      })
      .on('error', reject)
  })
}
```

## 🔧 使用方法

### 1. 重启开发服务器

修改 `vite.config.ts` 后需要重启：

```bash
# 停止当前服务器（Ctrl+C）
# 重新启动
npm run dev
```

### 2. 测试代理

打开浏览器控制台，应该看到：

```javascript
[SiteSelection] ========== 开始医疗设施检索 ==========
[SiteSelection] API URL: /api/baidu/place/v2/search  // ← 使用代理
[SiteSelection] HTTP 状态码: 200
[SiteSelection] ✓ 检索到医疗设施数量: 15
[SiteSelection] 最终评分: 85
```

### 3. 验证功能

1. 进入"空间分析" → "选址建议"
2. 在地图上绘制地块
3. 查看医疗配套分（应该不再是固定的 100 分）
4. 查看医疗设施列表

## 📊 预期结果

### 开发环境

- ✅ 使用 Vite 代理
- ✅ 无 CORS 错误
- ✅ 医疗配套分动态计算

### 生产环境

- ⚠️ 需要配置后端代理
- ⚠️ 或者降级使用 SHP 数据（当前默认行为）

## 🐛 故障排查

### 问题 1：代理不生效

**症状**：仍然看到 CORS 错误

**解决**：

1. 确认已重启开发服务器
2. 检查 `vite.config.ts` 配置是否正确
3. 清除浏览器缓存（Ctrl+Shift+Delete）

### 问题 2：代理返回 404

**症状**：`[SiteSelection] HTTP 状态码: 404`

**解决**：

1. 检查 API URL 路径是否正确
2. 查看终端中的代理日志
3. 确认百度地图 AK 是否有效

### 问题 3：医疗配套分仍然是 100

**症状**：评分没有变化

**解决**：

1. 查看控制台是否有 "降级到 SHP 数据" 的日志
2. 如果有，说明 API 调用失败，检查上面的问题
3. 如果没有，检查评分算法是否正确执行

## 📝 代码说明

### 自动切换代理

代码会根据环境自动选择 URL：

```typescript
// 开发环境：使用代理
apiUrl = import.meta.env.DEV
  ? '/api/baidu/place/v2/search' // 通过 Vite 代理
  : 'https://api.map.baidu.com/place/v2/search' // 生产环境（需要后端代理）
```

### 降级策略

如果 API 调用失败，自动降级到 SHP 数据：

```typescript
try {
  // 调用百度地图 API
  await queryNearbyMedical(lat, lng)
} catch (e) {
  console.error('百度地图 API 调用失败，降级到 SHP 数据:', e)
  // 使用 SHP 城市级统计数据
  await queryNearbyMedicalFromSHP(lat, lng)
}
```

## 🎯 评分对比

### 使用百度地图 API（推荐）

- 基于地块周边实际医疗设施
- 评分动态，反映真实配套
- 示例：
  - 医院附近：90-100 分
  - 市中心：70-85 分
  - 郊区：40-60 分

### 使用 SHP 数据（降级）

- 基于城市级统计（每万人床位、卫生技术人员）
- 评分固定，不反映具体位置
- 示例：北京市所有地块评分相同

## 🚀 生产部署建议

### 推荐方案：Nginx + 静态文件

1. **构建前端**：

```bash
npm run build
```

2. **配置 Nginx**：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端
    location / {
        root /var/www/html/dist;
        try_files $uri $uri/ /index.html;
    }

    # 百度地图 API 代理
    location /api/baidu/ {
        proxy_pass https://api.map.baidu.com/;
        proxy_set_header Host api.map.baidu.com;
    }
}
```

3. **上传文件**：

```bash
scp -r dist/* user@server:/var/www/html/dist/
```

4. **重启 Nginx**：

```bash
sudo nginx -s reload
```

### 备选方案：使用 SHP 数据

如果无法配置后端代理，可以禁用百度地图 API，只使用 SHP 数据：

```typescript
// 在 SiteSelection.vue 中
async function queryNearbyMedical(lat: number, lng: number) {
  // 直接使用 SHP 数据，不调用百度地图 API
  await queryNearbyMedicalFromSHP(lat, lng)
}
```

---

**版本**: 1.0.0  
**更新日期**: 2026-05-21  
**状态**: ✅ 已配置（开发环境）
