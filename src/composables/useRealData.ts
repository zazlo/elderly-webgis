// ============================================================
// useRealData — 各页面统一使用的数据接入 composable
// 封装 dataStore 的常用操作，简化页面代码
// ============================================================

import { computed } from 'vue'
import { useDataStore } from '@/stores/data'
import { useCityStore } from '@/stores/city'
import { isInChinaBounds } from '@/utils/chinaGeoBounds'
import type { AnyRecord, InstitutionRecord, CommunityRecord } from '@/types/data'

export function useRealData() {
  const dataStore = useDataStore()
  const cityStore = useCityStore()

  // 注：不再在此处自动调用 dataStore.loadData()。
  // 数据现在按需加载：用户在顶部选择省份后才加载该省的数据。
  // 这样未选省份时全国 16 万条点位不会被无端加载。

  // ── 过滤后的数据（包含边界检查） ──────────────────────────
  const institutions = computed<InstitutionRecord[]>(() => dataStore.filteredInstitutions)
  const communities = computed<CommunityRecord[]>(() => dataStore.filteredCommunities)
  const allRecords = computed<AnyRecord[]>(() => dataStore.filteredAll)

  // 地图数据点：过滤掉境外坐标
  const mapPoints = computed<AnyRecord[]>(() => {
    return dataStore.filteredAllWithCoord.filter((r) => {
      // 排除 (0, 0) 坐标
      if (r.lat === 0 && r.lng === 0) return false
      // 排除境外坐标
      if (!isInChinaBounds(r.lat, r.lng)) return false
      return true
    })
  })

  // ── 统计数据 ──────────────────────────────────────────────
  const districtStats = computed(() => dataStore.districtStats)
  const totalBeds = computed(() => dataStore.totalBeds)
  const tagStats = computed(() => dataStore.tagStats)
  const serviceScopeStats = computed(() => dataStore.serviceScopeStats)

  // ── 当前地区标识（用于 watch 触发刷新） ──────────────────
  const currentRegionKey = computed(
    () => `${dataStore.filterProvince}__${dataStore.filterCity}__${dataStore.filterDistrict}`,
  )

  // ── 加载状态 ──────────────────────────────────────────────
  const loading = computed(() => dataStore.loading)
  const loaded = computed(() => dataStore.loaded)
  const error = computed(() => dataStore.error)

  // ── 当前城市显示名 ────────────────────────────────────────
  const currentLocationName = computed(() => {
    if (dataStore.filterDistrict) return dataStore.filterDistrict
    if (dataStore.filterCity) return dataStore.filterCity
    if (dataStore.filterProvince) return dataStore.filterProvince
    return '全国'
  })

  // ── 为 ECharts 生成柱状图数据 ────────────────────────────
  const barChartData = computed(() => {
    const stats = districtStats.value.slice(0, 10)
    return {
      categories: stats.map((s) => s.name),
      values: stats.map((s) => s.count),
    }
  })

  // ── 为 ECharts 生成饼图数据（标签分布） ──────────────────
  const pieChartData = computed(() => tagStats.value.map((t) => ({ name: t.name, value: t.value })))

  // ── 床位供需仪表盘数据 ────────────────────────────────────
  const bedsGaugeValue = computed(() => {
    const total = totalBeds.value
    if (total === 0) return 0
    // 简单估算：以 10000 床为满载基准
    return Math.min(Math.round((total / 10000) * 100), 100)
  })

  return {
    // 数据
    institutions,
    communities,
    allRecords,
    mapPoints,
    // 统计
    districtStats,
    totalBeds,
    tagStats,
    serviceScopeStats,
    barChartData,
    pieChartData,
    bedsGaugeValue,
    // 状态
    loading,
    loaded,
    error,
    currentRegionKey,
    currentLocationName,
    // store 引用（需要直接操作时使用）
    dataStore,
    cityStore,
  }
}
