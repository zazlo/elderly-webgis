// ============================================================
// 中国地理边界检查工具（严格版本）
// 用于过滤掉经纬度错误的数据点
// 排除蒙古、俄罗斯、日本、印度等周边国家
// ============================================================

/**
 * 中国大陆边界（更严格的矩形边界）
 */
const CHINA_BOUNDS = {
  minLat: 18.2, // 最南端（海南三沙）
  maxLat: 53.5, // 最北端（黑龙江漠河）
  minLng: 73.5, // 最西端（新疆帕米尔高原）
  maxLng: 134.8, // 最东端（黑龙江抚远）
}

/**
 * 排除区域定义（明确的境外区域）
 */
const EXCLUDED_REGIONS = [
  // 蒙古国主要区域
  { minLat: 41.5, maxLat: 52.2, minLng: 87.7, maxLng: 119.9, name: '蒙古国' },

  // 俄罗斯远东区域
  { minLat: 50.0, maxLat: 54.0, minLng: 127.0, maxLng: 135.0, name: '俄罗斯远东' },

  // 日本区域
  { minLat: 24.0, maxLat: 46.0, minLng: 122.9, maxLng: 154.0, name: '日本' },

  // 朝鲜半岛东部（韩国、朝鲜东海岸）
  { minLat: 33.0, maxLat: 43.0, minLng: 124.0, maxLng: 131.0, name: '朝鲜半岛东部' },

  // 印度北部
  { minLat: 27.0, maxLat: 37.0, minLng: 73.5, maxLng: 80.0, name: '印度北部' },

  // 中亚国家（哈萨克斯坦、吉尔吉斯斯坦等）
  { minLat: 40.0, maxLat: 50.0, minLng: 46.0, maxLng: 87.0, name: '中亚' },

  // 东南亚（缅甸、老挝、越南北部）
  { minLat: 18.0, maxLat: 28.0, minLng: 92.0, maxLng: 106.0, name: '东南亚' },
]

/**
 * 中国各省份的核心区域（用于正向验证）
 */
const CHINA_CORE_REGIONS = [
  // 东北三省
  { minLat: 40.0, maxLat: 53.5, minLng: 121.0, maxLng: 134.8, name: '东北三省' },
  // 华北
  { minLat: 34.0, maxLat: 42.0, minLng: 110.0, maxLng: 120.0, name: '华北' },
  // 华东
  { minLat: 25.0, maxLat: 35.0, minLng: 115.0, maxLng: 122.5, name: '华东' },
  // 华中
  { minLat: 24.0, maxLat: 34.0, minLng: 108.0, maxLng: 116.0, name: '华中' },
  // 华南
  { minLat: 18.2, maxLat: 26.0, minLng: 105.0, maxLng: 117.0, name: '华南' },
  // 西南
  { minLat: 21.0, maxLat: 34.0, minLng: 97.0, maxLng: 110.0, name: '西南' },
  // 西北
  { minLat: 31.0, maxLat: 49.0, minLng: 73.5, maxLng: 111.0, name: '西北' },
]

/**
 * 检查坐标是否在排除区域内
 */
function isInExcludedRegion(lat: number, lng: number): boolean {
  for (const region of EXCLUDED_REGIONS) {
    if (
      lat >= region.minLat &&
      lat <= region.maxLat &&
      lng >= region.minLng &&
      lng <= region.maxLng
    ) {
      return true
    }
  }
  return false
}

/**
 * 检查坐标是否在中国核心区域内
 */
function isInChinaCoreRegion(lat: number, lng: number): boolean {
  for (const region of CHINA_CORE_REGIONS) {
    if (
      lat >= region.minLat &&
      lat <= region.maxLat &&
      lng >= region.minLng &&
      lng <= region.maxLng
    ) {
      return true
    }
  }
  return false
}

/**
 * 检查坐标是否在中国境内（基础检查 + 排除区域）
 * @param lat 纬度
 * @param lng 经度
 * @returns 是否在中国境内
 */
export function isInChinaBounds(lat: number, lng: number): boolean {
  // 检查是否为有效坐标
  if (lat === 0 && lng === 0) return false
  if (!isFinite(lat) || !isFinite(lng)) return false
  if (isNaN(lat) || isNaN(lng)) return false

  // 检查是否在中国边界内
  if (
    lat < CHINA_BOUNDS.minLat ||
    lat > CHINA_BOUNDS.maxLat ||
    lng < CHINA_BOUNDS.minLng ||
    lng > CHINA_BOUNDS.maxLng
  ) {
    return false
  }

  // 检查是否在排除区域内
  if (isInExcludedRegion(lat, lng)) {
    return false
  }

  return true
}

/**
 * 更精确的中国边界检查（推荐使用）
 * 结合核心区域和排除区域的双重验证
 */
export function isInChinaPrecise(lat: number, lng: number): boolean {
  // 先进行基础边界检查
  if (!isInChinaBounds(lat, lng)) return false

  // 如果在核心区域内，直接返回 true
  if (isInChinaCoreRegion(lat, lng)) return true

  // 对于边界区域，进行更严格的检查
  // 排除明显的境外区域

  // 蒙古国区域（更精确）
  if (lat >= 46.0 && lat <= 52.0 && lng >= 87.7 && lng <= 119.9) {
    // 如果纬度 > 49°N 且经度在 100-115°E，可能是蒙古国
    if (lat > 49.0 && lng >= 100.0 && lng <= 115.0) {
      return false
    }
  }

  // 俄罗斯远东（更精确）
  if (lat > 48.0 && lng > 130.0) {
    // 黑龙江最东端约在 48.3°N, 134.8°E
    // 如果纬度 > 50°N 或经度 > 133°E，很可能是俄罗斯
    if (lat > 50.0 || lng > 133.0) {
      return false
    }
  }

  // 日本区域（东海以东）
  if (lng > 123.0) {
    // 中国东海岸最东约在 122.5°E
    // 如果经度 > 123.5°E 且纬度在 30-40°N，可能是日本
    if (lng > 123.5 && lat >= 30.0 && lat <= 40.0) {
      return false
    }
  }

  // 朝鲜半岛
  if (lat >= 37.0 && lat <= 43.0 && lng >= 124.0 && lng <= 130.5) {
    // 辽宁东部和吉林东部在这个范围
    // 如果经度 > 128°E，可能是朝鲜半岛
    if (lng > 128.0) {
      return false
    }
  }

  // 印度北部
  if (lat >= 27.0 && lat <= 36.0 && lng >= 73.5 && lng <= 80.0) {
    // 西藏西部在这个范围
    // 如果纬度 < 30°N，可能是印度
    if (lat < 30.0) {
      return false
    }
  }

  // 中亚国家
  if (lng < 80.0 && lat > 40.0) {
    // 新疆西部在这个范围
    // 如果经度 < 75°E，可能是中亚国家
    if (lng < 75.0) {
      return false
    }
  }

  // 东南亚（缅甸、老挝、越南）
  if (lat < 26.0 && lng < 106.0) {
    // 云南南部和广西西部在这个范围
    // 如果纬度 < 22°N 且经度 < 100°E，可能是缅甸
    if (lat < 22.0 && lng < 100.0) {
      return false
    }
  }

  return true
}

/**
 * 过滤数据数组，只保留在中国境内的数据点
 * @param data 数据数组
 * @param precise 是否使用精确边界检查（默认 true，推荐）
 * @returns 过滤后的数据数组
 */
export function filterChinaData<T extends { lat: number; lng: number }>(
  data: T[],
  precise = true,
): T[] {
  const checkFn = precise ? isInChinaPrecise : isInChinaBounds
  return data.filter((item) => checkFn(item.lat, item.lng))
}

/**
 * 统计数据中境外坐标的数量
 * @param data 数据数组
 * @param precise 是否使用精确边界检查（默认 true）
 * @returns 统计结果
 */
export function countOutOfBoundsData<T extends { lat: number; lng: number }>(
  data: T[],
  precise = true,
): {
  total: number
  outOfBounds: number
  invalid: number
  valid: number
  excludedRegions: Record<string, number>
} {
  let outOfBounds = 0
  let invalid = 0
  const excludedRegions: Record<string, number> = {}

  const checkFn = precise ? isInChinaPrecise : isInChinaBounds

  for (const item of data) {
    if (item.lat === 0 && item.lng === 0) {
      invalid++
    } else if (!checkFn(item.lat, item.lng)) {
      outOfBounds++

      // 统计是哪个排除区域
      for (const region of EXCLUDED_REGIONS) {
        if (
          item.lat >= region.minLat &&
          item.lat <= region.maxLat &&
          item.lng >= region.minLng &&
          item.lng <= region.maxLng
        ) {
          excludedRegions[region.name] = (excludedRegions[region.name] || 0) + 1
          break
        }
      }
    }
  }

  return {
    total: data.length,
    outOfBounds,
    invalid,
    valid: data.length - outOfBounds - invalid,
    excludedRegions,
  }
}

/**
 * 获取中国边界信息（用于调试）
 */
export function getChinaBounds() {
  return {
    bounds: { ...CHINA_BOUNDS },
    excludedRegions: EXCLUDED_REGIONS.map((r) => ({ ...r })),
    coreRegions: CHINA_CORE_REGIONS.map((r) => ({ ...r })),
  }
}

/**
 * 常见的坐标系转换错误检测
 */
export function detectCoordSystemError(
  lat: number,
  lng: number,
): {
  isError: boolean
  reason?: string
} {
  const nearChina =
    lat >= CHINA_BOUNDS.minLat - 5 &&
    lat <= CHINA_BOUNDS.maxLat + 5 &&
    lng >= CHINA_BOUNDS.minLng - 5 &&
    lng <= CHINA_BOUNDS.maxLng + 5

  if (nearChina && !isInChinaPrecise(lat, lng)) {
    return {
      isError: true,
      reason: '坐标在中国附近但不在边界内，可能是坐标系转换错误或位于境外',
    }
  }

  if (!nearChina) {
    return {
      isError: true,
      reason: '坐标完全不在中国及周边区域',
    }
  }

  return { isError: false }
}
