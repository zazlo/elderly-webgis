// ============================================================
// 地理点群聚类工具
// 用于从一组散点中识别"密度最高的点群"
// 主要用途：盲区分析时，避免少数离群点把分析边界拉得过大
// ============================================================

export interface GeoPoint {
  lat: number
  lng: number
}

/**
 * 网格聚类（grid-based DBSCAN 简化版）
 *
 * 算法步骤：
 * 1. 将地理空间按 cellSize 切分成网格（单位：度）
 * 2. 把所有点按其所在网格归类
 * 3. 用 BFS 在 8 邻域上把"非空网格"连通成簇
 * 4. 返回包含点数最多的簇内的全部点
 *
 * @param points 输入点集
 * @param cellSize 网格大小（单位：度，约 1 度 ≈ 111 km）。默认 0.05° ≈ 5 km
 * @param minPointsRatio 主簇至少要包含的点数占比下限，避免数据极少时退化。默认 0.5
 * @returns 主簇（最大簇）内的点子集；若输入太少则原样返回
 */
export function getLargestCluster<T extends GeoPoint>(
  points: T[],
  cellSize = 0.05,
  minPointsRatio = 0.5,
): T[] {
  if (points.length <= 5) return points

  // 1. 把每个点映射到网格 (gx, gy)
  const cellMap = new Map<string, T[]>()
  const cellOf = (p: GeoPoint): [number, number] => [
    Math.floor(p.lng / cellSize),
    Math.floor(p.lat / cellSize),
  ]

  for (const p of points) {
    if (!isFinite(p.lat) || !isFinite(p.lng) || (p.lat === 0 && p.lng === 0)) continue
    const [gx, gy] = cellOf(p)
    const key = `${gx},${gy}`
    if (!cellMap.has(key)) cellMap.set(key, [])
    cellMap.get(key)!.push(p)
  }

  if (cellMap.size === 0) return points

  // 2. 8 邻域 BFS 把相邻非空网格合并成簇
  const visited = new Set<string>()
  const clusters: T[][] = []
  const dirs = [
    [-1, -1],
    [0, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
  ]

  for (const startKey of cellMap.keys()) {
    if (visited.has(startKey)) continue
    const cluster: T[] = []
    const queue = [startKey]
    visited.add(startKey)

    while (queue.length > 0) {
      const key = queue.shift()!
      const cellPts = cellMap.get(key)
      if (cellPts) cluster.push(...cellPts)
      const [gx, gy] = key.split(',').map(Number) as [number, number]
      for (const [dx, dy] of dirs) {
        const nKey = `${gx + dx},${gy + dy}`
        if (!visited.has(nKey) && cellMap.has(nKey)) {
          visited.add(nKey)
          queue.push(nKey)
        }
      }
    }
    clusters.push(cluster)
  }

  if (clusters.length === 0) return points

  // 3. 找点数最多的簇
  clusters.sort((a, b) => b.length - a.length)
  const largest = clusters[0]!

  // 4. 兜底：如果主簇太小（说明数据极散，聚类无意义），就返回全部点
  if (largest.length < points.length * minPointsRatio) {
    return points
  }

  return largest
}

/**
 * 自适应网格聚类
 * 当数据范围跨度较大时，自动根据点集 bbox 的对角线选择合适的 cellSize
 *
 * @param points 输入点集
 * @returns 主簇内的点子集
 */
export function getLargestClusterAdaptive<T extends GeoPoint>(points: T[]): T[] {
  if (points.length <= 5) return points

  let minLat = Infinity,
    maxLat = -Infinity,
    minLng = Infinity,
    maxLng = -Infinity
  for (const p of points) {
    if (!isFinite(p.lat) || !isFinite(p.lng) || (p.lat === 0 && p.lng === 0)) continue
    if (p.lat < minLat) minLat = p.lat
    if (p.lat > maxLat) maxLat = p.lat
    if (p.lng < minLng) minLng = p.lng
    if (p.lng > maxLng) maxLng = p.lng
  }

  const span = Math.max(maxLat - minLat, maxLng - minLng)
  // 经验值：网格大小取 bbox 跨度的 1/40，上下限保护
  // bbox 大（跨省）时网格大；bbox 小（市级）时网格小
  let cellSize = span / 40
  if (cellSize < 0.02) cellSize = 0.02 // 不小于 ~2 km
  if (cellSize > 0.5) cellSize = 0.5 // 不大于 ~50 km

  return getLargestCluster(points, cellSize, 0.5)
}
