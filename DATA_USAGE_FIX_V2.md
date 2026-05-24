# 数据使用完整性和坐标异常值过滤修复（最终版）

## 🎯 核心改进

使用 **MAD (Median Absolute Deviation)** 算法直接识别并剔除距离中心点过远的异常坐标，比之前的统计学方法更准确、更稳健。

## 📋 问题描述

### 1. 数据使用不完整

- **热力图**：显示 7000 条，实际有 26000 条（山东省）
- **盲区识别**：只用 3000 条
- **资源评估**：只用 2500 条
- **数据查询**：✅ 正确使用全部数据

### 2. 坐标异常值问题

- 北京的盲区延伸到长春和上海
- 原因：部分养老院坐标错误（如北京的点定位在上海）
- 其他省市也存在类似问题

## 💡 解决方案

### 1. 创建专业的异常值过滤工具

新建 `src/utils/geoOutlierFilter.ts`，使用 **MAD 算法**：

```typescript
/**
 * 使用 MAD 算法过滤地理坐标异常值
 *
 * 步骤：
 * 1. 计算几何中心（使用中位数，比平均值更稳健）
 * 2. 计算所有点到中心的距离（Haversine 公式）
 * 3. 计算距离的中位数和 MAD
 * 4. 设置阈值 = 中位数 + 3 * MAD * 1.4826
 * 5. 剔除距离超过阈值的点
 */
export function filterGeoOutliers<T>(
  data: T[],
  options?: {
    madThreshold?: number // 默认 3
    debug?: boolean // 是否输出调试信息
  },
): T[]
```

### 2. 为什么用 MAD 而不是标准差？

| 方法       | 优点                 | 缺点         | 示例                                  |
| ---------- | -------------------- | ------------ | ------------------------------------- |
| **标准差** | 简单直观             | 受极端值影响 | [1,2,3,4,5,100] → 标准差被100严重影响 |
| **MAD**    | 稳健，不受极端值影响 | 稍复杂       | [1,2,3,4,5,100] → MAD不受100影响      |

### 3. 算法示例

#### 北京市数据（假设）

```
原始数据：5000 条
几何中心：(39.9, 116.4)
距离中位数：15 km
MAD：8 km
阈值：15 + 3 * 8 * 1.4826 ≈ 50 km

处理结果：
✓ 点A (40.1, 116.5) 距离 12 km → 保留（正常）
✓ 点B (39.8, 116.3) 距离 18 km → 保留（正常）
✗ 点C (31.2, 121.5) 距离 1200 km → 剔除（上海）
✗ 点D (43.8, 125.3) 距离 900 km → 剔除（长春）

最终：4998 条有效数据
```

## 📁 修改文件

### 新建文件

- ✅ `src/utils/geoOutlierFilter.ts` - MAD 异常值过滤工具

### 修改文件

- ✅ `src/views/analysis/Heatmap.vue` - 热力图
- ✅ `src/views/analysis/BlindSpot.vue` - 盲区识别
- ✅ `src/views/analysis/Evaluation.vue` - 资源评估

### 统一的数据过滤逻辑

```typescript
const institutions = computed(() => {
  // 1. 基础过滤：有效坐标 + 中国境内
  const baseFiltered = dataStore.filteredInstitutions.filter(
    (i) => i.lat !== 0 && i.lng !== 0 && isInChinaPrecise(i.lat, i.lng),
  )

  // 2. 如果选择了具体城市，剔除地理异常值
  if (dataStore.filterCity && baseFiltered.length > 10) {
    return filterGeoOutliers(baseFiltered, {
      madThreshold: 3,
      debug: false,
    })
  }

  return baseFiltered
})
```

## ✅ 效果预期

### 数据完整性

- ✅ 热力图（完整模式）：26000+ 条
- ✅ 盲区识别：26000+ 条
- ✅ 资源评估：26000+ 条

### 坐标准确性

- ✅ 自动剔除异常坐标
- ✅ 盲区不会延伸到其他城市
- ✅ 根据数据分布自适应阈值

## 🔧 使用示例

### 基础用法

```typescript
import { filterGeoOutliers } from '@/utils/geoOutlierFilter'

const filtered = filterGeoOutliers(institutions, {
  madThreshold: 3, // 3 倍 MAD
  debug: false,
})
```

### 调试模式

```typescript
const filtered = filterGeoOutliers(institutions, {
  madThreshold: 3,
  debug: true, // 输出详细信息
})

// 控制台输出：
// [GeoOutlierFilter] 中心点: (39.9042, 116.4074)
// [GeoOutlierFilter] 距离中位数: 15.23 km
// [GeoOutlierFilter] MAD: 8.45 km
// [GeoOutlierFilter] 距离阈值: 52.78 km
// [GeoOutlierFilter] 剔除 2 个异常点
//   - 异常点: (31.2304, 121.4737), 距离: 1200.45 km
//   - 异常点: (43.8171, 125.3235), 距离: 900.23 km
```

## 📊 技术优势

### 1. 稳健性

- MAD 不受极端值影响
- 中位数比平均值更稳健
- 自动适应数据分布

### 2. 准确性

- Haversine 公式计算真实距离
- 3σ 原则保留 99.7% 正常数据
- 双重过滤：地理边界 + 异常值

### 3. 性能

- 只在选择城市时启用
- 数据量 < 10 不过滤
- 时间复杂度 O(n log n)

### 4. 可维护性

- 独立的 TypeScript 工具
- 完整的类型定义
- 可选的调试模式

## 🧪 测试建议

### 数据量测试

```
山东省：
- 数据查询：26000+ ✓
- 热力图：26000+ ✓
- 盲区识别：26000+ ✓
- 资源评估：26000+ ✓
```

### 异常值过滤测试

```
北京市：
- 总数据：5000
- 异常点：2（上海、长春）
- 过滤后：4998 ✓
- 盲区范围：仅北京市内 ✓
```

### 边界情况测试

```
- 数据量 < 10：不过滤 ✓
- 未选择城市：不过滤 ✓
- 全部正常：不剔除 ✓
```

## ⚠️ 注意事项

1. **性能**：仅在选择城市时启用异常值过滤
2. **阈值**：默认 3 倍 MAD，可调整为 2-4
3. **数据质量**：只能排除明显错误，无法修复原始数据
4. **调试**：开发环境可启用 `debug: true`

## 📚 算法参考

- **Haversine Formula**: 计算地球表面两点距离
- **Median Absolute Deviation**: 稳健的离散度度量
- **Outlier Detection**: Leys et al. (2013)

---

**修复日期**: 2026-05-23  
**版本**: v2.0 (最终版)  
**算法**: MAD (Median Absolute Deviation)
