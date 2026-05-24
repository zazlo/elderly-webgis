// ============================================================
// 地理坐标异常值过滤工具
// 用于剔除同一城市/省份中坐标明显错误的数据点
// ============================================================

/**
 * 计算两点之间的距离（单位：公里）
 * 使用 Haversine 公式
 */
function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371 // 地球半径（公里）
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * 计算数组的中位数
 */
function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!
}

/**
 * 计算中位数绝对偏差 (MAD - Median Absolute Deviation)
 * MAD 是一种稳健的离散度度量，不受极端值影响
 */
function mad(values: number[], medianValue: number): number {
  const deviations = values.map((v) => Math.abs(v - medianValue))
  return median(deviations)
}

/**
 * 过滤地理坐标异常值
 *
 * 算法原理：
 * 1. 计算所有点到中心点的距离
 * 2. 使用中位数和 MAD 识别异常值
 * 3. 剔除距离超过阈值的点
 *
 * @param data 包含 lat, lng 的数据数组
 * @param options 配置选项
 * @returns 过滤后的数据数组
 */
export function filterGeoOutliers<T extends { lat: number; lng: number }>(
  data: T[],
  options: {
    /** MAD 倍数阈值，默认 3（相当于 3σ） */
    madThreshold?: number
    /** 最小保留数据量，默认 3 */
    minDataPoints?: number
    /** 是否输出调试信息 */
    debug?: boolean
  } = {},
): T[] {
  const { madThreshold = 3, minDataPoints = 3, debug = false } = options

  // 数据量太少，不过滤
  if (data.length <= minDataPoints) {
    return data
  }

  // 1. 计算几何中心点（使用中位数，更稳健）
  const lats = data.map((d) => d.lat)
  const lngs = data.map((d) => d.lng)
  const centerLat = median(lats)
  const centerLng = median(lngs)

  if (debug) {
    console.log(`[GeoOutlierFilter] 中心点: (${centerLat.toFixed(4)}, ${centerLng.toFixed(4)})`)
  }

  // 2. 计算所有点到中心点的距离
  const distances = data.map((d) => haversineDistance(d.lat, d.lng, centerLat, centerLng))

  // 3. 计算距离的中位数和 MAD
  const medianDistance = median(distances)
  const madDistance = mad(distances, medianDistance)

  if (debug) {
    console.log(`[GeoOutlierFilter] 距离中位数: ${medianDistance.toFixed(2)} km`)
    console.log(`[GeoOutlierFilter] MAD: ${madDistance.toFixed(2)} km`)
  }

  // 4. 计算阈值
  // 使用 MAD * 1.4826 来估计标准差（对于正态分布）
  // 然后使用 madThreshold 倍的标准差作为阈值
  const threshold = medianDistance + madThreshold * madDistance * 1.4826

  if (debug) {
    console.log(`[GeoOutlierFilter] 距离阈值: ${threshold.toFixed(2)} km`)
  }

  // 5. 过滤异常值
  const filtered = data.filter((d, i) => distances[i]! <= threshold)

  const removedCount = data.length - filtered.length
  if (debug && removedCount > 0) {
    console.log(`[GeoOutlierFilter] 剔除 ${removedCount} 个异常点`)
    // 输出被剔除的点的信息
    data.forEach((d, i) => {
      if (distances[i]! > threshold) {
        console.log(
          `  - 异常点: (${d.lat.toFixed(4)}, ${d.lng.toFixed(4)}), 距离: ${distances[i]!.toFixed(2)} km`,
        )
      }
    })
  }

  return filtered
}

/**
 * 简化版：直接剔除距离中心点过远的点
 *
 * @param data 包含 lat, lng 的数据数组
 * @param maxDistanceKm 最大允许距离（公里），默认自动计算
 * @returns 过滤后的数据数组
 */
export function filterByDistance<T extends { lat: number; lng: number }>(
  data: T[],
  maxDistanceKm?: number,
): T[] {
  if (data.length <= 3) return data

  // 计算几何中心点
  const lats = data.map((d) => d.lat)
  const lngs = data.map((d) => d.lng)
  const centerLat = median(lats)
  const centerLng = median(lngs)

  // 计算所有点到中心点的距离
  const distances = data.map((d) => haversineDistance(d.lat, d.lng, centerLat, centerLng))

  // 如果没有指定最大距离，使用中位数 + 3 * MAD
  let threshold: number
  if (maxDistanceKm !== undefined) {
    threshold = maxDistanceKm
  } else {
    const medianDistance = median(distances)
    const madDistance = mad(distances, medianDistance)
    threshold = medianDistance + 3 * madDistance * 1.4826
  }

  // 过滤
  return data.filter((d, i) => distances[i]! <= threshold)
}

/**
 * 获取异常点信息（用于调试）
 */
export function getOutlierInfo<T extends { lat: number; lng: number; name?: string }>(
  data: T[],
  madThreshold = 3,
): {
  centerLat: number
  centerLng: number
  medianDistance: number
  madDistance: number
  threshold: number
  outliers: Array<{
    data: T
    distance: number
    isOutlier: boolean
  }>
} {
  if (data.length === 0) {
    return {
      centerLat: 0,
      centerLng: 0,
      medianDistance: 0,
      madDistance: 0,
      threshold: 0,
      outliers: [],
    }
  }

  const lats = data.map((d) => d.lat)
  const lngs = data.map((d) => d.lng)
  const centerLat = median(lats)
  const centerLng = median(lngs)

  const distances = data.map((d) => haversineDistance(d.lat, d.lng, centerLat, centerLng))
  const medianDistance = median(distances)
  const madDistance = mad(distances, medianDistance)
  const threshold = medianDistance + madThreshold * madDistance * 1.4826

  const outliers = data.map((d, i) => ({
    data: d,
    distance: distances[i]!,
    isOutlier: distances[i]! > threshold,
  }))

  return {
    centerLat,
    centerLng,
    medianDistance,
    madDistance,
    threshold,
    outliers,
  }
}
