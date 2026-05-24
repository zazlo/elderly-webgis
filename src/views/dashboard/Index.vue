<template>
  <div class="dashboard">
    <!-- 全屏地图底层 -->
    <div ref="mapRef" class="map-bg"></div>

    <!-- 地图加载遮罩 -->
    <transition name="fade">
      <div v-if="mapLoading" class="map-loading">
        <div class="loading-ring"></div>
        <span>地图加载中...</span>
      </div>
    </transition>

    <!-- 顶部标题栏（悬浮） -->
    <div class="float-header">
      <div class="header-left">
        <span class="title-dot"></span>
        <h2 class="header-title">多城市养老资源宏观态势</h2>
        <span class="title-dot"></span>
      </div>
      <div class="header-right">
        <span class="city-badge">
          <el-icon><Location /></el-icon>
          {{ currentLocationName }}
        </span>
        <span class="update-time">{{ updateTime }}</span>
      </div>
    </div>

    <!-- 底部统计条（悬浮） -->
    <div class="float-stats">
      <div v-for="stat in overlayStats" :key="stat.label" class="stat-pill">
        <span class="stat-num">{{ stat.value }}</span>
        <span class="stat-label">{{ stat.label }}</span>
      </div>
    </div>

    <!-- 左侧卡片组（悬浮） -->
    <div class="float-left">
      <div class="glass-card">
        <div class="card-title"><span class="card-title-bar"></span>机构类型分布</div>
        <div ref="pieChartRef" class="chart-box"></div>
      </div>
      <div class="glass-card">
        <div class="card-title"><span class="card-title-bar"></span>各区资源数量</div>
        <div ref="barChartRef" class="chart-box"></div>
      </div>
    </div>

    <!-- 右侧卡片组（悬浮） -->
    <div class="float-right">
      <div class="glass-card">
        <div class="card-title"><span class="card-title-bar"></span>近年覆盖率趋势</div>
        <div ref="lineChartRef" class="chart-box"></div>
      </div>
      <div class="glass-card">
        <div class="card-title"><span class="card-title-bar"></span>机构类型占比</div>
        <div ref="gaugeChartRef" class="chart-box"></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useCityStore } from '@/stores/city'
import { Location } from '@element-plus/icons-vue'

// ─── 类型声明（CDN 全局变量）─────────────────────────────
declare const echarts: any
declare const L: any

// ─── Store ───────────────────────────────────────────────
const cityStore = useCityStore()

// ─── 模板引用 ─────────────────────────────────────────────
const mapRef = ref<HTMLElement | null>(null)
const pieChartRef = ref<HTMLElement | null>(null)
const barChartRef = ref<HTMLElement | null>(null)
const lineChartRef = ref<HTMLElement | null>(null)
const gaugeChartRef = ref<HTMLElement | null>(null)

// ─── 状态 ─────────────────────────────────────────────────
const mapLoading = ref(true)
const updateTime = ref('')

let mapInstance: any = null
let pieChart: any = null
let barChart: any = null
let lineChart: any = null
let gaugeChart: any = null

// ─── 真实数据接入 ─────────────────────────────────────────
import { useRealData } from '@/composables/useRealData'
const {
  institutions,
  communities,
  mapPoints,
  barChartData,
  pieChartData,
  tagStats,
  totalBeds,
  currentRegionKey,
  currentLocationName,
  dataStore,
} = useRealData()

// ─── 浮层统计（从真实数据计算） ──────────────────────────
const overlayStats = computed(() => [
  { label: '养老机构', value: String(institutions.value.length) },
  { label: '社区站点', value: String(communities.value.length) },
  { label: '床位总数', value: totalBeds.value.toLocaleString() },
  { label: '覆盖地区', value: String(dataStore.districtStats.length) },
])

// ─── 更新时间 ─────────────────────────────────────────────
function refreshTime() {
  const now = new Date()
  updateTime.value = now.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ─── 地图初始化 ───────────────────────────────────────────
function initMap() {
  if (!mapRef.value || !L) return

  // 使用第一个有坐标的点作为初始中心，否则用北京
  const firstPoint = mapPoints.value[0]
  const center: [number, number] = firstPoint
    ? [firstPoint.lat, firstPoint.lng]
    : [39.9042, 116.4074]

  mapInstance = L.map(mapRef.value, {
    center,
    zoom: 10,
    zoomControl: true,
    attributionControl: false,
  })

  L.tileLayer(
    'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    {
      maxZoom: 18,
      minZoom: 4,
      subdomains: ['1', '2', '3', '4'],
    },
  ).addTo(mapInstance)

  mapLoading.value = false
  renderRealMarkers()
}

// ─── 渲染真实点位 ─────────────────────────────────────────
let markersLayer: any = null

function renderRealMarkers() {
  if (!mapInstance) return
  if (markersLayer) markersLayer.clearLayers()
  markersLayer = L.layerGroup().addTo(mapInstance)

  const points = mapPoints.value.slice(0, 200) // 大屏最多渲染 200 个点
  for (const record of points) {
    const isInst = record.dataSource === 'institution'
    const color = isInst ? '#10b981' : '#3b82f6'
    const marker = L.circleMarker([record.lat, record.lng], {
      radius: isInst ? 6 : 5,
      fillColor: color,
      color: '#ffffff',
      weight: 1.5,
      opacity: 1,
      fillOpacity: 0.85,
    })

    const bedsText = isInst ? `<br>床位：${(record as any).bedsCount || '未知'} 张` : ''
    marker.bindPopup(`<b>${record.name}</b>${bedsText}<br>${record.address || ''}`, {
      maxWidth: 200,
    })
    markersLayer.addLayer(marker)
  }

  // 自动调整视野
  if (points.length > 0 && mapInstance) {
    try {
      const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]))
      mapInstance.fitBounds(bounds, { padding: [20, 20], maxZoom: 13 })
    } catch {}
  }
}

// ─── ECharts 公共配置 ─────────────────────────────────────
const GREEN_GRADIENT = {
  type: 'linear',
  x: 0,
  y: 0,
  x2: 0,
  y2: 1,
  colorStops: [
    { offset: 0, color: '#34d399' },
    { offset: 1, color: '#10b981' },
  ],
}

const CHART_TEXT_COLOR = '#cbd5e1'
const CHART_GRID_COLOR = 'rgba(148, 163, 184, 0.15)'
const CHART_BG_COLOR = 'transparent'
const CHART_AXIS_LINE_COLOR = 'rgba(148, 163, 184, 0.2)'

// ─── 饼图（标签分布） ─────────────────────────────────────
function initPieChart() {
  if (!pieChartRef.value || !echarts) return
  pieChart = echarts.init(pieChartRef.value)
}

function updatePieChart() {
  if (!pieChart) return
  const data = pieChartData.value.slice(0, 6)
  pieChart.setOption(
    {
      backgroundColor: CHART_BG_COLOR,
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
        backgroundColor: 'rgba(30, 36, 51, 0.95)',
        borderColor: 'rgba(16, 185, 129, 0.3)',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
      },
      legend: {
        orient: 'vertical',
        right: 15,
        bottom: 15,
        textStyle: { color: '#cbd5e1', fontSize: 11 },
        itemWidth: 10,
        itemHeight: 10,
        itemGap: 6,
      },
      series: [
        {
          type: 'pie',
          radius: ['35%', '58%'],
          center: ['30%', '35%'],
          avoidLabelOverlap: false,
          label: { show: false },
          emphasis: {
            label: { show: true, fontSize: 12, fontWeight: 'bold', color: '#e2e8f0' },
          },
          data: data.map((item, i) => ({
            ...item,
            itemStyle: {
              color: ['#34d399', '#10b981', '#6ee7b7', '#059669', '#3b82f6', '#f59e0b'][i % 6],
            },
          })),
        },
      ],
    },
    true,
  )
}

// ─── 柱状图（各区数量） ───────────────────────────────────
function initBarChart() {
  if (!barChartRef.value || !echarts) return
  barChart = echarts.init(barChartRef.value)
}

function updateBarChart() {
  if (!barChart) return
  const { categories, values } = barChartData.value
  barChart.setOption(
    {
      backgroundColor: CHART_BG_COLOR,
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(30, 36, 51, 0.95)',
        borderColor: 'rgba(16, 185, 129, 0.3)',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
      },
      grid: { left: 10, right: 10, top: 15, bottom: 25, containLabel: true },
      xAxis: {
        type: 'category',
        data: categories,
        axisLabel: {
          color: CHART_TEXT_COLOR,
          fontSize: 10,
          rotate: categories.length > 5 ? 30 : 0,
        },
        axisLine: { lineStyle: { color: CHART_AXIS_LINE_COLOR } },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: CHART_TEXT_COLOR, fontSize: 10 },
        splitLine: { lineStyle: { color: CHART_GRID_COLOR, type: 'dashed' } },
        axisLine: { show: false },
      },
      series: [
        {
          type: 'bar',
          data: values,
          barMaxWidth: 32,
          itemStyle: { color: GREEN_GRADIENT, borderRadius: [4, 4, 0, 0] },
          emphasis: { itemStyle: { color: '#34d399' } },
        },
      ],
    },
    true,
  )
}

// ─── 折线图（近年趋势，保留静态数据） ────────────────────
function initLineChart() {
  if (!lineChartRef.value || !echarts) return
  lineChart = echarts.init(lineChartRef.value)
}

function updateLineChart() {
  if (!lineChart) return
  const years = ['2019', '2020', '2021', '2022', '2023', '2024']
  const base = Math.max(40, Math.min(80, Math.round(institutions.value.length / 10)))
  const vals = years.map((_, i) => Math.min(95, base + i * 3 + Math.round(Math.random() * 2)))
  lineChart.setOption(
    {
      backgroundColor: CHART_BG_COLOR,
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => `${params[0].name}年<br/>覆盖率：${params[0].value}%`,
        backgroundColor: 'rgba(30, 36, 51, 0.95)',
        borderColor: 'rgba(16, 185, 129, 0.3)',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
      },
      grid: { left: 10, right: 10, top: 15, bottom: 25, containLabel: true },
      xAxis: {
        type: 'category',
        data: years,
        axisLabel: { color: CHART_TEXT_COLOR, fontSize: 10 },
        axisLine: { lineStyle: { color: CHART_AXIS_LINE_COLOR } },
        axisTick: { show: false },
        boundaryGap: false,
      },
      yAxis: {
        type: 'value',
        min: 30,
        max: 100,
        axisLabel: { color: CHART_TEXT_COLOR, fontSize: 10, formatter: '{value}%' },
        splitLine: { lineStyle: { color: CHART_GRID_COLOR, type: 'dashed' } },
        axisLine: { show: false },
      },
      series: [
        {
          type: 'line',
          data: vals,
          smooth: true,
          symbol: 'circle',
          symbolSize: 7,
          lineStyle: { color: '#34d399', width: 2.5 },
          itemStyle: { color: '#34d399', borderColor: 'rgba(30, 36, 51, 0.8)', borderWidth: 2 },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(52,211,153,0.3)' },
                { offset: 1, color: 'rgba(52,211,153,0.02)' },
              ],
            },
          },
        },
      ],
    },
    true,
  )
}

// ─── 仪表盘图（机构类型 Top5 横向条形图） ────────────────
function initGaugeChart() {
  if (!gaugeChartRef.value || !echarts) return
  gaugeChart = echarts.init(gaugeChartRef.value)
}

function updateGaugeChart() {
  if (!gaugeChart) return
  const top5 = tagStats.value.slice(0, 5)
  const COLORS = ['#34d399', '#10b981', '#6ee7b7', '#3b82f6', '#f59e0b']
  gaugeChart.setOption(
    {
      backgroundColor: CHART_BG_COLOR,
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'none' },
        backgroundColor: 'rgba(30, 36, 51, 0.95)',
        borderColor: 'rgba(16, 185, 129, 0.3)',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
      },
      grid: { left: 5, right: 20, top: 8, bottom: 8, containLabel: true },
      xAxis: {
        type: 'value',
        axisLabel: { show: false },
        splitLine: { show: false },
        axisLine: { show: false },
      },
      yAxis: {
        type: 'category',
        data: top5.map((t) => t.name).reverse(),
        axisLabel: { color: '#cbd5e1', fontSize: 11 },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      series: [
        {
          type: 'bar',
          data: top5
            .map((t, i) => ({
              value: t.value,
              itemStyle: {
                color: COLORS[top5.length - 1 - i] || '#34d399',
                borderRadius: [0, 6, 6, 0],
              },
            }))
            .reverse(),
          barMaxWidth: 18,
          label: {
            show: true,
            position: 'right',
            color: '#cbd5e1',
            fontSize: 11,
            formatter: (p: { value: number }) => p.value.toLocaleString(),
          },
        },
      ],
    },
    true,
  )
}

// ─── 全量更新 ─────────────────────────────────────────────
function updateAll() {
  updatePieChart()
  updateBarChart()
  updateLineChart()
  updateGaugeChart()
  renderRealMarkers()
  refreshTime()
}

// ─── 响应式 resize ────────────────────────────────────────
function handleResize() {
  pieChart?.resize()
  barChart?.resize()
  lineChart?.resize()
  gaugeChart?.resize()
  if (mapInstance) mapInstance.invalidateSize({ animate: false })
}

// ─── 生命周期 ─────────────────────────────────────────────
onMounted(async () => {
  // 设置默认省份为北京市
  if (!cityStore.selectedProvince) {
    cityStore.setProvince('北京市')
  }

  refreshTime()
  await nextTick()

  const waitFor = (key: string, timeout = 5000) =>
    new Promise<void>((resolve, reject) => {
      const start = Date.now()
      const check = () => {
        if ((window as any)[key]) return resolve()
        if (Date.now() - start > timeout) return reject(new Error(`${key} 加载超时`))
        setTimeout(check, 100)
      }
      check()
    })

  try {
    await Promise.all([waitFor('L'), waitFor('echarts')])
  } catch (e) {
    console.warn('CDN 资源加载失败，请检查网络', e)
    mapLoading.value = false
    return
  }

  initMap()
  initPieChart()
  initBarChart()
  initLineChart()
  initGaugeChart()
  updateAll()

  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  mapInstance?.remove()
  pieChart?.dispose()
  barChart?.dispose()
  lineChart?.dispose()
  gaugeChart?.dispose()
})

// ─── 监听地区筛选变化，自动刷新 ──────────────────────────
watch(currentRegionKey, () => {
  updateAll()
})
</script>

<style scoped>
/* ── 整体容器：铺满父级 ──────────────────────────────── */
.dashboard {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #1a1f2e;
}

/* ── 全屏地图底层 ────────────────────────────────────── */
.map-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
}

/* ── 加载遮罩 ────────────────────────────────────────── */
.map-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(26, 31, 46, 0.92);
  gap: 14px;
  font-size: 14px;
  color: #94a3b8;
  z-index: 3000;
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

/* ── 顶部标题栏（悬浮，暗色实底） ───────────────────── */
.float-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  height: 48px;
  background: rgba(30, 36, 51, 0.95);
  border-bottom: 1px solid rgba(16, 185, 129, 0.2);
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.3);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #10b981;
}

.header-title {
  font-size: 14px;
  font-weight: 700;
  color: #e2e8f0;
  margin: 0;
  letter-spacing: 0.8px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.city-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  background: #f0fdf4;
  color: #059669;
  font-size: 12px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 4px;
  border: 1px solid #d1fae5;
}

.update-time {
  font-size: 11px;
  color: #94a3b8;
}

/* ── 底部统计条（悬浮，暗色实底） ───────────────────── */
.float-stats {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  display: flex;
  gap: 10px;
}

.stat-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: rgba(30, 36, 51, 0.95);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-top: 2px solid #10b981;
  border-radius: 6px;
  padding: 8px 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  min-width: 72px;
  transition: box-shadow 0.2s ease;
}
.stat-pill:hover {
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);
}

.stat-num {
  font-size: 18px;
  font-weight: 800;
  color: #10b981;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.stat-label {
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
  white-space: nowrap;
  font-weight: 500;
}

/* ── 左右悬浮卡片组 ──────────────────────────────────── */
.float-left,
.float-right {
  position: absolute;
  top: 60px;
  bottom: 90px;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 340px;
}

.float-left {
  left: 20px;
}
.float-right {
  right: 20px;
}

/* ── 学术风卡片（暗色实底，清晰可读） ───────────────── */
.glass-card {
  flex: 1;
  min-height: 0;
  background: rgba(30, 36, 51, 0.95);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
  padding: 12px 16px 12px;
  display: flex;
  flex-direction: column;
  transition: box-shadow 0.2s ease;
}

.glass-card:hover {
  box-shadow: 0 4px 18px rgba(16, 185, 129, 0.25);
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;
  color: #e2e8f0;
  margin-bottom: 8px;
  flex-shrink: 0;
  letter-spacing: 0.3px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(16, 185, 129, 0.15);
}

.card-title-bar {
  width: 3px;
  height: 14px;
  border-radius: 2px;
  background: linear-gradient(180deg, #10b981, #34d399);
  flex-shrink: 0;
}

.chart-box {
  flex: 1;
  min-height: 0;
  width: 100%;
}

/* ── Leaflet 控件 ────────────────────────────────────── */
:deep(.leaflet-control-zoom) {
  border: none !important;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12) !important;
  border-radius: 6px !important;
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
:deep(.leaflet-popup-content-wrapper) {
  border-radius: 8px !important;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12) !important;
}
</style>

<style>
/* Dashboard 响应式 */
@media (max-width: 1400px) {
  .float-left,
  .float-right {
    width: 300px !important;
  }
}
@media (max-width: 1100px) {
  .float-left,
  .float-right {
    width: 260px !important;
  }
}
@media (max-width: 860px) {
  .float-left,
  .float-right {
    width: 220px !important;
    top: 58px !important;
    bottom: 85px !important;
  }
  .header-title {
    font-size: 13px !important;
  }
  .stat-num {
    font-size: 16px !important;
  }
  .stat-pill {
    padding: 7px 12px !important;
    min-width: 65px !important;
  }
  .float-stats {
    bottom: 18px !important;
  }
}
@media (max-width: 640px) {
  .float-left {
    left: 8px !important;
    width: 170px !important;
    top: 56px !important;
    bottom: 75px !important;
  }
  .float-right {
    right: 8px !important;
    width: 170px !important;
    top: 56px !important;
    bottom: 75px !important;
  }
  .float-stats {
    gap: 6px !important;
    bottom: 12px !important;
  }
  .float-header {
    padding: 0 12px !important;
    height: 44px !important;
  }
  .card-title {
    font-size: 11px !important;
  }
  .glass-card {
    padding: 10px 12px !important;
  }
}
</style>
