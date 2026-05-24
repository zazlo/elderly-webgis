# 路况查询自适应范围功能

## 功能概述

养老院搜索页面的路况查询功能现在支持**自适应范围调整**，当医院分布范围过大时，系统会自动使用最近的几个医院形成多边形，确保能够成功查询路况。

## 实现逻辑

### 1. 初始尝试

- 首先尝试使用**所有 10 个推荐医院**（加上养老院）形成多边形
- 计算多边形的对角线距离

### 2. 自适应缩小

如果对角线距离超过 2km（百度 API 限制），系统会：

1. **尝试 4 个最近的医院**
   - 4 个点可以形成稳定的四边形
   - 更容易满足 2km 限制
   - 仍能覆盖养老院周边主要区域

2. **如果仍超过限制，尝试 3 个最近的医院**
   - 3 个点形成三角形
   - 最小的有效多边形
   - 最大概率满足 2km 限制

3. **如果还是超过限制**
   - 提示用户"医院分布范围过大，即使使用最近的医院也无法满足 2km 限制"
   - 不进行路况查询

### 3. 用户反馈

系统会通过消息提示告知用户实际使用的医院数量：

- ✅ "使用最近的 4 个医院查询路况（范围 1234m）"
- ✅ "使用最近的 3 个医院查询路况（范围 1567m）"
- ✅ "多边形大小符合要求，使用所有 10 个医院"

## 代码实现

```typescript
const queryTrafficInPolygon = async () => {
  // ... 初始化 ...

  // 1. 计算初始多边形（所有医院）
  let convexHull = computeConvexHull(allPoints)
  let diagonal = calculateDiagonal(convexHull)

  console.log(
    `初始多边形对角线距离: ${diagonal.toFixed(0)}m (包含 ${nearbyHospitals.value.length} 个医院)`,
  )

  // 2. 如果超过 2km，逐步减少医院数量
  if (diagonal > 2000) {
    let hospitalCount = 4 // 从 4 个医院开始尝试
    let foundValidPolygon = false

    while (hospitalCount >= 3 && !foundValidPolygon) {
      const nearestHospitals = nearbyHospitals.value.slice(0, hospitalCount)
      const reducedPoints = [
        selectedNursingHome.value.location,
        ...nearestHospitals.map((h) => h.location),
      ]

      convexHull = computeConvexHull(reducedPoints)
      diagonal = calculateDiagonal(convexHull)

      console.log(`尝试使用最近的 ${hospitalCount} 个医院，对角线距离: ${diagonal.toFixed(0)}m`)

      if (diagonal <= 2000) {
        foundValidPolygon = true
        ElMessage.success(
          `使用最近的 ${hospitalCount} 个医院查询路况（范围 ${diagonal.toFixed(0)}m）`,
        )
        break
      }

      hospitalCount--
    }

    if (!foundValidPolygon) {
      ElMessage.warning('医院分布范围过大，即使使用最近的医院也无法满足 2km 限制')
      return
    }
  }

  // 3. 绘制多边形并调用 API
  drawTrafficPolygon(convexHull)
  await callTrafficAPI(convexHull)
}
```

## 为什么选择 4 个医院？

### 优势

1. **几何稳定性**: 4 个点可以形成稳定的四边形，比三角形覆盖范围更大
2. **满足限制**: 比使用更多医院更容易满足 2km 限制
3. **代表性**: 4 个最近的医院能够代表养老院周边的主要交通状况
4. **实用性**: 在大多数城市场景下，4 个医院足以形成有效的路况查询区域

### 降级策略

- 如果 4 个医院仍超过 2km → 尝试 3 个医院
- 如果 3 个医院仍超过 2km → 提示用户无法查询

## 使用场景

### 场景 1: 城市中心区域

**特点**: 医院分布密集

**结果**:

- 使用所有 10 个医院
- 对角线距离: ~800m
- 消息: "多边形大小符合要求，使用所有 10 个医院"

### 场景 2: 城市边缘区域

**特点**: 医院分布较分散

**结果**:

- 使用最近的 4 个医院
- 对角线距离: ~1500m
- 消息: "使用最近的 4 个医院查询路况（范围 1500m）"

### 场景 3: 郊区或农村

**特点**: 医院分布非常分散

**结果**:

- 使用最近的 3 个医院
- 对角线距离: ~1900m
- 消息: "使用最近的 3 个医院查询路况（范围 1900m）"

### 场景 4: 极端分散

**特点**: 即使最近的医院也相距很远

**结果**:

- 无法查询路况
- 消息: "医院分布范围过大，即使使用最近的医院也无法满足 2km 限制"

## 控制台日志示例

### 成功案例（使用 4 个医院）

```
初始多边形对角线距离: 2345m (包含 10 个医院)
多边形对角线距离 2345m 超过 2km 限制，尝试缩小范围
尝试使用最近的 4 个医院，对角线距离: 1567m
使用最近的 4 个医院查询路况（范围 1567m）
调用路况 API: {vertexes: [...], diagonal: "1567m"}
路况 API 响应: {status: 0, message: "成功"}
```

### 成功案例（使用所有医院）

```
初始多边形对角线距离: 876m (包含 10 个医院)
多边形大小符合要求，使用所有 10 个医院
调用路况 API: {vertexes: [...], diagonal: "876m"}
路况 API 响应: {status: 0, message: "成功"}
```

### 失败案例（范围过大）

```
初始多边形对角线距离: 3456m (包含 10 个医院)
多边形对角线距离 3456m 超过 2km 限制，尝试缩小范围
尝试使用最近的 4 个医院，对角线距离: 2234m
尝试使用最近的 3 个医院，对角线距离: 2123m
医院分布范围过大，即使使用最近的医院也无法满足 2km 限制
```

## 技术细节

### 医院排序

医院列表已按距离排序（从近到远）：

```typescript
hospitals.sort((a, b) => a.distance - b.distance)
nearbyHospitals.value = hospitals.slice(0, 10)
```

### 切片操作

使用 `slice(0, n)` 获取最近的 n 个医院：

```typescript
const nearestHospitals = nearbyHospitals.value.slice(0, 4) // 最近的 4 个
```

### 凸包计算

使用 Graham 扫描算法计算凸包，确保多边形是最小的：

```typescript
const convexHull = computeConvexHull(points)
```

### 对角线计算

计算多边形所有顶点之间的最大距离：

```typescript
const diagonal = calculateDiagonal(convexHull)
```

## 优化建议

### 当前实现

- ✅ 自动从 4 个医院开始尝试
- ✅ 如果不满足，降级到 3 个医院
- ✅ 提供详细的日志和用户反馈

### 未来可能的优化

1. **智能预判**: 在搜索医院时就预估范围，提前告知用户
2. **可配置数量**: 允许用户选择使用多少个医院
3. **多个多边形**: 如果范围过大，分成多个小多边形分别查询
4. **距离提示**: 在医院列表中显示每个医院到养老院的距离

## 测试建议

### 测试不同场景

1. **北京市中心** - 应该使用所有 10 个医院
2. **北京市郊区** - 应该使用 4 个医院
3. **小城市** - 可能使用 3 个医院
4. **农村地区** - 可能无法查询

### 验证步骤

1. 打开浏览器控制台（F12）
2. 搜索养老院并选择
3. 查看控制台日志，确认使用的医院数量
4. 查看地图上的多边形大小
5. 验证路况信息是否正确显示

## 相关文件

- `src/views/application/NursingHomeSearch.vue` - 主要实现
- `TRAFFIC_POLYGON_FIX.md` - 路况功能修复文档
- `TRAFFIC_FIX_SUMMARY.md` - 修复总结
- `QUICK_FIX_GUIDE.md` - 快速修复指南

## 更新日期

2026-05-21
