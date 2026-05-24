// ============================================================
// 城市选择 Store — 现在从真实数据中派生城市列表
// 保持向后兼容，同时支持省/市/区三级联动
// ============================================================

import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'
import { useDataStore } from './data'

export interface City {
  code: string
  name: string
  province?: string
}

export const useCityStore = defineStore('city', () => {
  const dataStore = useDataStore()

  // ── 当前选中的省/市/区 ───────────────────────────────────
  const selectedProvince = ref<string>('')
  const selectedCity     = ref<string>('')
  const selectedDistrict = ref<string>('')

  // ── 向后兼容：currentCity ────────────────────────────────
  const currentCity = computed<City>(() => ({
    code: selectedCity.value
      ? `${selectedProvince.value}__${selectedCity.value}`
      : 'all',
    name: selectedCity.value || selectedProvince.value || '全部',
    province: selectedProvince.value,
  }))

  // ── 向后兼容：cityList（扁平城市列表） ───────────────────
  const cityList = computed<City[]>(() => {
    const list: City[] = [{ code: 'all', name: '全部', province: '' }]
    for (const opt of dataStore.cityOptions) {
      list.push({
        code: opt.cityKey,
        name: opt.city,
        province: opt.province,
      })
    }
    return list
  })

  // ── 省份列表 ─────────────────────────────────────────────
  const provinceList = computed(() => dataStore.provinceList)

  // ── 当前省份下的城市列表 ─────────────────────────────────
  const cityListByProvince = computed(() => dataStore.cityListByProvince)

  // ── 当前城市下的行政区列表 ───────────────────────────────
  const districtList = computed(() => dataStore.districtListByCity)

  // ── 切换省份 ─────────────────────────────────────────────
  function setProvince(province: string) {
    selectedProvince.value = province
    selectedCity.value     = ''
    selectedDistrict.value = ''
    dataStore.filterProvince = province
    dataStore.filterCity     = ''
    dataStore.filterDistrict = ''
    // 自动加载该省数据
    if (province) dataStore.ensureProvinceLoaded(province)
  }

  // ── 切换城市 ─────────────────────────────────────────────
  function setCity(city: City | string) {
    if (typeof city === 'string') {
      // 兼容旧接口：传入城市名
      selectedCity.value = city
      dataStore.filterCity = city
    } else {
      // 新接口：传入 City 对象
      if (city.code === 'all') {
        resetSelection()
        return
      }
      selectedProvince.value = city.province || ''
      selectedCity.value     = city.name
      selectedDistrict.value = ''
      dataStore.filterProvince = city.province || ''
      dataStore.filterCity     = city.name
      dataStore.filterDistrict = ''
    }
  }

  // ── 切换行政区 ───────────────────────────────────────────
  function setDistrict(district: string) {
    selectedDistrict.value   = district
    dataStore.filterDistrict = district
  }

  // ── 重置选择 ─────────────────────────────────────────────
  function resetSelection() {
    selectedProvince.value   = ''
    selectedCity.value       = ''
    selectedDistrict.value   = ''
    dataStore.filterProvince = ''
    dataStore.filterCity     = ''
    dataStore.filterDistrict = ''
  }

  // ── 同步 dataStore 的筛选条件变化 ────────────────────────
  watch(() => dataStore.filterProvince, v => { selectedProvince.value = v })
  watch(() => dataStore.filterCity,     v => { selectedCity.value     = v })
  watch(() => dataStore.filterDistrict, v => { selectedDistrict.value = v })

  return {
    // 状态
    selectedProvince,
    selectedCity,
    selectedDistrict,
    // 向后兼容
    currentCity,
    cityList,
    // 列表
    provinceList,
    cityListByProvince,
    districtList,
    // 方法
    setProvince,
    setCity,
    setDistrict,
    resetSelection,
  }
})
