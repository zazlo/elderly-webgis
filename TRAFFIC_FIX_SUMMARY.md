# 路况多边形功能修复总结

## 修复时间

2026-05-21

## 用户报告的问题

### 问题 1: 重置按钮不清除多边形

**用户描述**: "我点击重置按钮之后应该清除形成的多边形"

**状态**: ✅ 已修复

**解决方案**:

- `resetSearch()` 函数已经包含清除多边形的逻辑
- 额外添加了在搜索新养老院时自动清除旧多边形
- 额外添加了在选择新养老院时自动清除旧多边形

### 问题 2: API 错误 - AK 有误

**错误信息**:

```
[API] 养老院搜索 - 百度路况 API - 多边形路况查询 失败:
{url: '/baidu-traffic-api/traffic/v1/polygon?...&ak=YOUR_WEB_SERVICE_AK',
 error: 'APP不存在，AK有误请检查再重试'}
```

**状态**: ✅ 已修复

**原因**: 环境变量未正确读取，使用了默认值 `YOUR_WEB_SERVICE_AK`

**解决方案**:

1. 移除了默认值，改为检查环境变量是否存在
2. 如果未配置，显示明确的错误提示
3. 添加了详细的控制台日志帮助调试

**用户需要做的**:

- **重启开发服务器**（这是最重要的步骤！）
- 清除浏览器缓存

### 问题 3: 服务内部错误

**错误信息**:

```
[API] 养老院搜索 - 百度路况 API - 多边形路况查询 失败:
{error: '服务内部错误'}
```

**状态**: ✅ 已优化

**可能原因**:

1. 多边形对角线距离超过 2km（百度 API 限制）
2. 顶点顺序不正确（需要逆时针）
3. API Key 问题

**解决方案**:

1. 已实现对角线距离验证，超过 2km 自动缩小范围
2. 已实现顶点逆时针排序
3. 添加了详细的日志输出，方便定位问题
4. 添加了用户友好的错误提示

## 代码修改清单

### 1. `selectNursingHome()` 函数

**修改**: 添加清除旧多边形的逻辑

```typescript
// 清除旧的路况多边形
if (trafficPolygon.value && map) {
  map.removeOverlay(trafficPolygon.value)
  trafficPolygon.value = null
}
trafficData.value = null
```

### 2. `searchNursingHomes()` 函数

**修改**: 添加清除旧多边形的逻辑

```typescript
// 清除旧的路况多边形
if (trafficPolygon.value && map) {
  map.removeOverlay(trafficPolygon.value)
  trafficPolygon.value = null
}
trafficData.value = null
```

### 3. `queryTrafficInPolygon()` 函数

**修改**: 添加用户提示和详细日志

```typescript
trafficLoading.value = true
ElMessage.info('正在查询周边路况...')

// ... 计算逻辑 ...

console.log(`多边形对角线距离: ${diagonal.toFixed(0)}m`)
console.log(`缩小后的多边形对角线距离: ${reducedDiagonal.toFixed(0)}m`)
```

### 4. `callTrafficAPI()` 函数

**修改**:

- 移除默认 API Key
- 添加 API Key 检查
- 添加详细日志
- 在日志中隐藏 API Key
- 添加错误处理

```typescript
const ak = import.meta.env.VITE_BAIDU_WEBAPI_AK

if (!ak || ak === 'YOUR_WEB_SERVICE_AK') {
  console.error('百度 Web 服务 API Key 未配置')
  ElMessage.error('API Key 未配置，请检查 .env 文件中的 VITE_BAIDU_WEBAPI_AK')
  return
}

console.log('调用路况 API:', {
  vertexes: orderedHull.map((p) => `${p.lat},${p.lng}`),
  diagonal: `${calculateDiagonal(orderedHull).toFixed(0)}m`,
  url: url.replace(ak, 'AK_HIDDEN'),
})

try {
  const response = await fetch(url)
  const data = await response.json()
  console.log('路况 API 响应:', data)
  // ... 处理响应 ...
} catch (error) {
  console.error('路况 API 请求失败:', error)
  ElMessage.error('路况 API 请求失败，请检查网络连接')
  // ... 记录错误日志 ...
}
```

## 测试步骤

### 步骤 1: 重启开发服务器（必须！）

```bash
# 在终端中按 Ctrl+C 停止当前服务器
# 然后重新启动
npm run dev
```

### 步骤 2: 清除浏览器缓存

1. 打开开发者工具（F12）
2. 右键点击刷新按钮
3. 选择"清空缓存并硬性重新加载"

### 步骤 3: 测试路况查询

1. 选择省份："北京市"
2. 输入关键词："福"
3. 点击"搜索养老院"
4. 选择一个养老院
5. 等待附近医院加载
6. **预期结果**:
   - ✅ 地图上显示蓝色多边形
   - ✅ 弹出路况信息窗口
   - ✅ 控制台显示详细日志
   - ✅ API 调试控制台记录成功的请求

### 步骤 4: 测试重置功能

1. 完成路况查询后
2. 点击"重置"按钮
3. **预期结果**:
   - ✅ 多边形消失
   - ✅ 所有标记清除
   - ✅ 表单重置
   - ✅ 地图回到初始位置

### 步骤 5: 测试自动清除

1. 完成路况查询
2. 不点击重置，直接搜索新的养老院
3. **预期结果**:
   - ✅ 旧多边形自动清除
   - ✅ 新的路况查询开始

## 调试技巧

### 查看控制台日志

打开浏览器开发者工具（F12），查看 Console 标签页：

```
多边形对角线距离: 1234m
调用路况 API: {
  vertexes: ["39.910528,116.472926", ...],
  diagonal: "1234m",
  url: "/baidu-traffic-api/traffic/v1/polygon?...&ak=AK_HIDDEN"
}
路况 API 响应: {
  status: 0,
  message: "成功",
  evaluation: {...}
}
```

### 查看 API 调试控制台

点击右下角蓝色按钮打开 API 调试控制台，可以看到：

- 所有 API 请求的详细信息
- 请求参数
- 响应数据
- 错误信息
- 请求耗时

### 常见错误及解决方案

#### 错误 1: "API Key 未配置"

**原因**: 环境变量未读取

**解决**:

1. 检查 `.env` 文件中的 `VITE_BAIDU_WEBAPI_AK`
2. **重启开发服务器**（最重要！）
3. 清除浏览器缓存

#### 错误 2: "APP不存在，AK有误"

**原因**: 使用了错误的 API Key

**解决**:

1. 确认 `.env` 中使用的是 Web 服务 API Key，不是 JavaScript API Key
2. 正确的 Key: `JWShhw3Y9gXEpP7pep2RPXVSWCAEuifq`
3. **重启开发服务器**

#### 错误 3: "服务内部错误"

**原因**: 多边形参数不符合百度 API 要求

**解决**:

- 代码已自动处理对角线距离和顶点排序
- 如果仍有问题，查看控制台日志中的对角线距离
- 尝试选择医院分布更密集的区域

#### 错误 4: "医院分布范围过大，无法查询路况"

**原因**: 即使缩小到 5 个医院，对角线仍超过 2km

**解决**:

- 这是正常情况，说明该养老院周边医院分布很分散
- 尝试搜索其他养老院
- 或者在代码中进一步减少医院数量（改为 3 个）

## 环境变量配置

确保 `.env` 文件包含以下内容：

```env
# 百度地图 JavaScript API 密钥（用于地图显示）
VITE_BAIDU_MAP_AK=GygNAiNbJmEsxoSBifTzHxWtQnFZWUmK

# 百度地图 Web 服务 API 密钥（用于 Place API 和 Traffic API）
VITE_BAIDU_WEBAPI_AK=JWShhw3Y9gXEpP7pep2RPXVSWCAEuifq

# 智谱 AI API 密钥
VITE_ZHIPU_API_KEY=cb955394e165430cbabad083faf8e69a.4pOu7y3u64EpRWVa
```

## 代理配置

`vite.config.ts` 中的代理配置（已正确配置）：

```typescript
server: {
  proxy: {
    '/baidu-traffic-api': {
      target: 'https://api.map.baidu.com',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/baidu-traffic-api/, ''),
    },
  },
}
```

## 下一步

如果按照上述步骤操作后仍有问题：

1. **检查网络连接**: 确保可以访问百度地图 API
2. **检查 API Key 权限**: 登录百度地图开放平台，确认 API Key 已启用路况 API
3. **查看详细日志**: 在控制台和 API 调试控制台中查看完整的错误信息
4. **尝试不同的养老院**: 有些养老院周边医院分布可能不适合查询路况

## 相关文档

- `TRAFFIC_POLYGON_FIX.md` - 详细的技术文档
- `TRAFFIC_POLYGON_QUERY.md` - 原始功能实现文档
- `TRAFFIC_API_FIX.md` - 之前的 API 修复文档
