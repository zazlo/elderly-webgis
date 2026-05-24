// ============================================================
// 核心数据 Store — 按省份懒加载，支持本地 JSON 和远程 CDN
// ============================================================

import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type {
  InstitutionRecord,
  CommunityRecord,
  AnyRecord,
  RegionNode,
  CityOption,
} from '@/types/data'
import {
  loadMeta,
  loadProvinceData,
  loadAllProvinces,
  clearAllCache,
  type DataMeta,
} from '@/utils/dataLoader'
import {
  loadMetaV2,
  loadProvinceLite,
  loadAllProvincesLite,
  clearAllCacheV2,
} from '@/utils/dataLoaderV2'

// 是否使用 V2 优化版加载器（lite 包 + 自动压缩）
const USE_V2_LOADER = import.meta.env.VITE_DATA_USE_V2 === 'true' || true

export const useDataStore = defineStore('data', () => {
  // ── 原始数据 ────────────────────────────────────────────
  const institutionList = ref<InstitutionRecord[]>([])
  const communityList = ref<CommunityRecord[]>([])

  // ── 加载状态 ────────────────────────────────────────────
  const loading = ref(false)
  const loaded = ref(false)
  const loadProgress = ref(0)
  const loadingProvince = ref('')
  const error = ref<string | null>(null)
  const meta = ref<DataMeta | null>(null)

  // ── 已加载的省份集合 ─────────────────────────────────────
  const loadedProvinces = ref<Set<string>>(new Set())

  // ── 当前筛选条件 ─────────────────────────────────────────
  const filterProvince = ref<string>('')
  const filterCity = ref<string>('')
  const filterDistrict = ref<string>('')
  const filterKeyword = ref<string>('')
  const filterTags = ref<string[]>([])

  // ── 初始化：加载元数据 ───────────────────────────────────
  async function initMeta() {
    try {
      if (USE_V2_LOADER) {
        const m = await loadMetaV2()
        // 兼容旧 DataMeta 格式
        meta.value = {
          version: m.version,
          buildTime: m.buildTime,
          instTotal: m.instTotal,
          commTotal: m.commTotal,
          provinces: m.provinces,
          instFiles: m.instLiteFiles,
          commFiles: m.commLiteFiles,
        } as DataMeta
        console.log(`[DataStore V2] 元数据加载完成，共 ${m.provinces.length} 个省份`)
      } else {
        meta.value = await loadMeta()
        console.log(`[DataStore] 元数据加载完成，共 ${meta.value.provinces.length} 个省份`)
      }
    } catch (e) {
      error.value = `元数据加载失败: ${e}`
      console.error('[DataStore]', e)
    }
  }

  // ── 加载指定省份数据 ─────────────────────────────────────
  async function loadProvince(province: string) {
    if (loadedProvinces.value.has(province)) return
    if (!province) return

    loading.value = true
    loadingProvince.value = province

    try {
      const result = USE_V2_LOADER
        ? await loadProvinceLite(province)
        : await loadProvinceData(province)

      const existingInstIds = new Set(institutionList.value.map((r) => r.id))
      const existingCommIds = new Set(communityList.value.map((r) => r.id))

      for (const r of result.institutions) {
        if (!existingInstIds.has(r.id)) institutionList.value.push(r)
      }
      for (const r of result.communities) {
        if (!existingCommIds.has(r.id)) communityList.value.push(r)
      }

      loadedProvinces.value.add(province)
      console.log(
        `[DataStore] ${province} 加载完成：机构 ${result.institutions.length} 条，社区 ${result.communities.length} 条`,
      )
    } catch (e) {
      console.error(`[DataStore] ${province} 加载失败:`, e)
    } finally {
      loading.value = false
      loadingProvince.value = ''
    }
  }

  // ── 加载全部数据（全国视图） ─────────────────────────────
  async function loadData() {
    if (loaded.value || loading.value) return

    loading.value = true
    loadProgress.value = 0
    error.value = null

    try {
      if (!meta.value) await initMeta()
      if (!meta.value) return

      const result = USE_V2_LOADER
        ? await loadAllProvincesLite((done, total, prov) => {
            loadProgress.value = Math.round((done / total) * 100)
            loadingProvince.value = prov
          })
        : await loadAllProvinces((done, total, prov) => {
            loadProgress.value = Math.round((done / total) * 100)
            loadingProvince.value = prov
          })

      institutionList.value = result.institutions
      communityList.value = result.communities
      loadedProvinces.value = new Set(meta.value.provinces)
      loaded.value = true
      loadProgress.value = 100

      console.log(
        `[DataStore] 全量加载完成：机构 ${result.institutions.length} 条，社区 ${result.communities.length} 条`,
      )
    } catch (e) {
      error.value = String(e)
      console.error('[DataStore] 加载失败:', e)
    } finally {
      loading.value = false
      loadingProvince.value = ''
    }
  }

  // ── 按省份筛选时自动加载该省数据 ────────────────────────
  async function ensureProvinceLoaded(province: string) {
    if (!province || loadedProvinces.value.has(province)) return
    await loadProvince(province)
  }

  // ── 强制重新加载 ─────────────────────────────────────────
  async function reloadData() {
    if (USE_V2_LOADER) await clearAllCacheV2()
    else await clearAllCache()
    institutionList.value = []
    communityList.value = []
    loadedProvinces.value = new Set()
    loaded.value = false
    meta.value = null
    await loadData()
  }

  // ── 省份列表（从元数据获取） ─────────────────────────────
  const provinceList = computed<string[]>(() => meta.value?.provinces ?? [])

  // ── 当前省份下的城市列表 ─────────────────────────────────
  const cityListByProvince = computed<string[]>(() => {
    if (!filterProvince.value) return []
    const set = new Set<string>()
    for (const r of [...institutionList.value, ...communityList.value]) {
      if (r.province === filterProvince.value && r.city) set.add(r.city)
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'zh'))
  })

  // ── 当前城市下的行政区列表 ───────────────────────────────
  // 数据中机构的 adminDistrict 实际上是行政区划代码（如 "110101000000"），
  // 且每个城市通常只对应一个代码，所以这里只返回那些"真正有多个代码"的城市的列表。
  // 对于只有单一代码的城市，下拉直接为空，从而隐藏区县选项。
  const districtListByCity = computed<string[]>(() => {
    if (!filterCity.value) return []
    const set = new Set<string>()
    for (const r of institutionList.value) {
      if (r.city === filterCity.value && r.adminDistrict) set.add(r.adminDistrict)
    }
    if (set.size <= 1) return []
    return [...set].sort((a, b) => a.localeCompare(b, 'zh'))
  })

  // ── 城市选项（扁平） ─────────────────────────────────────
  const cityOptions = computed<CityOption[]>(() => {
    const seen = new Set<string>()
    const options: CityOption[] = []
    for (const r of [...institutionList.value, ...communityList.value]) {
      const key = `${r.province}__${r.city}`
      if (!seen.has(key) && r.province && r.city) {
        seen.add(key)
        options.push({ province: r.province, city: r.city, cityKey: key })
      }
    }
    return options.sort(
      (a, b) => a.province.localeCompare(b.province, 'zh') || a.city.localeCompare(b.city, 'zh'),
    )
  })

  // ── 通用过滤函数 ─────────────────────────────────────────
  function matchesFilter(r: AnyRecord): boolean {
    if (filterProvince.value && r.province !== filterProvince.value) return false
    if (filterCity.value && r.city !== filterCity.value) return false
    if (filterDistrict.value) {
      // 机构记录用 adminDistrict 匹配，社区记录用 adminCode 匹配（两者都是行政区划代码）
      const dist =
        r.dataSource === 'institution'
          ? (r as InstitutionRecord).adminDistrict || ''
          : (r as CommunityRecord).adminCode || ''
      if (dist !== filterDistrict.value) return false
    }
    if (filterKeyword.value) {
      const kw = filterKeyword.value.toLowerCase()
      const searchable = [r.name, r.address, (r as InstitutionRecord).description || '']
        .join(' ')
        .toLowerCase()
      if (!searchable.includes(kw)) return false
    }
    if (filterTags.value.length > 0) {
      if (!filterTags.value.some((t) => r.tagList.includes(t))) return false
    }
    return true
  }

  // ── 过滤结果 ─────────────────────────────────────────────
  const filteredInstitutions = computed<InstitutionRecord[]>(() =>
    institutionList.value.filter(matchesFilter),
  )

  const filteredCommunities = computed<CommunityRecord[]>(() =>
    communityList.value.filter(matchesFilter),
  )

  const filteredAll = computed<AnyRecord[]>(() => [
    ...filteredInstitutions.value,
    ...filteredCommunities.value,
  ])

  // ── 地图渲染用（限制 5000 条，采样） ────────────────────
  const filteredAllWithCoord = computed<AnyRecord[]>(() => {
    const all = filteredAll.value.filter((r) => r.lat !== 0 && r.lng !== 0)
    if (all.length <= 5000) return all
    const step = Math.ceil(all.length / 5000)
    return all.filter((_, i) => i % step === 0)
  })

  // ── 统计 ─────────────────────────────────────────────────
  const districtStats = computed<{ name: string; count: number }[]>(() => {
    const map = new Map<string, number>()
    for (const r of filteredInstitutions.value) {
      const key = r.adminDistrict || r.city || '未知'
      map.set(key, (map.get(key) ?? 0) + 1)
    }
    for (const r of filteredCommunities.value) {
      const key = r.city || '未知'
      map.set(key, (map.get(key) ?? 0) + 1)
    }
    return [...map.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  })

  const totalBeds = computed<number>(() =>
    filteredInstitutions.value.reduce((s, r) => s + r.bedsCount, 0),
  )

  const tagStats = computed<{ name: string; value: number }[]>(() => {
    const map = new Map<string, number>()
    for (const r of filteredAll.value) {
      for (const tag of r.tagList) {
        if (tag) map.set(tag, (map.get(tag) ?? 0) + 1)
      }
    }
    return [...map.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10)
  })

  const serviceScopeStats = computed<{ name: string; value: number }[]>(() => {
    const map = new Map<string, number>()
    for (const r of filteredCommunities.value) {
      const scope = r.serviceScope || '未知'
      map.set(scope, (map.get(scope) ?? 0) + 1)
    }
    return [...map.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
  })

  // ── 地区树 ───────────────────────────────────────────────
  const regionTree = computed<RegionNode[]>(() => {
    const provinceMap = new Map<string, Map<string, Set<string>>>()
    for (const r of institutionList.value) {
      const prov = r.province || '未知'
      const city = r.city || '未知'
      const dist = r.adminDistrict || ''
      if (!provinceMap.has(prov)) provinceMap.set(prov, new Map())
      const cm = provinceMap.get(prov)!
      if (!cm.has(city)) cm.set(city, new Set())
      if (dist) cm.get(city)!.add(dist)
    }
    for (const r of communityList.value) {
      const prov = r.province || '未知'
      const city = r.city || '未知'
      if (!provinceMap.has(prov)) provinceMap.set(prov, new Map())
      const cm = provinceMap.get(prov)!
      if (!cm.has(city)) cm.set(city, new Set())
    }
    const tree: RegionNode[] = []
    for (const [prov, cm] of provinceMap) {
      const cityNodes: RegionNode[] = []
      for (const [city, distSet] of cm) {
        cityNodes.push({
          label: city,
          value: city,
          children:
            distSet.size > 0 ? [...distSet].map((d) => ({ label: d, value: d })) : undefined,
        })
      }
      tree.push({ label: prov, value: prov, children: cityNodes })
    }
    return tree.sort((a, b) => a.label.localeCompare(b.label, 'zh'))
  })

  // ── 重置筛选 ─────────────────────────────────────────────
  function resetFilter() {
    filterProvince.value = ''
    filterCity.value = ''
    filterDistrict.value = ''
    filterKeyword.value = ''
    filterTags.value = []
  }

  function filterByCity(province: string, city: string) {
    filterProvince.value = province
    filterCity.value = city
    filterDistrict.value = ''
  }

  return {
    // 原始数据
    institutionList,
    communityList,
    // 状态
    loading,
    loaded,
    loadProgress,
    loadingProvince,
    error,
    meta,
    loadedProvinces,
    // 筛选条件
    filterProvince,
    filterCity,
    filterDistrict,
    filterKeyword,
    filterTags,
    // 地区选项
    regionTree,
    cityOptions,
    provinceList,
    cityListByProvince,
    districtListByCity,
    // 过滤结果
    filteredInstitutions,
    filteredCommunities,
    filteredAll,
    filteredAllWithCoord,
    // 统计
    districtStats,
    totalBeds,
    tagStats,
    serviceScopeStats,
    // 方法
    loadData,
    loadProvince,
    ensureProvinceLoaded,
    reloadData,
    initMeta,
    resetFilter,
    filterByCity,
  }
})
