<template>
  <div class="map-page">
    <!-- 地图容器（铺满全屏） -->
    <div ref="mapRef" class="map-container"></div>

    <!-- 顶部搜索栏 -->
    <div class="search-bar">
      <div class="search-input-wrapper">
        <svg class="search-icon" viewBox="0 0 20 20" fill="currentColor">
          <path
            fill-rule="evenodd"
            d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
            clip-rule="evenodd"
          />
        </svg>
        <input
          v-model="searchKeyword"
          type="text"
          placeholder="搜索养老院名称或地址..."
          class="search-input"
          @input="handleSearch"
          @keyup.enter="focusFirstResult"
        />
        <button v-if="searchKeyword" class="clear-btn" @click="clearSearch">✕</button>
      </div>
      <div v-if="searchResults.length > 0" class="search-results">
        <div
          v-for="(result, idx) in searchResults.slice(0, 8)"
          :key="result.id"
          class="search-result-item"
          @click="flyToMarker(result)"
        >
          <span class="result-icon">📍</span>
          <div class="result-info">
            <div class="result-name">{{ result.name }}</div>
            <div class="result-address">{{ result.address || result.detailAddress }}</div>
          </div>
          <span
            class="result-type"
            :style="{ color: result.dataSource === 'institution' ? '#10b981' : '#3b82f6' }"
          >
            {{ result.dataSource === 'institution' ? '机构' : '社区' }}
          </span>
        </div>
        <div v-if="searchResults.length > 8" class="search-more">
          还有 {{ searchResults.length - 8 }} 个结果...
        </div>
      </div>
    </div>

    <!-- 右上角控制面板 -->
    <div class="control-panel">
      <div class="panel-header" @click="panelCollapsed = !panelCollapsed">
        <span class="panel-icon">🗺️</span>
        <span class="panel-title">图层控制</span>
        <button class="panel-toggle">
          {{ panelCollapsed ? '▼' : '▲' }}
        </button>
      </div>

      <transition name="panel-slide">
        <div v-show="!panelCollapsed" class="panel-body">
          <!-- 底图切换 -->
          <div class="section">
            <p class="section-label">底图样式</p>
            <div class="tile-options">
              <label
                v-for="tile in tileOptions"
                :key="tile.id"
                class="tile-option"
                :class="{ active: activeTile === tile.id }"
                @click="switchTile(tile.id)"
              >
                <span class="tile-dot" :style="{ background: tile.color }"></span>
                {{ tile.name }}
              </label>
            </div>
          </div>

          <div class="divider"></div>

          <!-- 图层显隐 -->
          <div class="section">
            <p class="section-label">数据图层</p>
            <label v-for="layer in layerOptions" :key="layer.id" class="layer-row">
              <input
                type="checkbox"
                class="layer-checkbox"
                :checked="activeLayers.includes(layer.id)"
                @change="toggleLayer(layer.id)"
              />
              <span class="layer-dot" :style="{ background: layer.color }"></span>
              <span class="layer-name">{{ layer.name }}</span>
              <span class="layer-count">{{ (layerCounts as Record<string, number>)[layer.id] ?? 0 }}</span>
            </label>
          </div>

          <div class="divider"></div>

          <!-- 统计信息 -->
          <div class="section stats-row">
            <div class="stat-item">
              <span class="stat-val">{{ visibleCount }}</span>
              <span class="stat-key">当前显示</span>
            </div>
            <div class="stat-item">
              <span class="stat-val">{{ totalCount }}</span>
              <span class="stat-key">全国总数</span>
            </div>
          </div>

          <div class="divider"></div>

          <!-- 快捷操作 -->
          <div class="section">
            <p class="section-label">快捷操作</p>
            <button class="action-btn" @click="showStatistics = true">
              <span>📊</span>
              <span>数据统计</span>
            </button>
            <button class="action-btn" @click="loadAllData">
              <span>🌏</span>
              <span>加载全国</span>
            </button>
          </div>
        </div>
      </transition>
    </div>

    <!-- 左下角图例 -->
    <div class="legend">
      <div class="legend-title">聚合数量</div>
      <div class="legend-items">
        <div class="legend-item" v-for="item in clusterLegend" :key="item.label">
          <span class="legend-dot" :style="{ background: item.color }"></span>
          <span>{{ item.label }}</span>
        </div>
      </div>
    </div>

    <!-- 数据统计对话框 -->
    <el-dialog
      v-model="showStatistics"
      title="全国养老院数据统计"
      width="600px"
      :append-to-body="true"
    >
      <div class="statistics-content">
        <div class="stat-summary">
          <div class="summary-card">
            <div class="summary-icon">🏠</div>
            <div class="summary-info">
              <div class="summary-value">{{ totalInstitutions }}</div>
              <div class="summary-label">机构养老</div>
            </div>
          </div>
          <div class="summary-card">
            <div class="summary-icon">🏘️</div>
            <div class="summary-info">
              <div class="summary-value">{{ totalCommunities }}</div>
              <div class="summary-label">社区养老</div>
            </div>
          </div>
          <div class="summary-card">
            <div class="summary-icon">🛏️</div>
            <div class="summary-info">
              <div class="summary-value">{{ totalBeds.toLocaleString() }}</div>
              <div class="summary-label">总床位数</div>
            </div>
          </div>
        </div>

        <div class="province-stats">
          <div class="province-stat-header">
            <span>省份</span>
            <span>机构数</span>
            <span>床位数</span>
          </div>
          <div class="province-stat-list">
            <div
              v-for="stat in provinceStats"
              :key="stat.province"
              class="province-stat-item"
              @click="flyToProvince(stat.province)"
            >
              <span class="province-name">{{ stat.province }}</span>
              <span class="province-count">{{ stat.count }}</span>
              <span class="province-beds">{{ stat.beds.toLocaleString() }}</span>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 加载遮罩 -->
    <transition name="fade">
      <div v-if="loading" class="map-loading">
        <div class="loading-spinner"></div>
        <span>{{ loadingText }}</span>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { loadMeta, loadAllProvinces, type DataMeta } from '@/utils/dataLoader'
import { isInChinaBounds, countOutOfBoundsData } from '@/utils/chinaGeoBounds'
import type { InstitutionRecord, CommunityRecord, AnyRecord } from '@/types/data'

// ── 类型声明 ──────────────────────────────────────────────
declare const L: any

// ── 独立的数据管理（不依赖 dataStore） ────────────────────
const institutionList = ref<InstitutionRecord[]>([])
const communityList = ref<CommunityRecord[]>([])
const meta = ref<DataMeta | null>(null)

// 计算所有数据点（不受顶部筛选器影响，且过滤境外数据）
const allMapPoints = computed<AnyRecord[]>(() => {
  const all = [...institutionList.value, ...communityList.value]
  // 过滤掉无效坐标和境外坐标
  return all.filter((r) => {
    // 排除 (0, 0) 坐标
    if (r.lat === 0 && r.lng === 0) return false
    // 排除境外坐标
    if (!isInChinaBounds(r.lat, r.lng)) return false
    return true
  })
})

// ── 图层配置 ──────────────────────────────────────────────
const layerOptions = [
  { id: 'institution', name: '机构养老', color: '#10b981' },
  { id: 'community', name: '社区养老', color: '#3b82f6' },
]

// ── 聚合图例 ──────────────────────────────────────────────
const clusterLegend = [
  { label: '< 10', color: '#a7f3d0' },
  { label: '10~30', color: '#34d399' },
  { label: '30~50', color: '#10b981' },
  { label: '> 50', color: '#059669' },
]

// ── 状态 ──────────────────────────────────────────────────
const mapRef = ref<HTMLElement | null>(null)
const loading = ref(true)
const loadingText = ref('地图加载中...')
const panelCollapsed = ref(false)
const activeTile = ref('gaode-light')
const activeLayers = ref(['institution', 'community'])
const searchKeyword = ref('')
const searchResults = ref<AnyRecord[]>([])
const showStatistics = ref(false)

// ── 计算属性 ──────────────────────────────────────────────
const layerCounts = computed(() => ({
  institution: institutionList.value.length,
  community: communityList.value.length,
}))

const visibleCount = computed(
  () => allMapPoints.value.filter((r) => activeLayers.value.includes(r.dataSource)).length,
)

const totalCount = computed(() => institutionList.value.length + communityList.value.length)

const totalInstitutions = computed(() => institutionList.value.length)
const totalCommunities = computed(() => communityList.value.length)
const totalBeds = computed(() =>
  institutionList.value.reduce((sum, inst) => sum + (inst.bedsCount || 0), 0),
)

// 省份统计
const provinceStats = computed(() => {
  const stats = new Map<string, { count: number; beds: number }>()

  for (const inst of institutionList.value) {
    const province = inst.province
    if (!stats.has(province)) {
      stats.set(province, { count: 0, beds: 0 })
    }
    const stat = stats.get(province)!
    stat.count++
    stat.beds += inst.bedsCount || 0
  }

  return Array.from(stats.entries())
    .map(([province, data]) => ({
      province,
      count: data.count,
      beds: data.beds,
    }))
    .sort((a, b) => b.count - a.count)
})

// ── 地图实例 ──────────────────────────────────────────────
let map: any = null
let tileLayer: any = null
let clusterGroup: any = null
const markerMap = new Map<string, any>() // 存储标记点引用

// ── 底图配置 ──────────────────────────────────────────────
const tileOptions = [
  {
    id: 'gaode-light',
    name: '高德浅色',
    color: '#e2e8f0',
    url: 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
  },
  {
    id: 'carto-light',
    name: 'Carto浅色',
    color: '#f8f9fa',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
    attribution: '© CARTO',
  },
  {
    id: 'carto-dark',
    name: 'Carto深色',
    color: '#1e293b',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
    attribution: '© CARTO',
  },
  {
    id: 'esri-satellite',
    name: 'ESRI卫星',
    color: '#2c3e50',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '© Esri',
  },
]

// ── 搜索功能 ──────────────────────────────────────────────
function handleSearch() {
  const keyword = searchKeyword.value.trim().toLowerCase()
  if (!keyword) {
    searchResults.value = []
    return
  }

  searchResults.value = allMapPoints.value.filter((item) => {
    const name = item.name.toLowerCase()
    const address = (item.address || item.detailAddress || '').toLowerCase()
    return name.includes(keyword) || address.includes(keyword)
  })
}

function clearSearch() {
  searchKeyword.value = ''
  searchResults.value = []
}

function focusFirstResult() {
  if (searchResults.value.length > 0) {
    flyToMarker(searchResults.value[0]!)
  }
}

function flyToMarker(item: AnyRecord) {
  if (!map) return

  map.flyTo([item.lat, item.lng], 15, {
    animate: true,
    duration: 1.0,
  })

  // 打开对应的弹窗
  setTimeout(() => {
    const marker = markerMap.get(item.id)
    if (marker) {
      marker.openPopup()
    }
  }, 1000)

  clearSearch()
}

// ── 飞到省份 ──────────────────────────────────────────────
function flyToProvince(province: string) {
  const provinceInsts = institutionList.value.filter((inst) => inst.province === province)
  if (provinceInsts.length === 0) return

  const bounds = L.latLngBounds(provinceInsts.map((inst) => [inst.lat, inst.lng]))
  map.fitBounds(bounds, {
    padding: [50, 50],
    maxZoom: 10,
    animate: true,
  })

  showStatistics.value = false
  ElMessage.success(`已定位到 ${province}`)
}

// ── 加载全国数据 ──────────────────────────────────────────
async function loadAllData() {
  // 如果已经加载完成，直接渲染
  if (institutionList.value.length > 0 || communityList.value.length > 0) {
    ElMessage.info('全国数据已加载')
    renderMarkers()
    return
  }

  loading.value = true
  loadingText.value = '正在加载全国数据...'

  try {
    // 先加载元数据
    if (!meta.value) {
      meta.value = await loadMeta()
    }

    // 加载全国数据
    const result = await loadAllProvinces((loaded, total, province) => {
      const progress = Math.round((loaded / total) * 100)
      loadingText.value = `正在加载 ${province}... (${progress}%)`
    })

    institutionList.value = result.institutions
    communityList.value = result.communities

    const totalLoaded = result.institutions.length + result.communities.length

    // 统计境外数据
    const instStats = countOutOfBoundsData(result.institutions)
    const commStats = countOutOfBoundsData(result.communities)
    const totalOutOfBounds = instStats.outOfBounds + commStats.outOfBounds
    const totalInvalid = instStats.invalid + commStats.invalid

    console.log('[MapViewer] 数据加载完成:', {
      institutions: result.institutions.length,
      communities: result.communities.length,
      total: totalLoaded,
      outOfBounds: totalOutOfBounds,
      invalid: totalInvalid,
      valid: instStats.valid + commStats.valid,
    })

    // 显示加载结果
    let message = `已加载全国数据：共 ${totalLoaded.toLocaleString()} 条记录`
    if (totalOutOfBounds > 0 || totalInvalid > 0) {
      message += `\n已过滤：境外数据 ${totalOutOfBounds} 条，无效坐标 ${totalInvalid} 条`
    }
    ElMessage.success(message)

    // 加载完成后渲染标记点
    renderMarkers()
  } catch (error) {
    console.error('[MapViewer] 加载全国数据失败:', error)
    ElMessage.error('加载全国数据失败，请检查网络连接')
  } finally {
    loading.value = false
    loadingText.value = '地图加载中...'
  }
}

// ── 弹窗 HTML ─────────────────────────────────────────────
function buildPopup(item: AnyRecord): string {
  const isInst = item.dataSource === 'institution'
  const color = isInst ? '#10b981' : '#3b82f6'
  const bedsText = isInst
    ? `<div class="popup-row"><span class="popup-icon">🛏️</span><span>床位 <b>${(item as InstitutionRecord).bedsCount || '—'}</b> 张</span></div>`
    : ''
  const tags = item.tagList.slice(0, 3).join('、') || (isInst ? '机构养老' : '社区养老')
  return `
    <div class="custom-popup">
      <div class="popup-header">
        <span class="popup-type-dot" style="background:${color}"></span>
        <span class="popup-name">${item.name}</span>
      </div>
      <div class="popup-rows">
        <div class="popup-row"><span class="popup-icon">📍</span><span>${item.address || item.detailAddress || ''}</span></div>
        ${bedsText}
        <div class="popup-row"><span class="popup-icon">🏷️</span><span>${tags}</span></div>
      </div>
      <div class="popup-tag" style="background:${color}20;color:${color}">${isInst ? '机构养老' : '社区养老'}</div>
    </div>`
}

// ── 渲染标记点（聚合） ────────────────────────────────────
function renderMarkers() {
  if (!map || !L) return

  if (clusterGroup) map.removeLayer(clusterGroup)
  markerMap.clear()

  // 检查 MarkerCluster 是否可用
  if (!(L as any).markerClusterGroup) {
    console.warn('MarkerCluster 未加载，使用普通图层')
    renderMarkersSimple()
    return
  }

  clusterGroup = (L as any).markerClusterGroup({
    maxClusterRadius: 60,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
    iconCreateFunction: (cluster: any) => {
      const count = cluster.getChildCount()
      let color: string
      let size: number
      if (count < 10) {
        color = '#a7f3d0'
        size = 36
      } else if (count < 30) {
        color = '#34d399'
        size = 42
      } else if (count < 50) {
        color = '#10b981'
        size = 48
      } else {
        color = '#059669'
        size = 54
      }
      return L.divIcon({
        html: `<div style="width:${size}px;height:${size}px;background:${color};border:3px solid white;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:${size < 42 ? 12 : 14}px;font-weight:700;color:white;box-shadow:0 2px 8px rgba(0,0,0,0.2)">${count}</div>`,
        className: '',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      })
    },
  })

  const filtered = allMapPoints.value.filter((r) => activeLayers.value.includes(r.dataSource))

  for (const item of filtered) {
    const color = item.dataSource === 'institution' ? '#10b981' : '#3b82f6'
    const marker = L.circleMarker([item.lat, item.lng], {
      radius: 6,
      fillColor: color,
      color: '#ffffff',
      weight: 1.5,
      opacity: 1,
      fillOpacity: 0.85,
    })
    marker.bindPopup(buildPopup(item), { maxWidth: 260, className: 'clean-popup' })
    clusterGroup.addLayer(marker)
    markerMap.set(item.id, marker)
  }

  map.addLayer(clusterGroup)

  // 自动调整视野
  if (filtered.length > 0) {
    try {
      map.fitBounds(L.latLngBounds(filtered.map((r) => [r.lat, r.lng])), {
        padding: [20, 20],
        maxZoom: 13,
        animate: true,
      })
    } catch {}
  }
}

// ── 降级：不使用聚合的简单渲染 ───────────────────────────
let simpleLayer: any = null
function renderMarkersSimple() {
  if (simpleLayer) map.removeLayer(simpleLayer)
  simpleLayer = L.layerGroup()
  const filtered = allMapPoints.value
    .filter((r) => activeLayers.value.includes(r.dataSource))
    .slice(0, 3000)
  for (const item of filtered) {
    const color = item.dataSource === 'institution' ? '#10b981' : '#3b82f6'
    const marker = L.circleMarker([item.lat, item.lng], {
      radius: 5,
      fillColor: color,
      color: '#fff',
      weight: 1,
      fillOpacity: 0.8,
    })
      .bindPopup(buildPopup(item), { maxWidth: 260, className: 'clean-popup' })
      .addTo(simpleLayer)
    markerMap.set(item.id, marker)
  }
  simpleLayer.addTo(map)
}

// ── 底图切换 ──────────────────────────────────────────────
function switchTile(id: string) {
  if (!map || activeTile.value === id) return
  activeTile.value = id
  if (tileLayer) map.removeLayer(tileLayer)
  const opt = tileOptions.find((t) => t.id === id)!

  const layerOptions: any = {
    maxZoom: 18,
    minZoom: 3,
  }

  // 根据不同底图设置不同的子域名
  if (id === 'gaode-light') {
    layerOptions.subdomains = ['1', '2', '3', '4']
  } else if (id === 'carto-light' || id === 'carto-dark') {
    layerOptions.subdomains = ['a', 'b', 'c', 'd']
    layerOptions.attribution = opt.attribution
  } else if (id === 'esri-satellite') {
    // ESRI 不需要子域名
    layerOptions.attribution = opt.attribution
  }

  tileLayer = L.tileLayer(opt.url, layerOptions)
  tileLayer.addTo(map)
}

// ── 图层切换 ──────────────────────────────────────────────
function toggleLayer(id: string) {
  const idx = activeLayers.value.indexOf(id)
  if (idx === -1) activeLayers.value.push(id)
  else activeLayers.value.splice(idx, 1)
  renderMarkers()
}

// ── 初始化地图 ────────────────────────────────────────────
function initMap() {
  if (!mapRef.value || !L) return

  map = L.map(mapRef.value, {
    center: [35.0, 105.0],
    zoom: 5,
    zoomControl: false,
    attributionControl: false,
  })

  L.control.zoom({ position: 'bottomright' }).addTo(map)

  const defaultTile = tileOptions[0]
  tileLayer = L.tileLayer(defaultTile.url, {
    maxZoom: 18,
    minZoom: 3,
    subdomains: ['1', '2', '3', '4'],
  })
  tileLayer.addTo(map)

  loading.value = false

  // 自动加载全国数据
  loadAllData()
}

// ── 等待 CDN 加载 ─────────────────────────────────────────
function waitFor(key: string, timeout = 6000): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now()
    const check = () => {
      if ((window as any)[key]) return resolve()
      if (Date.now() - start > timeout) return reject(new Error(`${key} 加载超时`))
      setTimeout(check, 100)
    }
    check()
  })
}

// ── 生命周期 ──────────────────────────────────────────────
onMounted(async () => {
  try {
    await waitFor('L')
    initMap()
  } catch (e) {
    console.warn('Leaflet 加载失败', e)
    loading.value = false
  }
  window.addEventListener('resize', () => {
    map?.invalidateSize({ animate: false })
  })
})

onUnmounted(() => {
  if (map) {
    map.remove()
    map = null
  }
})

// ── 监听数据变化 ──────────────────────────────────────────
// 当数据加载完成后自动渲染
watch([totalCount], () => {
  if (totalCount.value > 0 && map) {
    renderMarkers()
  }
})
</script>

<style>
/* ── 全局：自定义弹窗样式（不能 scoped） ─────────────────── */
.clean-popup .leaflet-popup-content-wrapper {
  border-radius: 14px !important;
  box-shadow:
    0 8px 32px rgba(0, 0, 0, 0.12),
    0 2px 8px rgba(0, 0, 0, 0.06) !important;
  border: 1px solid #f1f5f9 !important;
  padding: 0 !important;
  overflow: hidden;
}

.clean-popup .leaflet-popup-content {
  margin: 0 !important;
  width: auto !important;
}

.clean-popup .leaflet-popup-tip-container {
  margin-top: -1px;
}

.clean-popup .leaflet-popup-tip {
  box-shadow: none !important;
}

.custom-popup {
  padding: 16px;
  min-width: 220px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.popup-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.popup-type-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.popup-name {
  font-size: 15px;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.3;
}

.popup-rows {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-bottom: 12px;
}

.popup-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #475569;
}

.popup-icon {
  font-size: 13px;
  flex-shrink: 0;
}

.popup-stars {
  color: #f59e0b;
  font-size: 13px;
  letter-spacing: 1px;
}

.popup-tag {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

/* ── Leaflet 缩放控件 ─────────────────────────────────────── */
.leaflet-control-zoom {
  border: none !important;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1) !important;
  border-radius: 10px !important;
  overflow: hidden;
}

.leaflet-control-zoom a {
  color: #334155 !important;
  font-weight: 700 !important;
  border: none !important;
  border-bottom: 1px solid #f1f5f9 !important;
}

.leaflet-control-zoom a:last-child {
  border-bottom: none !important;
}

.leaflet-control-zoom a:hover {
  background: #f0fdf4 !important;
  color: #10b981 !important;
}
</style>

<style scoped>
/* ── 页面容器 ─────────────────────────────────────────────── */
.map-page {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.map-container {
  width: 100%;
  height: 100%;
}

/* ── 搜索栏 ───────────────────────────────────────────────── */
.search-bar {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  width: 90%;
  max-width: 500px;
}

.search-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.98);
  border: 2px solid #10b981;
  border-radius: 12px;
  box-shadow:
    0 4px 24px rgba(0, 0, 0, 0.1),
    0 1px 4px rgba(0, 0, 0, 0.06);
  backdrop-filter: blur(8px);
}

.search-icon {
  width: 20px;
  height: 20px;
  color: #10b981;
  margin-left: 14px;
  flex-shrink: 0;
}

.search-input {
  flex: 1;
  padding: 12px 14px;
  border: none;
  outline: none;
  font-size: 14px;
  color: #1e293b;
  background: transparent;
}

.search-input::placeholder {
  color: #94a3b8;
}

.clear-btn {
  width: 32px;
  height: 32px;
  margin-right: 6px;
  border: none;
  background: #f1f5f9;
  color: #64748b;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  flex-shrink: 0;
}

.clear-btn:hover {
  background: #e2e8f0;
  color: #475569;
}

.search-results {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
  max-height: 400px;
  overflow-y: auto;
  backdrop-filter: blur(8px);
}

.search-result-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  transition: background 0.15s;
  border-bottom: 1px solid #f1f5f9;
}

.search-result-item:last-child {
  border-bottom: none;
}

.search-result-item:hover {
  background: #f0fdf4;
}

.result-icon {
  font-size: 16px;
  flex-shrink: 0;
}

.result-info {
  flex: 1;
  min-width: 0;
}

.result-name {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.result-address {
  font-size: 12px;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.result-type {
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
}

.search-more {
  padding: 8px 16px;
  text-align: center;
  font-size: 12px;
  color: #94a3b8;
  background: #f8fafc;
  border-top: 1px solid #f1f5f9;
}

/* ── 控制面板 ─────────────────────────────────────────────── */
.control-panel {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 1000;
  background: rgba(255, 255, 255, 0.96);
  border: 1.5px solid #10b981;
  border-radius: 14px;
  box-shadow:
    0 4px 24px rgba(0, 0, 0, 0.1),
    0 1px 4px rgba(0, 0, 0, 0.06);
  min-width: 200px;
  overflow: hidden;
  backdrop-filter: blur(8px);
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  background: linear-gradient(135deg, #f0fdf4, #ecfdf5);
  border-bottom: 1px solid #d1fae5;
  cursor: pointer;
  user-select: none;
}

.panel-icon {
  font-size: 15px;
}

.panel-title {
  flex: 1;
  font-size: 14px;
  font-weight: 700;
  color: #065f46;
}

.panel-toggle {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 11px;
  color: #10b981;
  padding: 0;
  line-height: 1;
}

.panel-body {
  padding: 12px 14px;
}

/* ── 底图选项 ─────────────────────────────────────────────── */
.section {
  margin-bottom: 4px;
}

.section-label {
  font-size: 11px;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 8px 0;
}

.tile-options {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.tile-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  color: #475569;
  transition: background 0.15s;
  border: 1.5px solid transparent;
}

.tile-option:hover {
  background: #f8fafc;
}

.tile-option.active {
  background: #f0fdf4;
  border-color: #10b981;
  color: #065f46;
  font-weight: 600;
}

.tile-dot {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  flex-shrink: 0;
}

/* ── 图层行 ───────────────────────────────────────────────── */
.layer-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 0;
  cursor: pointer;
  font-size: 13px;
  color: #475569;
}

.layer-checkbox {
  width: 15px;
  height: 15px;
  accent-color: #10b981;
  cursor: pointer;
  flex-shrink: 0;
}

.layer-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.layer-name {
  flex: 1;
}

.layer-count {
  font-size: 12px;
  font-weight: 600;
  color: #10b981;
  background: #f0fdf4;
  padding: 1px 6px;
  border-radius: 10px;
}

/* ── 统计行 ───────────────────────────────────────────────── */
.stats-row {
  display: flex;
  gap: 12px;
  margin-bottom: 0;
}

.stat-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: #f8fafc;
  border-radius: 8px;
  padding: 8px 4px;
}

.stat-val {
  font-size: 15px;
  font-weight: 700;
  color: #10b981;
  line-height: 1.2;
}

.stat-key {
  font-size: 10px;
  color: #94a3b8;
  margin-top: 2px;
}

/* ── 快捷操作按钮 ─────────────────────────────────────────── */
.action-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 12px;
  margin-bottom: 6px;
  background: #f0fdf4;
  border: 1px solid #d1fae5;
  border-radius: 8px;
  font-size: 13px;
  color: #065f46;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn:hover {
  background: #dcfce7;
  border-color: #10b981;
}

.action-btn:last-child {
  margin-bottom: 0;
}

/* ── 数据统计对话框 ───────────────────────────────────────── */
.statistics-content {
  padding: 8px 0;
}

.stat-summary {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: #f8fafc;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}

.summary-icon {
  font-size: 32px;
}

.summary-info {
  flex: 1;
}

.summary-value {
  font-size: 24px;
  font-weight: 700;
  color: #10b981;
  line-height: 1.2;
}

.summary-label {
  font-size: 12px;
  color: #64748b;
  margin-top: 4px;
}

.province-stats {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: hidden;
}

.province-stat-header {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: 12px;
  padding: 12px 16px;
  background: #f8fafc;
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
  border-bottom: 1px solid #e2e8f0;
}

.province-stat-list {
  max-height: 300px;
  overflow-y: auto;
}

.province-stat-item {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: 12px;
  padding: 12px 16px;
  font-size: 13px;
  color: #475569;
  cursor: pointer;
  transition: background 0.15s;
  border-bottom: 1px solid #f1f5f9;
}

.province-stat-item:last-child {
  border-bottom: none;
}

.province-stat-item:hover {
  background: #f0fdf4;
}

.province-name {
  font-weight: 600;
  color: #1e293b;
}

.province-count {
  color: #10b981;
  font-weight: 600;
}

.province-beds {
  color: #64748b;
}

/* ── 分割线 ───────────────────────────────────────────────── */
.divider {
  height: 1px;
  background: #f1f5f9;
  margin: 10px 0;
}

/* ── 图例 ─────────────────────────────────────────────────── */
.legend {
  position: absolute;
  bottom: 40px;
  left: 16px;
  z-index: 1000;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px 14px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  backdrop-filter: blur(6px);
}

.legend-title {
  font-size: 11px;
  font-weight: 600;
  color: #94a3b8;
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.legend-items {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #475569;
}

.legend-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid white;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
  flex-shrink: 0;
}

/* ── 加载遮罩 ─────────────────────────────────────────────── */
.map-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(248, 250, 252, 0.9);
  gap: 14px;
  font-size: 14px;
  color: #64748b;
  z-index: 2000;
}

.loading-spinner {
  width: 36px;
  height: 36px;
  border: 3px solid #d1fae5;
  border-top-color: #10b981;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* ── 面板折叠动画 ─────────────────────────────────────────── */
.panel-slide-enter-active,
.panel-slide-leave-active {
  transition: all 0.25s ease;
  overflow: hidden;
}

.panel-slide-enter-from,
.panel-slide-leave-to {
  max-height: 0;
  opacity: 0;
  padding-top: 0;
  padding-bottom: 0;
}

.panel-slide-enter-to,
.panel-slide-leave-from {
  max-height: 500px;
  opacity: 1;
}

/* ── 加载遮罩淡出 ─────────────────────────────────────────── */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

<style>
/* MapViewer 响应式 */
@media (max-width: 900px) {
  .control-panel {
    width: 180px !important;
    min-width: 180px !important;
  }
  .panel-title {
    font-size: 12px !important;
  }
  .tile-option {
    font-size: 11px !important;
    padding: 4px 6px !important;
  }
  .layer-name {
    font-size: 11px !important;
  }
  .stat-val {
    font-size: 14px !important;
  }
}

@media (max-width: 600px) {
  /* 控制面板改为底部浮层 */
  .control-panel {
    position: fixed !important;
    bottom: 0 !important;
    left: 0 !important;
    right: 0 !important;
    top: auto !important;
    width: 100% !important;
    max-height: 50vh;
    border-radius: 16px 16px 0 0 !important;
    overflow-y: auto;
    z-index: 1001;
  }
  .panel-body {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0;
  }
  .divider {
    display: none;
  }
  .legend {
    bottom: auto !important;
    top: 16px !important;
    left: 16px !important;
  }
}
</style>
