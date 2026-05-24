# 路况多边形查询功能修复文档

## 修复日期

2026-05-21

## 修复内容

### 1. 重置按钮清除多边形功能

**问题**: 用户点击重置按钮后，路况多边形没有被清除

**修复**:

- `resetSearch()` 函数已经正确实现了清除路况多边形的逻辑
- 添加了在搜索新养老院时自动清除旧多边形的功能
- 添加了在选择新养老院时自动清除旧多边形的功能

**修改位置**:

```typescript
// 在 resetSearch() 中（已存在）
if (trafficPolygon.value && map) {
  map.removeOverlay(trafficPolygon.value)
  trafficPolygon.value = null
}
trafficData.value = null

// 在 searchNursingHomes() 中（新增）
// 清除旧的路况多边形
if (trafficPolygon.value && map) {
  map.removeOverlay(trafficPolygon.value)
  trafficPolygon.value = null
}
trafficData.value = null

// 在 selectNursingHome() 中（新增）
// 清除旧的路况多边形
if (trafficPolygon.value && map) {
  map.removeOverlay(trafficPolygon.value)
  trafficPolygon.value = null
}
trafficData.value = null
```

### 2. API Key 配置检查

**问题**: 错误日志显示 `ak=YOUR_WEB_SERVICE_AK`，说明环境变量未正确读取

**原因分析**:

1. 环境变量 `VITE_BAIDU_WEBAPI_AK` 在 `.env` 文件中已正确配置
2. 但开发服务器可能未重启，导致环境变量未生效
3. 或者浏览器缓存了旧的代码

**修复**:

- 移除了 `|| 'YOUR_WEB_SERVICE_AK'` 的默认值
- 添加了 API Key 检查逻辑，如果未配置则提示用户
- 在日志中隐藏 API Key，使用 `AK_HIDDEN` 替代

```typescript
const ak = import.meta.env.VITE_BAIDU_WEBAPI_AK

if (!ak || ak === 'YOUR_WEB_SERVICE_AK') {
  console.error('百度 Web 服务 API Key 未配置')
  ElMessage.error('API Key 未配置，请检查 .env 文件中的 VITE_BAIDU_WEBAPI_AK')
  return
}
```

### 3. 增强错误处理和日志

**问题**: "服务内部错误" 提示不够详细，难以定位问题

**修复**:

- 添加了详细的控制台日志，显示多边形顶点、对角线距离等信息
- 添加了 API 请求前的参数验证日志
- 添加了 API 响应的详细日志
- 在 API Logger 中隐藏敏感的 API Key
- 添加了路况查询开始时的提示消息

```typescript
console.log('调用路况 API:', {
  vertexes: orderedHull.map((p) => `${p.lat},${p.lng}`),
  diagonal: `${calculateDiagonal(orderedHull).toFixed(0)}m`,
  url: url.replace(ak, 'AK_HIDDEN'),
})

console.log('路况 API 响应:', data)
```

### 4. 多边形大小验证优化

**问题**: 百度路况 API 要求多边形外接矩形对角线距离不超过 2 公里

**已实现功能**:

- ✅ 计算多边形对角线距离
- ✅ 如果超过 2km，自动缩小到最近的 5 个医院
- ✅ 如果缩小后仍超过 2km，提示用户并取消查询
- ✅ 确保顶点按逆时针排列（百度 API 要求）
- ✅ 使用 Graham 扫描算法计算凸包

## 使用说明

### 环境变量配置

确保 `.env` 文件中配置了正确的 API Key：

```env
# 百度地图 JavaScript API 密钥（用于地图显示）
VITE_BAIDU_MAP_AK=GygNAiNbJmEsxoSBifTzHxWtQnFZWUmK

# 百度地图 Web 服务 API 密钥（用于 Place API 和 Traffic API）
VITE_BAIDU_WEBAPI_AK=JWShhw3Y9gXEpP7pep2RPXVSWCAEuifq
```

### 重启开发服务器

修改 `.env` 文件或 `vite.config.ts` 后，**必须重启开发服务器**：

```bash
# 停止当前服务器（Ctrl+C）
# 然后重新启动
npm run dev
```

### 清除浏览器缓存

如果重启后仍有问题，清除浏览器缓存：

1. 打开开发者工具（F12）
2. 右键点击刷新按钮
3. 选择"清空缓存并硬性重新加载"

## 功能测试步骤

### 1. 测试路况查询

1. 选择省份（如"北京市"）
2. 输入关键词（如"福"）
3. 点击"搜索养老院"
4. 选择一个养老院
5. 等待附近医院加载完成
6. 查看地图上是否显示蓝色多边形
7. 查看是否弹出路况信息窗口

### 2. 测试重置功能

1. 完成上述路况查询
2. 点击"重置"按钮
3. 验证：
   - ✅ 地图上的多边形消失
   - ✅ 所有标记清除
   - ✅ 搜索表单重置
   - ✅ 地图回到初始位置

### 3. 测试新搜索清除

1. 完成路况查询
2. 不点击重置，直接选择新省份
3. 输入新关键词搜索
4. 验证：旧的多边形自动清除

### 4. 测试选择新养老院

1. 搜索养老院并查看路况
2. 不点击重置，直接点击列表中的另一个养老院
3. 验证：旧的多边形自动清除，新的路况查询开始

## 常见问题排查

### 问题 1: API Key 错误

**错误信息**: "APP不存在，AK有误请检查再重试"

**解决方案**:

1. 检查 `.env` 文件中的 `VITE_BAIDU_WEBAPI_AK` 是否正确
2. 重启开发服务器
3. 清除浏览器缓存
4. 检查控制台是否显示 "百度 Web 服务 API Key 未配置"

### 问题 2: 服务内部错误

**错误信息**: "服务内部错误"

**可能原因**:

1. 多边形对角线距离超过 2km（已自动处理）
2. 顶点顺序不是逆时针（已自动处理）
3. 网络连接问题
4. 百度 API 服务暂时不可用

**排查步骤**:

1. 打开浏览器控制台（F12）
2. 查看 "调用路况 API" 日志，检查对角线距离
3. 查看 "路况 API 响应" 日志，检查具体错误信息
4. 打开 API 调试控制台（右下角蓝色按钮），查看详细请求日志

### 问题 3: 多边形不显示

**可能原因**:

1. 医院分布范围过大（超过 2km）
2. 医院数量不足（少于 3 个）
3. 地图未正确初始化

**解决方案**:

1. 选择医院分布较密集的区域
2. 查看控制台日志，确认多边形是否被绘制
3. 检查是否有错误提示

## 技术细节

### 凸包算法（Graham Scan）

用于计算包含所有医院的最小凸多边形：

```typescript
const computeConvexHull = (points: Point[]): Point[] => {
  // 1. 找到最下方的点（纬度最小）
  // 2. 按极角排序其他点
  // 3. 使用栈维护凸包顶点
  // 4. 通过叉积判断是否需要弹出栈顶
}
```

### 对角线距离计算

使用 Haversine 公式计算地球表面两点之间的距离：

```typescript
const getDistance = (p1: Point, p2: Point): number => {
  const R = 6371000 // 地球半径（米）
  // 使用 Haversine 公式计算
}

const calculateDiagonal = (points: Point[]): number => {
  // 计算所有点对之间的最大距离
}
```

### 逆时针排序

百度路况 API 要求多边形顶点按逆时针排列：

```typescript
const ensureCounterClockwise = (points: Point[]): Point[] => {
  // 计算多边形面积（带符号）
  // 如果面积为负，说明是顺时针，需要反转
}
```

## 相关文件

- `src/views/application/NursingHomeSearch.vue` - 主要功能实现
- `vite.config.ts` - 百度 API 代理配置
- `.env` - 环境变量配置
- `src/stores/apiLogger.ts` - API 日志记录

## 参考文档

- [百度地图路况 API 文档](https://lbsyun.baidu.com/faq/api?title=webapi/traffic-api)
- [Graham 扫描算法](https://en.wikipedia.org/wiki/Graham_scan)
- [Haversine 公式](https://en.wikipedia.org/wiki/Haversine_formula)
