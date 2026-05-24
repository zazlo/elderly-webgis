<template>
  <div class="query-page">
    <!-- ── 左侧：筛选 + 表格 ── -->
    <div class="left-panel">
      <!-- 筛选表单 -->
      <div class="filter-card">
        <div class="filter-header">
          <span class="filter-icon">🔎</span>
          <span class="filter-title">多源台账检索</span>
          <el-tag size="small" type="success" effect="light">
            {{ cityStore.selectedCity || cityStore.selectedProvince || '全部' }}
          </el-tag>
        </div>

        <el-form :model="form" label-position="top" size="small" class="filter-form">
          <el-row :gutter="12">
            <!-- 区属 -->
            <el-col :span="12">
              <el-form-item label="区属">
                <el-select
                  v-model="form.district"
                  placeholder="全部区属"
                  clearable
                  style="width: 100%"
                  @change="applyFilter"
                >
                  <el-option label="全部" value="" />
                  <el-option v-for="d in districtOptions" :key="d" :label="d" :value="d" />
                </el-select>
              </el-form-item>
            </el-col>

            <!-- 机构类型 -->
            <el-col :span="12">
              <el-form-item label="机构类型">
                <el-select
                  v-model="form.type"
                  placeholder="全部类型"
                  clearable
                  style="width: 100%"
                  @change="applyFilter"
                >
                  <el-option label="全部" value="" />
                  <el-option v-for="t in typeOptions" :key="t" :label="t" :value="t" />
                </el-select>
              </el-form-item>
            </el-col>

            <!-- 月费范围 -->
            <el-col :span="24">
              <el-form-item label="月费范围（元）">
                <div class="price-range">
                  <el-input-number
                    v-model="form.priceMin"
                    :min="0"
                    :max="form.priceMax"
                    :step="500"
                    controls-position="right"
                    placeholder="最低"
                    style="width: 100%"
                    @change="applyFilter"
                  />
                  <span class="price-sep">—</span>
                  <el-input-number
                    v-model="form.priceMax"
                    :min="form.priceMin"
                    :max="20000"
                    :step="500"
                    controls-position="right"
                    placeholder="最高"
                    style="width: 100%"
                    @change="applyFilter"
                  />
                </div>
              </el-form-item>
            </el-col>

            <!-- 床位范围 -->
            <el-col :span="24">
              <el-form-item label="床位数量">
                <el-slider
                  v-model="form.bedsRange"
                  range
                  :min="0"
                  :max="400"
                  :step="10"
                  :marks="{ 0: '0', 100: '100', 200: '200', 300: '300', 400: '400' }"
                  @change="applyFilter"
                />
              </el-form-item>
            </el-col>

            <!-- 关键词 -->
            <el-col :span="24">
              <el-form-item label="关键词搜索">
                <el-input
                  v-model="form.keyword"
                  placeholder="机构名称 / 地址"
                  clearable
                  :prefix-icon="SearchIcon"
                  @input="applyFilter"
                />
              </el-form-item>
            </el-col>
          </el-row>

          <!-- 操作按钮 -->
          <div class="filter-actions">
            <el-button type="success" size="small" @click="applyFilter">
              <span>🔍 筛选</span>
            </el-button>
            <el-button size="small" @click="resetFilter">
              <span>↺ 重置</span>
            </el-button>
            <el-button size="small" type="primary" plain @click="exportData">
              <span>⬇ 导出</span>
            </el-button>
          </div>
        </el-form>
      </div>

      <!-- 结果统计条 -->
      <div class="result-bar">
        <span class="result-count">
          共 <b>{{ filteredData.length }}</b> 条记录
          <span v-if="filteredData.length !== allCityData.length" class="filter-badge">
            已筛选
          </span>
        </span>
        <span class="result-meta">
          床位合计：<b>{{ totalBeds }}</b> 张
        </span>
      </div>

      <!-- 无边框表格 -->
      <div class="table-wrap">
        <el-table
          ref="tableRef"
          :data="pagedData"
          class="clean-table"
          highlight-current-row
          row-key="id"
          @row-click="onRowClick"
        >
          <el-table-column type="index" width="44" :index="rowIndex" />

          <el-table-column prop="name" label="机构名称" min-width="160">
            <template #default="{ row }">
              <div class="name-cell">
                <span class="type-dot" :style="{ background: typeColor(row.type) }"></span>
                <span class="name-text">{{ row.name }}</span>
              </div>
            </template>
          </el-table-column>

          <el-table-column prop="type" label="类型" width="90">
            <template #default="{ row }">
              <el-tag
                size="small"
                :style="{
                  background: typeColor(row.type) + '18',
                  color: typeColor(row.type),
                  border: 'none',
                  fontWeight: 600,
                }"
                >{{ row.type }}</el-tag
              >
            </template>
          </el-table-column>

          <el-table-column prop="district" label="区属" width="80">
            <template #default="{ row }">
              {{ getRowDistrict(row) }}
            </template>
          </el-table-column>

          <el-table-column label="床位" width="60" align="center">
            <template #default="{ row }">
              <span class="beds-val">{{ getRowBeds(row) || '—' }}</span>
            </template>
          </el-table-column>

          <el-table-column prop="monthlyFee" label="月费(元)" width="90" align="right">
            <template #default="{ row }">
              <span class="fee-val">{{ row.monthlyFee.toLocaleString() }}</span>
            </template>
          </el-table-column>

          <el-table-column prop="rating" label="评分" width="70" align="center">
            <template #default="{ row }">
              <span class="rating-val">⭐ {{ row.rating }}</span>
            </template>
          </el-table-column>

          <el-table-column label="" width="52" align="center">
            <template #default="{ row }">
              <button class="locate-btn" title="地图定位" @click.stop="locateRow(row)">📍</button>
            </template>
          </el-table-column>
        </el-table>

        <!-- 分页 -->
        <div class="pagination-wrap">
          <el-pagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :total="filteredData.length"
            :page-sizes="[8, 15, 30]"
            layout="total, sizes, prev, pager, next"
            small
            background
            @change="onPageChange"
          />
        </div>
      </div>
    </div>

    <!-- ── 右侧：地图 ── -->
    <div class="map-panel">
      <div ref="mapRef" class="map-container"></div>

      <!-- 地图右上角统计浮层 -->
      <div class="map-stats">
        <div class="map-stat-item">
          <span class="map-stat-num">{{ filteredData.length }}</span>
          <span class="map-stat-label">显示点位</span>
        </div>
        <div class="map-stat-divider"></div>
        <div class="map-stat-item">
          <span class="map-stat-num">{{ selectedRow ? getRowDistrict(selectedRow) : '—' }}</span>
          <span class="map-stat-label">选中区属</span>
        </div>
      </div>

      <!-- 加载遮罩 -->
      <transition name="fade">
        <div v-if="mapLoading" class="map-loading">
          <div class="loading-ring"></div>
          <span>地图初始化...</span>
        </div>
      </transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useCityStore } from '@/stores/city'
import { useDataStore } from '@/stores/data'
import { Search as SearchIcon } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { AnyRecord, InstitutionRecord } from '@/types/data'

// ── 类型声明 ──────────────────────────────────────────────
declare const L: any

// ── Store ─────────────────────────────────────────────────
const cityStore = useCityStore()
const dataStore = useDataStore()

// ── 数据类型（兼容旧接口） ────────────────────────────────
type EnrichedInst = AnyRecord & { monthlyFee: number }

// ── 确定性月费生成 ────────────────────────────────────────
function genMonthlyFee(id: string): number {
  const seed = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  const r = x - Math.floor(x)
  return Math.round(1500 + r * 6500)
}

// ── 当前筛选范围内的全部数据（机构 + 社区） ──────────────
const allCityData = computed<EnrichedInst[]>(() =>
  dataStore.filteredAll.map((r) => ({
    ...r,
    monthlyFee: genMonthlyFee(r.id),
  })),
)

// ── 下拉选项（从真实数据派生） ───────────────────────────
const districtOptions = computed(() =>
  [
    ...new Set(
      allCityData.value
        .map((i) => (i as InstitutionRecord).adminDistrict || i.city || '')
        .filter(Boolean),
    ),
  ].sort(),
)

const typeOptions = computed(() => [
  ...new Set(allCityData.value.flatMap((i) => i.tagList).filter(Boolean)),
])

// ── 筛选表单 ──────────────────────────────────────────────
const form = ref({
  district: '',
  type: '',
  keyword: '',
  priceMin: 0,
  priceMax: 20000,
  bedsRange: [0, 500] as [number, number],
})

// ── 筛选后数据 ────────────────────────────────────────────
const filteredData = computed<EnrichedInst[]>(() => {
  const { district, type, keyword, priceMin, priceMax, bedsRange } = form.value
  return allCityData.value.filter((i) => {
    const instDistrict = (i as InstitutionRecord).adminDistrict || i.city || ''
    if (district && instDistrict !== district) return false
    if (type && !i.tagList.includes(type)) return false
    if (i.monthlyFee < priceMin || i.monthlyFee > priceMax) return false
    const beds = (i as InstitutionRecord).bedsCount ?? 0
    if (beds < bedsRange[0] || beds > bedsRange[1]) return false
    if (keyword) {
      const kw = keyword.toLowerCase()
      const searchable = [i.name, i.address, (i as InstitutionRecord).description || '']
        .join(' ')
        .toLowerCase()
      if (!searchable.includes(kw)) return false
    }
    return true
  })
})

const totalBeds = computed(() =>
  filteredData.value.reduce((s, i) => s + ((i as InstitutionRecord).bedsCount ?? 0), 0),
)

// ── 分页 ──────────────────────────────────────────────────
const currentPage = ref(1)
const pageSize = ref(8)

const pagedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredData.value.slice(start, start + pageSize.value)
})

const rowIndex = (idx: number) => (currentPage.value - 1) * pageSize.value + idx + 1

function onPageChange() {
  renderMarkers(filteredData.value)
}

// ── 类型颜色 ──────────────────────────────────────────────
const TYPE_COLORS: Record<string, string> = {
  养老院: '#10b981',
  日间照料: '#3b82f6',
  社区服务站: '#f59e0b',
  居家护理: '#8b5cf6',
  institution: '#10b981',
  community: '#3b82f6',
}

function typeColor(type: string): string {
  return TYPE_COLORS[type] ?? '#64748b'
}

function getRowDistrict(row: EnrichedInst): string {
  return (row as InstitutionRecord).adminDistrict || row.city || '—'
}

function getRowBeds(row: EnrichedInst): number {
  return (row as InstitutionRecord).bedsCount ?? 0
}

// ── 地图 ──────────────────────────────────────────────────
const mapRef = ref<HTMLElement | null>(null)
const tableRef = ref<any>(null)
const mapLoading = ref(true)
const selectedRow = ref<EnrichedInst | null>(null)

let map: any = null
let markerLayer: any = null
const markerMap = new Map<string, any>()

// ── 普通图标 ──────────────────────────────────────────────
function normalIcon(color: string) {
  return L.divIcon({
    html: `<div class="map-dot" style="background:${color};border-color:white"></div>`,
    className: '',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
    popupAnchor: [0, -10],
  })
}

// ── 跳动图标（bounce 动画） ───────────────────────────────
function bounceIcon(color: string) {
  return L.divIcon({
    html: `<div class="map-dot bounce-dot" style="background:${color};border-color:white"></div>`,
    className: '',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -12],
  })
}

// ── 渲染地图点位 ──────────────────────────────────────────
function renderMarkers(data: EnrichedInst[]) {
  if (!map) return
  if (markerLayer) {
    map.removeLayer(markerLayer)
    markerLayer = null
  }
  markerMap.clear()

  markerLayer = L.layerGroup()

  for (const inst of data) {
    if (!inst.lat || !inst.lng) continue
    const color = inst.dataSource === 'institution' ? '#10b981' : '#3b82f6'
    const marker = L.marker([inst.lat, inst.lng], { icon: normalIcon(color) })

    const bedsText =
      (inst as any).bedsCount > 0
        ? `<div class="dq-popup-row">🛏️ 床位 ${(inst as any).bedsCount} 张 &nbsp;|&nbsp; 月费 ¥${inst.monthlyFee.toLocaleString()}</div>`
        : `<div class="dq-popup-row">月费 ¥${inst.monthlyFee.toLocaleString()}</div>`

    marker.bindPopup(
      `<div class="dq-popup">
        <b>${inst.name}</b>
        <div class="dq-popup-row">📍 ${inst.address || inst.detailAddress || ''}</div>
        ${bedsText}
        <div class="dq-popup-row">🏷️ ${inst.tagList.join('、') || inst.dataSource}</div>
      </div>`,
      { maxWidth: 260, className: 'dq-popup-wrap' },
    )

    markerLayer.addLayer(marker)
    markerMap.set(inst.id, marker)
  }

  markerLayer.addTo(map)

  // 自动调整视野
  if (data.length > 0 && data.some((d) => d.lat && d.lng)) {
    try {
      const pts = data.filter((d) => d.lat && d.lng).map((d) => [d.lat, d.lng])
      map.fitBounds(L.latLngBounds(pts), { padding: [20, 20], maxZoom: 13 })
    } catch {}
  }
}

// ── 点击表格行 ────────────────────────────────────────────
function onRowClick(row: EnrichedInst) {
  locateRow(row)
}

function locateRow(row: EnrichedInst) {
  if (!map || !row.lat || !row.lng) return
  selectedRow.value = row

  markerMap.forEach((marker, id) => {
    const inst = filteredData.value.find((i) => i.id === id)
    if (inst) {
      const c = inst.dataSource === 'institution' ? '#10b981' : '#3b82f6'
      marker.setIcon(normalIcon(c))
    }
  })

  const marker = markerMap.get(row.id)
  if (!marker) return

  map.flyTo([row.lat, row.lng], 15, { animate: true, duration: 0.9 })
  marker.setIcon(bounceIcon(row.dataSource === 'institution' ? '#10b981' : '#3b82f6'))
  setTimeout(() => marker.openPopup(), 950)
  setTimeout(() => {
    const c = row.dataSource === 'institution' ? '#10b981' : '#3b82f6'
    marker.setIcon(normalIcon(c))
  }, 3500)
}

// ── 筛选触发 ──────────────────────────────────────────────
function applyFilter() {
  currentPage.value = 1
  renderMarkers(filteredData.value)
}

function resetFilter() {
  form.value = {
    district: '',
    type: '',
    keyword: '',
    priceMin: 0,
    priceMax: 20000,
    bedsRange: [0, 500],
  }
  currentPage.value = 1
  renderMarkers(filteredData.value)
}

function exportData() {
  ElMessageBox.confirm(
    `即将导出 ${filteredData.value.length} 条数据记录，文件格式为 CSV`,
    '确认导出数据',
    {
      confirmButtonText: '开始下载',
      cancelButtonText: '取消',
      type: 'info',
      center: true,
    },
  )
    .then(() => {
      // 显示生成中提示
      ElMessage({
        message: '正在生成文件...',
        type: 'info',
        duration: 1500,
      })

      setTimeout(() => {
        // 生成 CSV 内容
        const headers = ['机构名称', '类型', '区属', '床位', '月费(元)', '评分', '地址']
        const csvContent = [
          headers.join(','),
          ...filteredData.value.map((row) => {
            const district = getRowDistrict(row)
            const beds = getRowBeds(row)
            return [
              `"${row.name}"`,
              `"${row.tagList[0] || row.dataSource}"`,
              `"${district}"`,
              beds,
              row.monthlyFee,
              (row as { rating?: string | number }).rating || '-',
              `"${row.address || row.detailAddress || ''}"`,
            ].join(',')
          }),
        ].join('\n')

        // 添加 BOM 以支持中文
        const BOM = '\uFEFF'
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })

        // 创建下载链接
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        const fileName = `养老机构数据_${new Date().toLocaleDateString().replace(/\//g, '')}.csv`
        link.href = url
        link.download = fileName
        link.style.display = 'none'

        // 触发下载
        document.body.appendChild(link)
        link.click()

        // 清理
        setTimeout(() => {
          document.body.removeChild(link)
          URL.revokeObjectURL(url)
        }, 100)

        ElMessage.success({
          message: `文件已生成，共 ${filteredData.value.length} 条记录`,
          duration: 3000,
        })
      }, 1600)
    })
    .catch(() => {
      ElMessage.info('已取消导出')
    })
}

// ── 初始化地图 ────────────────────────────────────────────
function initMap() {
  if (!mapRef.value || !L) return

  map = L.map(mapRef.value, {
    center: [35.0, 105.0], // 中国中心
    zoom: 5,
    zoomControl: false,
    attributionControl: false,
  })

  L.control.zoom({ position: 'bottomright' }).addTo(map)

  L.tileLayer(
    'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    {
      maxZoom: 18,
      minZoom: 3,
      subdomains: ['1', '2', '3', '4'],
    },
  ).addTo(map)

  mapLoading.value = false
  renderMarkers(filteredData.value)
}

// ── 等待 CDN ──────────────────────────────────────────────
function waitFor(key: string, timeout = 6000): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now()
    const tick = () => {
      if ((window as any)[key]) return resolve()
      if (Date.now() - start > timeout) return reject(new Error(`${key} 超时`))
      setTimeout(tick, 80)
    }
    tick()
  })
}

// ── 生命周期 ──────────────────────────────────────────────
onMounted(async () => {
  try {
    await waitFor('L')
    initMap()
  } catch (e) {
    console.warn('Leaflet 加载失败', e)
    mapLoading.value = false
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

// ── 监听地区筛选变化 ──────────────────────────────────────
watch(
  () => `${dataStore.filterProvince}__${dataStore.filterCity}__${dataStore.filterDistrict}`,
  () => {
    selectedRow.value = null
    currentPage.value = 1
    renderMarkers(filteredData.value)
  },
)

// ── 监听本地筛选变化 ──────────────────────────────────────
watch(
  filteredData,
  () => {
    renderMarkers(filteredData.value)
  },
  { deep: false },
)
</script>

<style scoped>
/* ── 整体布局 ─────────────────────────────────────────────── */
.query-page {
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #1a1f2e;
}

/* ── 左侧面板 ─────────────────────────────────────────────── */
.left-panel {
  width: 520px;
  flex-shrink: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-right: 1px solid rgba(16, 185, 129, 0.2);
  background: #1e2433;
}

/* ── 筛选卡片 ─────────────────────────────────────────────── */
.filter-card {
  flex-shrink: 0;
  padding: 14px 16px 10px;
  border-bottom: 1px solid rgba(16, 185, 129, 0.2);
  background: #1e2433;
}

.filter-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.filter-icon {
  font-size: 16px;
}

.filter-title {
  flex: 1;
  font-size: 14px;
  font-weight: 700;
  color: #e2e8f0;
}

.filter-form {
  /* 压缩 el-form-item 间距 */
}

:deep(.el-form-item) {
  margin-bottom: 10px;
}

:deep(.el-form-item__label) {
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
  padding-bottom: 4px;
  line-height: 1.4;
}

/* ── 价格范围 ─────────────────────────────────────────────── */
.price-range {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.price-sep {
  color: #94a3b8;
  font-size: 14px;
  flex-shrink: 0;
}

/* ── Slider 覆盖 ──────────────────────────────────────────── */
:deep(.el-slider__runway) {
  background: #e2e8f0;
  height: 4px;
}

:deep(.el-slider__bar) {
  background: linear-gradient(90deg, #34d399, #10b981);
  height: 4px;
}

:deep(.el-slider__button) {
  border-color: #10b981;
  width: 13px;
  height: 13px;
}

:deep(.el-slider__marks-text) {
  font-size: 10px;
  color: #94a3b8;
}

/* ── 操作按钮 ─────────────────────────────────────────────── */
.filter-actions {
  display: flex;
  gap: 8px;
  padding-top: 4px;
}

/* ── 结果统计条 ───────────────────────────────────────────── */
.result-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  background: rgba(16, 185, 129, 0.1);
  border-bottom: 1px solid rgba(16, 185, 129, 0.2);
  flex-shrink: 0;
}

.result-count {
  font-size: 13px;
  color: #cbd5e1;
}

.result-count b {
  color: #10b981;
  font-size: 15px;
}

.filter-badge {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 7px;
  background: #10b981;
  color: white;
  font-size: 10px;
  font-weight: 600;
  border-radius: 10px;
}

.result-meta {
  font-size: 12px;
  color: #94a3b8;
}

.result-meta b {
  color: #10b981;
}

/* ── 表格容器 ─────────────────────────────────────────────── */
.table-wrap {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* ── 无边框表格 ───────────────────────────────────────────── */
.clean-table {
  flex: 1;
  overflow-y: auto;
}

/* 表头背景 */
:deep(.clean-table .el-table__header-wrapper th) {
  background: rgba(16, 185, 129, 0.15) !important;
  color: #10b981;
  font-size: 12px;
  font-weight: 700;
  border-bottom: 2px solid rgba(16, 185, 129, 0.3) !important;
  border-right: none !important;
}

/* 去除所有边框 */
:deep(.clean-table .el-table__cell) {
  border-right: none !important;
  border-bottom: 1px solid rgba(16, 185, 129, 0.1) !important;
  padding: 8px 0 !important;
  background: #1e2433 !important;
  color: #cbd5e1 !important;
}

:deep(.clean-table .el-table__body-wrapper) {
  overflow-y: auto;
}

/* 悬浮行变浅绿 */
:deep(.clean-table .el-table__row:hover > td) {
  background: rgba(16, 185, 129, 0.1) !important;
  cursor: pointer;
}

/* 选中行 */
:deep(.clean-table .el-table__row.current-row > td) {
  background: rgba(16, 185, 129, 0.2) !important;
}

/* 去除外边框 */
:deep(.clean-table.el-table) {
  border: none !important;
  background: #1e2433 !important;
}

:deep(.clean-table .el-table__inner-wrapper::before) {
  display: none;
}

/* ── 表格内容样式 ─────────────────────────────────────────── */
.name-cell {
  display: flex;
  align-items: center;
  gap: 7px;
}

.type-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.name-text {
  font-size: 13px;
  font-weight: 500;
  color: #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.beds-val {
  font-size: 13px;
  font-weight: 600;
  color: #cbd5e1;
}

.fee-val {
  font-size: 12px;
  color: #059669;
  font-weight: 600;
}

.rating-val {
  font-size: 11px;
  color: #f59e0b;
}

.locate-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
  padding: 2px;
  border-radius: 4px;
  transition: transform 0.15s;
}

.locate-btn:hover {
  transform: scale(1.3);
}

/* ── 分页 ─────────────────────────────────────────────────── */
.pagination-wrap {
  padding: 10px 16px;
  border-top: 1px solid rgba(16, 185, 129, 0.2);
  background: #1e2433;
  flex-shrink: 0;
}

:deep(.el-pagination.is-background .el-pager li.is-active) {
  background: #10b981 !important;
}

:deep(.el-pagination.is-background .el-pager li:hover) {
  color: #10b981;
}

/* ── 右侧地图 ─────────────────────────────────────────────── */
.map-panel {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.map-container {
  width: 100%;
  height: 100%;
}

/* ── 地图统计浮层 ─────────────────────────────────────────── */
.map-stats {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 1000;
  background: rgba(30, 36, 51, 0.95);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 12px;
  padding: 10px 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  gap: 16px;
}

.map-stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.map-stat-num {
  font-size: 18px;
  font-weight: 700;
  color: #10b981;
  line-height: 1.2;
}

.map-stat-label {
  font-size: 10px;
  color: #94a3b8;
  margin-top: 2px;
}

.map-stat-divider {
  width: 1px;
  height: 28px;
  background: rgba(16, 185, 129, 0.25);
}

/* ── 加载遮罩 ─────────────────────────────────────────────── */
.map-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(26, 31, 46, 0.88);
  gap: 14px;
  font-size: 14px;
  color: #94a3b8;
  z-index: 2000;
}

.loading-ring {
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

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ── Leaflet 缩放控件 ─────────────────────────────────────── */
:deep(.leaflet-control-zoom) {
  border: none !important;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1) !important;
  border-radius: 10px !important;
  overflow: hidden;
}
:deep(.leaflet-control-zoom a) {
  color: #334155 !important;
  font-weight: 700 !important;
  border: none !important;
  border-bottom: 1px solid #f1f5f9 !important;
}
:deep(.leaflet-control-zoom a:last-child) {
  border-bottom: none !important;
}
:deep(.leaflet-control-zoom a:hover) {
  background: #f0fdf4 !important;
  color: #10b981 !important;
}
</style>

<!-- 全局样式：地图点位 + bounce 动画 + popup -->
<style>
/* 普通点位 */
.map-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2.5px solid white;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
  transition: transform 0.15s ease;
}

/* Bounce 跳动动画 */
.bounce-dot {
  width: 18px;
  height: 18px;
  animation: markerBounce 0.6s cubic-bezier(0.36, 0.07, 0.19, 0.97) infinite alternate;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.5);
}

@keyframes markerBounce {
  0% {
    transform: translateY(0) scale(1);
  }
  100% {
    transform: translateY(-8px) scale(1.15);
  }
}

/* Popup 样式 */
.dq-popup-wrap .leaflet-popup-content-wrapper {
  border-radius: 12px !important;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.12) !important;
  border: 1px solid #f1f5f9 !important;
  padding: 0 !important;
  overflow: hidden;
}

.dq-popup-wrap .leaflet-popup-content {
  margin: 0 !important;
}

.dq-popup {
  padding: 12px 14px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  min-width: 220px;
}

.dq-popup b {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 8px;
}

.dq-popup-row {
  font-size: 12px;
  color: #475569;
  margin-bottom: 4px;
  line-height: 1.5;
}
</style>

<style>
/* DataQuery 响应式 */
@media (max-width: 1200px) {
  .left-panel {
    width: 420px !important;
  }
}

@media (max-width: 900px) {
  .left-panel {
    width: 340px !important;
  }
  /* 隐藏部分表格列 */
  .left-panel :deep(.el-table .el-table__cell:nth-child(5)),
  .left-panel :deep(.el-table .el-table__cell:nth-child(6)) {
    display: none;
  }
}

@media (max-width: 768px) {
  .query-page {
    flex-direction: column !important;
  }
  .left-panel {
    width: 100% !important;
    height: 50vh !important;
    border-right: none !important;
    border-bottom: 1px solid #e2e8f0;
    flex-shrink: 0;
  }
  .map-panel {
    flex: 1;
    min-height: 50vh;
  }
  .filter-card {
    padding: 10px 12px 8px !important;
  }
  .map-stats {
    top: 8px !important;
    right: 8px !important;
    padding: 8px 12px !important;
  }
  .map-stat-num {
    font-size: 14px !important;
  }
}

@media (max-width: 480px) {
  .left-panel {
    height: 45vh !important;
  }
  .price-range {
    flex-direction: column !important;
    gap: 6px !important;
  }
  .price-sep {
    display: none;
  }
  .filter-actions {
    flex-wrap: wrap;
    gap: 6px !important;
  }
}
</style>
