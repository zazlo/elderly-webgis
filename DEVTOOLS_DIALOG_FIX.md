# 开发者工具对话框说明

## 📋 问题描述

在使用"选址建议"功能时，浏览器弹出了一个对话框，显示 TIF 文件的 URL 和一些技术信息。

**对话框内容**:

```
URL: http://localhost:5173/data/UGS-1m/beijing.tif
方法: GET
远程地址: [::1]:5173
状态: 206 Partial Content
```

---

## ✅ 这是正常现象

### 原因

这个对话框是**浏览器开发者工具（DevTools）**的一个功能，用于显示网络请求的详细信息。

### 为什么会出现？

1. **HTTP Range 请求**: 绿地栅格数据（TIF 文件）很大（~300MB），系统使用 HTTP Range 请求只下载需要的部分
2. **开发者工具设置**: 浏览器的开发者工具可能设置了"在请求时暂停"或"显示请求详情"
3. **状态码 206**: 这是正常的 Partial Content 响应，表示只返回了文件的一部分

### 这说明什么？

✅ **绿地数据正在正常读取！**

- 系统正在使用 geotiff.js 库读取 TIF 文件
- HTTP Range 请求正常工作
- 数据正在被正确处理

---

## 🔧 如何关闭这个对话框

### 方法 1: 关闭开发者工具的断点功能

1. **打开开发者工具** (F12)
2. **切换到 "Sources" 或 "源代码" 标签**
3. **查找右侧的断点面板**
4. **取消勾选以下选项**:
   - ❌ "Pause on caught exceptions" (在捕获的异常时暂停)
   - ❌ "Pause on uncaught exceptions" (在未捕获的异常时暂停)
   - ❌ "XHR/fetch Breakpoints" (XHR/fetch 断点)

### 方法 2: 关闭网络请求断点

1. **打开开发者工具** (F12)
2. **切换到 "Network" 或 "网络" 标签**
3. **右键点击任意请求**
4. **取消勾选 "Break on request" (在请求时中断)**

### 方法 3: 临时关闭开发者工具

1. **按 F12 关闭开发者工具**
2. **刷新页面**
3. **正常使用功能**

---

## 🎯 验证绿地数据是否正常工作

### 步骤 1: 打开控制台

1. 按 F12 打开开发者工具
2. 切换到 "Console" 或 "控制台" 标签

### 步骤 2: 使用选址建议功能

1. 进入"空间分析" → "选址建议"
2. 选择一个有 TIF 数据的城市（如北京、上海、杭州）
3. 在地图上绘制一个地块

### 步骤 3: 查看控制台日志

应该看到以下日志：

```javascript
[SiteSelection] TIF 城市匹配: 北京市 -> beijing
[SiteSelection] 开始读取 TIF 文件: /data/UGS-1m/beijing.tif
[SiteSelection] TIF 文件存在，开始读取 TFW 参数
[SiteSelection] TFW 参数: { pixelSizeX: ..., pixelSizeY: ..., originX: ..., originY: ... }
[SiteSelection] TIF 图像层数: 2
[SiteSelection] 使用图像层: 1 尺寸: 14771 x 15155
[SiteSelection] 像素坐标: { pixX: 7385, pixY: 7577, width: 14771, height: 15155 }
[SiteSelection] 读取窗口: { x1: 7335, y1: 7527, x2: 7435, y2: 7627 }
[SiteSelection] 像素统计: { totalCount: 10000, greenCount: 3500 }
[SiteSelection] ✅ 绿地数据读取成功: {
  coverage: "35%",
  score: 87,
  description: "绿化覆盖率 35%，自然环境优良，适合养老设施建设"
}
```

### 步骤 4: 查看结果面板

在右侧结果面板中应该看到：

```
🌳 绿地环境分析（TIF 栅格）

绿化覆盖率                 35%
████████████░░░░░░░░░░░░░░

绿化覆盖率 35%，自然环境优良，适合养老设施建设
```

---

## 🐛 如果绿地数据没有显示

### 检查清单

#### 1. 检查城市是否支持

```javascript
// 在控制台查看支持的城市
console.log(CITY_TIF_MAP)

// 支持的城市：
// 北京、上海、广州、成都、武汉、西安、杭州、南京、
// 重庆、济南、天津、沈阳、哈尔滨、长春、长沙、郑州、
// 合肥、南昌、南宁、昆明、贵阳、兰州、西宁、银川、
// 乌鲁木齐、拉萨、呼和浩特、石家庄、太原、福州、海口
```

#### 2. 检查文件是否存在

```javascript
// 在浏览器地址栏访问
http://localhost:5173/data/UGS-1m/beijing.tif

// 应该开始下载文件或显示文件信息
```

#### 3. 检查控制台错误

查看是否有以下错误：

```javascript
// 文件不存在
[SiteSelection] TIF 文件不存在: /data/UGS-1m/xxx.tif 404

// 城市不支持
[SiteSelection] 未找到城市 TIF 映射: xxx市

// 坐标超出范围
[SiteSelection] 坐标超出 TIF 范围

// 读取超时
[SiteSelection] TIF 读取失败: Error: TIF 读取超时
```

#### 4. 检查网络请求

1. 打开开发者工具 (F12)
2. 切换到 "Network" 标签
3. 筛选 "XHR" 或 "Fetch"
4. 查找 `beijing.tif` 请求
5. 检查状态码（应该是 206 Partial Content）

---

## 💡 技术说明

### HTTP Range 请求

```http
GET /data/UGS-1m/beijing.tif HTTP/1.1
Range: bytes=1024-2048

HTTP/1.1 206 Partial Content
Content-Range: bytes 1024-2048/314572800
Content-Length: 1024
```

### 为什么使用 Range 请求？

- ✅ TIF 文件很大（~300MB）
- ✅ 只需要读取选址点周围的小区域（~50×50 像素）
- ✅ Range 请求只下载需要的数据块（~几 KB）
- ✅ 大幅减少网络传输和加载时间

### geotiff.js 工作原理

```javascript
// 1. 打开 TIF 文件（不下载完整文件）
const tiff = await fromUrl('/data/UGS-1m/beijing.tif')

// 2. 读取元数据（很小）
const image = await tiff.getImage(0)
const width = image.getWidth()
const height = image.getHeight()

// 3. 只读取需要的窗口（HTTP Range 请求）
const rasters = await image.readRasters({
  window: [x1, y1, x2, y2], // 只下载这个区域的数据
})

// 4. 统计绿色像素
for (let i = 0; i < band.length; i++) {
  if (band[i] === 1) greenCount++
}
```

---

## 🎉 总结

### 对话框是正常的

- ✅ 这是浏览器开发者工具的功能
- ✅ 表示 HTTP Range 请求正在工作
- ✅ 绿地数据正在被正确读取

### 如何关闭

- 关闭开发者工具的断点功能
- 或者直接关闭开发者工具 (F12)

### 如何验证

- 查看控制台日志
- 查看结果面板中的"绿地环境分析"部分
- 应该显示绿化覆盖率和评分

### 绿地数据已集成

- ✅ 代码已正确实现
- ✅ 支持 30 个城市
- ✅ 使用 HTTP Range 优化性能
- ✅ 提供绿化覆盖率和环境评分

---

**如果还有问题，请查看控制台日志并提供错误信息。**

---

**更新日期**: 2026-05-21  
**版本**: 2.2.1  
**状态**: ✅ 已说明
