# 绿地栅格数据集成报告

## 📋 概述

选址建议（SiteSelection）页面**已经集成**了 UGS-1m 绿地栅格数据（TIF 格式），用于分析选址地块的绿化覆盖率和自然环境评分。

---

## ✅ 已实现功能

### 1. **TIF 栅格数据读取**

- ✅ 使用 `geotiff.js` 库通过 HTTP Range 请求读取大型 TIF 文件
- ✅ 支持 30 个城市的绿地栅格数据
- ✅ 自动读取 TFW 地理变换参数
- ✅ 使用概览层（Overview）降低数据量，提升性能

### 2. **绿化覆盖率分析**

- ✅ 读取选址点周围 50×50 像素窗口（约 500m 范围）
- ✅ 统计绿色像素比例（UGS 数据：1=绿地，0=非绿地）
- ✅ 计算绿化覆盖率百分比
- ✅ 生成自然环境评分（0-100 分）

### 3. **可视化展示**

- ✅ 进度条显示绿化覆盖率
- ✅ 文字描述绿化状况
- ✅ 评分卡片展示自然环境分
- ✅ 综合评级（医疗配套分 + 自然环境分）

---

## 🗺️ 支持的城市

### 已有 TIF 数据的城市（30 个）

```
北京市、上海市、广州市、成都市、武汉市、西安市、
杭州市、南京市、重庆市、济南市、天津市、沈阳市、
哈尔滨市、长春市、长沙市、郑州市、合肥市、南昌市、
南宁市、昆明市、贵阳市、兰州市、西宁市、银川市、
乌鲁木齐市、拉萨市、呼和浩特市、石家庄市、太原市、
福州市、海口市
```

### 数据文件结构

```
public/data/UGS-1m/
├── beijing.tif          # 北京绿地栅格（~300MB）
├── beijing.tfw          # 地理变换参数
├── beijing.tif.ovr      # 概览层（金字塔）
├── shanghai.tif
├── shanghai.tfw
├── ...
```

---

## 🔧 技术实现

### 核心代码位置

**文件**：`src/views/analysis/SiteSelection.vue`

### 关键函数

#### 1. `queryGreenData(lat, lng)`

读取指定坐标的绿地数据

```typescript
async function queryGreenData(lat: number, lng: number) {
  // 1. 匹配城市 TIF 文件
  const cityKey = CITY_TIF_MAP[cityName]
  const tifUrl = `/data/UGS-1m/${cityKey}.tif`

  // 2. 读取 TFW 地理变换参数
  const tfwUrl = `/data/UGS-1m/${cityKey}.tfw`

  // 3. 用 geotiff.js 读取 TIF（HTTP Range 请求）
  const tiff = await fromUrl(tifUrl)
  const image = await tiff.getImage(imageIdx) // 使用概览层

  // 4. 经纬度转像素坐标
  const pixX = Math.round((lng - originX) / pixelSizeX)
  const pixY = Math.round((lat - originY) / pixelSizeY)

  // 5. 读取周围窗口（50×50 像素）
  const rasters = await image.readRasters({ window: [x1, y1, x2, y2] })

  // 6. 统计绿色像素
  for (let i = 0; i < band.length; i++) {
    const v = band[i]
    if (v === 1) greenCount++ // 1 = 绿地
  }

  // 7. 计算覆盖率和评分
  greenCoverage.value = Math.round((greenCount / totalCount) * 100)
  greenScore.value = Math.min(100, Math.round(coverage * 2.5))
}
```

#### 2. 城市映射表

```typescript
const CITY_TIF_MAP: Record<string, string> = {
  北京市: 'beijing',
  上海市: 'shanghai',
  广州市: 'guangzhou',
  // ... 30 个城市
}
```

#### 3. TFW 参数解析

```typescript
// TFW 文件格式（6 行）
pixelSizeX // 像素宽度（经度方向）
0 // 旋转参数 X
0 // 旋转参数 Y
pixelSizeY // 像素高度（纬度方向，负值）
originX // 左上角经度
originY // 左上角纬度
```

---

## 📊 数据处理流程

```
用户在地图上绘制地块
    ↓
计算地块中心点坐标 (lat, lng)
    ↓
匹配城市 TIF 文件
    ↓
读取 TFW 地理变换参数
    ↓
经纬度 → 像素坐标转换
    ↓
HTTP Range 请求读取窗口数据
    ↓
统计绿色像素比例
    ↓
计算绿化覆盖率 %
    ↓
生成自然环境评分 (0-100)
    ↓
展示在结果面板
```

---

## 🎯 评分规则

### 绿化覆盖率 → 自然环境分

```typescript
greenScore = Math.min(100, coverage * 2.5)

示例：
- 覆盖率 40% → 评分 100 分（满分）
- 覆盖率 30% → 评分 75 分
- 覆盖率 20% → 评分 50 分
- 覆盖率 10% → 评分 25 分
```

### 综合评级

```typescript
totalScore = medicalScore * 0.5 + greenScore * 0.5

评级标准：
- 75-100 分：优（强烈推荐）
- 60-74 分：良（可作为备选）
- 40-59 分：中（需改善配套）
- 0-39 分：差（建议重新选择）
```

---

## 🎨 UI 展示

### 结果面板

```
┌─────────────────────────────────┐
│ 📊 选址分析报告                 │
├─────────────────────────────────┤
│ 🌳 绿地环境分析（TIF 栅格）     │
│                                 │
│ 绿化覆盖率                 35%  │
│ ████████████░░░░░░░░░░░░░░      │
│                                 │
│ 绿化覆盖率 35%，自然环境优良，  │
│ 适合养老设施建设                │
├─────────────────────────────────┤
│ 📊 选址得分卡                   │
│                                 │
│ 🏥 医疗配套分    75 / 100       │
│ ████████████████░░░░░░░░        │
│                                 │
│ 🌳 自然环境分    87 / 100       │
│ ██████████████████░░░░          │
├─────────────────────────────────┤
│ ⭐ 综合评级                     │
│                                 │
│        81 分                    │
│        【优】                   │
│ 综合条件优越，强烈推荐作为      │
│ 养老设施选址                    │
└─────────────────────────────────┘
```

---

## ⚡ 性能优化

### 1. **HTTP Range 请求**

- 不下载完整 TIF 文件（~300MB）
- 只请求需要的数据块（~几 KB）
- 大幅减少网络传输

### 2. **概览层（Overview）**

- 使用低分辨率概览层
- 原始：147712 × 151552 像素
- 概览：约 1/10 分辨率
- 数据量减少 99%

### 3. **窗口采样**

- 只读取 50×50 像素窗口
- 对应约 500m × 500m 范围
- 足够代表选址点周边绿化

### 4. **超时保护**

```typescript
const timeoutPromise = new Promise((_, reject) =>
  setTimeout(() => reject(new Error('TIF 读取超时')), 30000),
)
const tiff = await Promise.race([tiffPromise, timeoutPromise])
```

---

## 🐛 错误处理

### 1. **文件不存在**

```typescript
const headResp = await fetch(tifUrl, { method: 'HEAD' })
if (!headResp.ok) {
  tifUnavailable.value = true
  // 显示"该城市栅格数据正在维护中"
}
```

### 2. **坐标超出范围**

```typescript
if (pixX < 0 || pixX >= width || pixY < 0 || pixY >= height) {
  console.warn('坐标超出 TIF 范围')
  tifUnavailable.value = true
}
```

### 3. **读取失败**

```typescript
try {
  // 读取 TIF
} catch (e) {
  console.error('TIF 读取失败:', e)
  tifUnavailable.value = true
}
```

---

## 📝 使用示例

### 示例 1：北京选址

```
1. 选择省份：北京市
2. 点击"多边形"工具
3. 在地图上绘制地块
4. 系统自动分析：
   - 读取 beijing.tif
   - 计算绿化覆盖率：38%
   - 自然环境分：95 分
   - 综合评级：优
```

### 示例 2：上海选址

```
1. 选择省份：上海市
2. 点击"圆形"工具
3. 在地图上绘制圆形区域
4. 系统自动分析：
   - 读取 shanghai.tif
   - 计算绿化覆盖率：25%
   - 自然环境分：62 分
   - 综合评级：良
```

---

## 💡 改进建议

### 短期优化

1. **缓存机制**：缓存已读取的 TIF 数据
2. **进度提示**：显示 TIF 读取进度
3. **多点采样**：在地块内多点采样取平均值
4. **可视化**：在地图上叠加绿地图层

### 中期优化

1. **WebWorker**：在后台线程处理 TIF 数据
2. **预加载**：预加载常用城市的 TIF
3. **压缩格式**：使用 COG（Cloud Optimized GeoTIFF）
4. **服务端处理**：后端 API 处理 TIF 分析

### 长期优化

1. **实时绿地数据**：接入卫星影像 API
2. **季节变化**：支持不同季节的绿地数据
3. **3D 可视化**：3D 地形 + 绿地叠加
4. **AI 分析**：AI 识别绿地类型（公园、林地、草地）

---

## 🎓 开发者指南

### 添加新城市

1. 准备 TIF 文件：`cityname.tif`
2. 准备 TFW 文件：`cityname.tfw`
3. 放入 `public/data/UGS-1m/`
4. 更新映射表：

```typescript
const CITY_TIF_MAP: Record<string, string> = {
  // 添加新城市
  深圳市: 'shenzhen',
}

const CITY_COORDS: Record<string, [number, number]> = {
  // 添加坐标
  shenzhen: [22.5431, 114.0579],
}
```

### 调整评分算法

```typescript
// 修改评分公式
greenScore.value = Math.min(100, Math.round(coverage * 2.5))
// 改为其他公式，如：
greenScore.value = Math.min(100, Math.round(coverage * 3.0))
```

### 调整采样窗口

```typescript
// 修改窗口大小
const halfW = Math.min(50, Math.floor(width / 20))
// 改为更大窗口：
const halfW = Math.min(100, Math.floor(width / 10))
```

---

## 📞 技术支持

如有问题，请查看：

- 选址分析源码：`src/views/analysis/SiteSelection.vue`
- geotiff.js 文档：https://geotiffjs.github.io/
- TIF 数据目录：`public/data/UGS-1m/`

---

## ✅ 总结

选址建议功能**已完整集成**绿地栅格数据（UGS-1m），能够：

1. ✅ 读取 30 个城市的 TIF 绿地数据
2. ✅ 分析选址点周边绿化覆盖率
3. ✅ 生成自然环境评分
4. ✅ 与医疗配套分综合评级
5. ✅ 提供选址建议

**无需额外开发**，功能已可用！

---

**版本**: 1.0.0  
**创建日期**: 2026-05-21  
**状态**: ✅ 已完成并运行中
