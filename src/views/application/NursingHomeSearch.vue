<template>
  <div class="nhs-layout">
    <!-- 左侧面板 -->
    <aside class="nhs-sidebar">
      <!-- 头部 -->
      <div class="sidebar-header">
        <div class="header-icon">🏠</div>
        <div>
          <div class="header-title">养老院搜索</div>
          <div class="header-sub">路径规划与对比分析</div>
        </div>
      </div>

      <!-- 步骤1：搜索 -->
      <div class="step-block">
        <div class="step-label"><span class="step-num">1</span>选择区域与关键词</div>
        <el-select
          v-model="searchForm.province"
          placeholder="请选择省份"
          clearable
          class="full-width"
          @change="handleProvinceChange"
        >
          <el-option v-for="p in provinces" :key="p" :label="p" :value="p" />
        </el-select>
        <el-select
          v-model="searchForm.city"
          placeholder="请选择城市"
          clearable
          class="full-width mt-8"
          :disabled="!searchForm.province"
          @change="handleCityChange"
        >
          <el-option v-for="c in cities" :key="c" :label="c" :value="c" />
        </el-select>
        <el-input
          v-model="searchForm.keyword"
          placeholder="养老院名称关键词（可选）"
          clearable
          class="full-width mt-8"
          @keyup.enter="searchNursingHomes"
        >
          <template #prefix
            ><el-icon><Search /></el-icon
          ></template>
        </el-input>
        <div class="btn-row mt-8">
          <el-button
            :loading="searching"
            :disabled="!searchForm.province || !searchForm.city"
            class="flex-1 search-nursing-btn"
            @click="searchNursingHomes"
          >
            搜索养老院
          </el-button>
          <el-button @click="resetSearch">重置</el-button>
        </div>
      </div>

      <!-- 步骤2：搜索结果 -->
      <div v-if="searchResults.length > 0" class="step-block">
        <div class="step-label">
          <span class="step-num">2</span>选择养老院
          <el-tag size="small" type="warning" class="ml-auto">{{ searchResults.length }} 个</el-tag>
        </div>
        <el-scrollbar height="220px">
          <div
            v-for="item in searchResults"
            :key="item.uid"
            class="poi-card"
            :class="{ 'poi-card--active': selectedNursingHome?.uid === item.uid }"
            @click="selectNursingHome(item)"
          >
            <div class="poi-card__icon nursing-icon">N</div>
            <div class="poi-card__body">
              <div class="poi-card__name">{{ item.name }}</div>
              <div class="poi-card__addr">{{ item.address }}</div>
            </div>
          </div>
        </el-scrollbar>
      </div>

      <!-- 步骤3：附近医院 -->
      <div v-if="nearbyHospitals.length > 0" class="step-block">
        <div class="step-label">
          <span class="step-num">3</span>点击医院规划路径
          <el-tag size="small" type="success" class="ml-auto"
            >{{ nearbyHospitals.length }} 家</el-tag
          >
        </div>
        <el-scrollbar height="220px">
          <div
            v-for="hospital in nearbyHospitals"
            :key="hospital.uid"
            class="poi-card"
            :class="{ 'poi-card--active': selectedHospital?.uid === hospital.uid }"
            @click="planRoute(hospital)"
          >
            <div class="poi-card__icon hospital-icon">H</div>
            <div class="poi-card__body">
              <div class="poi-card__name">{{ hospital.name }}</div>
              <div class="poi-card__addr">{{ hospital.address }}</div>
              <el-tag size="small" type="warning" style="margin-top: 4px"
                >{{ hospital.distance }} 米</el-tag
              >
            </div>
          </div>
        </el-scrollbar>
      </div>

      <!-- 步骤4：路径对比 -->
      <div v-if="routeComparisons.length > 0" class="step-block">
        <div class="step-label">
          <span class="step-num">4</span>路径对比
          <el-button size="small" type="danger" plain class="ml-auto" @click="clearAllRoutes">
            <el-icon><Delete /></el-icon> 清除全部
          </el-button>
        </div>
        <el-scrollbar height="260px">
          <div
            v-for="(route, idx) in routeComparisons"
            :key="idx"
            class="route-card"
            :style="{ borderLeftColor: route.color }"
          >
            <div class="route-card__header">
              <span class="route-dot" :style="{ background: route.color }"></span>
              <span class="route-card__title">路线 {{ idx + 1 }}</span>
            </div>
            <div class="route-card__row">
              <span class="route-card__label">起点</span>
              <span class="route-card__val">{{ route.from }}</span>
            </div>
            <div class="route-card__row">
              <span class="route-card__label">终点</span>
              <span class="route-card__val">{{ route.to }}</span>
            </div>
            <div class="route-card__stats">
              <div class="route-stat">
                <div class="route-stat__val">{{ route.distance }}</div>
                <div class="route-stat__key">距离</div>
              </div>
              <div class="route-stat">
                <div class="route-stat__val">{{ route.duration }}</div>
                <div class="route-stat__key">预计时间</div>
              </div>
            </div>
          </div>
        </el-scrollbar>
      </div>
    </aside>

    <!-- 地图区域 -->
    <div class="nhs-map">
      <div id="baiduMap" class="baidu-map"></div>
      <!-- 图例 -->
      <div class="map-legend">
        <div class="legend-item">
          <span class="legend-dot" style="background: #ff4d4f"></span>养老院
        </div>
        <div class="legend-item">
          <span class="legend-dot" style="background: #52c41a"></span>医院
        </div>
        <div class="legend-item"><span class="legend-dot legend-line"></span>规划路线</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Location, FirstAidKit, Delete } from '@element-plus/icons-vue'
import { useAPILoggerStore } from '@/stores/apiLogger'
import { fetchWithApiKeyRetry } from '@/utils/baiduApiKeyManager'
import { useCityStore } from '@/stores/city'

// 避免 unused import 警告（图标在模板中使用）
void Location
void FirstAidKit

declare global {
  interface Window {
    BMapGL: any
    BMAP_STATUS_SUCCESS: number
    BMAP_DRIVING_POLICY_LEAST_DISTANCE: number
    initBaiduMap: () => void
  }
}

// 简化的 BMapGL 类型
interface BMapGLType {
  Map: new (id: string) => BMapInstance
  Point: new (lng: number, lat: number) => BMapPoint
  Marker: new (point: BMapPoint, opts?: MarkerOptions) => BMapOverlay
  Icon: new (url: string, size: BMapSize) => BMapIcon
  Size: new (w: number, h: number) => BMapSize
  Polyline: new (points: BMapPoint[], opts?: PolylineOptions) => BMapOverlay
  Polygon: new (points: BMapPoint[], opts?: PolygonOptions) => BMapOverlay
  InfoWindow: new (content: string, opts?: InfoWindowOptions) => BMapInfoWindow
  LocalSearch: new (map: BMapInstance, opts: LocalSearchOptions) => BMapLocalSearch
  DrivingRoute: new (map: BMapInstance, opts: DrivingRouteOptions) => BMapDrivingRoute
}

interface BMapInstance {
  centerAndZoom(point: BMapPoint, zoom: number): void
  enableScrollWheelZoom(enable?: boolean): void
  addOverlay(overlay: BMapOverlay | BMapInfoWindow): void
  removeOverlay(overlay: BMapOverlay | BMapInfoWindow): void
  setViewport(points: BMapPoint[]): void
  openInfoWindow(win: BMapInfoWindow, point: BMapPoint): void
  getDistance(p1: BMapPoint, p2: BMapPoint): number
  destroy(): void
}

interface BMapPoint {
  lat: number
  lng: number
}
interface BMapSize {
  width: number
  height: number
}
type BMapIcon = Record<string, unknown>
interface BMapOverlay {
  addEventListener(event: string, handler: () => void): void
}
type BMapInfoWindow = Record<string, unknown>
interface MarkerOptions {
  icon?: BMapIcon
}
interface PolylineOptions {
  strokeColor?: string
  strokeWeight?: number
  strokeOpacity?: number
}
interface PolygonOptions {
  strokeColor?: string
  strokeWeight?: number
  strokeOpacity?: number
  fillColor?: string
  fillOpacity?: number
}
interface InfoWindowOptions {
  width?: number
  height?: number
}
interface LocalSearchOptions {
  onSearchComplete?: (results: LocalSearchResults) => void
}
interface DrivingRouteOptions {
  policy?: number
  renderOptions?: { map: BMapInstance; autoViewport?: boolean }
  onSearchComplete?: (results: DrivingResults) => void
}
interface LocalSearchResults {
  getCurrentNumPois(): number
  getPoi(i: number): PoiItem
}
interface PoiItem {
  uid: string
  title: string
  address: string
  city: string
  point: BMapPoint
  phoneNumber?: string
}
interface DrivingResults {
  getPlan(i: number): DrivingPlan
}
interface DrivingPlan {
  getDistance(metric: boolean): number | string
  getDuration(format: boolean): string
  getRoute(i: number): DrivingRoute
}
interface DrivingRoute {
  getNumSteps(): number
  getStep(i: number): DrivingStep
}
interface DrivingStep {
  getPath(): BMapPoint[]
}
interface BMapLocalSearch {
  getStatus(): number
  search(keyword: string, region?: string): void
  searchNearby(keyword: string, center: BMapPoint, radius: number): void
}
interface BMapDrivingRoute {
  getStatus(): number
  search(start: BMapPoint, end: BMapPoint): void
}

// ─── 数据类型 ───────────────────────────────────────────────
interface SearchForm {
  province: string
  city: string
  keyword: string
}

interface NursingHome {
  uid: string
  name: string
  address: string
  province: string
  city: string
  location: { lat: number; lng: number }
  telephone?: string
}

interface Hospital {
  uid: string
  name: string
  address: string
  location: { lat: number; lng: number }
  distance: number
  telephone?: string
}

interface RouteComparison {
  from: string
  to: string
  distance: string
  duration: string
  color: string
  polyline: BMapOverlay
}

// ─── 路线颜色池 ──────────────────────────────────────────────
const ROUTE_COLORS = [
  '#1677ff',
  '#f5222d',
  '#fa8c16',
  '#52c41a',
  '#722ed1',
  '#13c2c2',
  '#eb2f96',
  '#faad14',
]

// ─── 省份列表 ────────────────────────────────────────────────
const provinces = [
  '北京市',
  '天津市',
  '河北省',
  '山西省',
  '内蒙古自治区',
  '辽宁省',
  '吉林省',
  '黑龙江省',
  '上海市',
  '江苏省',
  '浙江省',
  '安徽省',
  '福建省',
  '江西省',
  '山东省',
  '河南省',
  '湖北省',
  '湖南省',
  '广东省',
  '广西壮族自治区',
  '海南省',
  '重庆市',
  '四川省',
  '贵州省',
  '云南省',
  '西藏自治区',
  '陕西省',
  '甘肃省',
  '青海省',
  '宁夏回族自治区',
  '新疆维吾尔自治区',
]

const provinceCoordinates: Record<string, { lng: number; lat: number }> = {
  北京市: { lng: 116.404, lat: 39.915 },
  天津市: { lng: 117.201, lat: 39.085 },
  河北省: { lng: 114.469, lat: 38.037 },
  山西省: { lng: 112.562, lat: 37.873 },
  内蒙古自治区: { lng: 111.67, lat: 40.818 },
  辽宁省: { lng: 123.431, lat: 41.805 },
  吉林省: { lng: 125.325, lat: 43.897 },
  黑龙江省: { lng: 126.642, lat: 45.757 },
  上海市: { lng: 121.473, lat: 31.231 },
  江苏省: { lng: 118.763, lat: 32.061 },
  浙江省: { lng: 120.153, lat: 30.287 },
  安徽省: { lng: 117.227, lat: 31.821 },
  福建省: { lng: 119.296, lat: 26.101 },
  江西省: { lng: 115.858, lat: 28.683 },
  山东省: { lng: 117.02, lat: 36.668 },
  河南省: { lng: 113.625, lat: 34.747 },
  湖北省: { lng: 114.305, lat: 30.593 },
  湖南省: { lng: 112.983, lat: 28.113 },
  广东省: { lng: 113.264, lat: 23.129 },
  广西壮族自治区: { lng: 108.327, lat: 22.816 },
  海南省: { lng: 110.331, lat: 20.032 },
  重庆市: { lng: 106.551, lat: 29.563 },
  四川省: { lng: 104.066, lat: 30.573 },
  贵州省: { lng: 106.707, lat: 26.598 },
  云南省: { lng: 102.712, lat: 25.041 },
  西藏自治区: { lng: 91.117, lat: 29.647 },
  陕西省: { lng: 108.954, lat: 34.265 },
  甘肃省: { lng: 103.826, lat: 36.06 },
  青海省: { lng: 101.778, lat: 36.617 },
  宁夏回族自治区: { lng: 106.259, lat: 38.472 },
  新疆维吾尔自治区: { lng: 87.628, lat: 43.793 },
}

// ─── 城市列表（根据选中的省份动态获取） ──────────────────────
const cities = computed(() => {
  if (!searchForm.value.province) {
    return []
  }
  cityStore.setProvince(searchForm.value.province)
  return cityStore.cityListByProvince
})

// ─── 响应式状态 ──────────────────────────────────────────────
const apiLogger = useAPILoggerStore()
const cityStore = useCityStore()
const searchForm = ref<SearchForm>({ province: '', city: '', keyword: '' })
const searching = ref(false)
const searchResults = ref<NursingHome[]>([])
const selectedNursingHome = ref<NursingHome | null>(null)
const nearbyHospitals = ref<Hospital[]>([])
const selectedHospital = ref<Hospital | null>(null)
const routeComparisons = ref<RouteComparison[]>([])

// 路况相关状态
const trafficPolygon = ref<BMapOverlay | null>(null)
const trafficData = ref<any>(null)
const trafficLoading = ref(false)

// ─── 地图实例（非响应式） ────────────────────────────────────
let map: BMapInstance | null = null
let localSearch: BMapLocalSearch | null = null
let nearbySearch: BMapLocalSearch | null = null
let driving: BMapDrivingRoute | null = null
const markers: BMapOverlay[] = []

// ─── 地图初始化 ──────────────────────────────────────────────
const initBaiduMap = () => {
  const BMapGL = window.BMapGL
  if (!BMapGL) {
    ElMessage.error('百度地图API加载失败')
    return
  }

  map = new BMapGL.Map('baiduMap')
  if (!map) return
  map.centerAndZoom(new BMapGL.Point(116.404, 39.915), 5)
  map.enableScrollWheelZoom(true)

  // 养老院搜索
  localSearch = new BMapGL.LocalSearch(map, {
    onSearchComplete: (results: LocalSearchResults) => {
      const startTime = Date.now()
      if (!localSearch) return
      searching.value = false

      const searchKeyword = searchForm.value.keyword || '养老院'
      const searchProvince = searchForm.value.province

      if (localSearch.getStatus() !== window.BMAP_STATUS_SUCCESS) {
        ElMessage.error('搜索失败，请重试')

        // 记录失败的搜索
        apiLogger.addLog({
          page: '养老院搜索',
          api: '百度地图 LocalSearch - 养老院检索',
          method: 'SDK',
          url: `BMapGL.LocalSearch.search("${searchKeyword}", "${searchProvince}")`,
          params: { keyword: searchKeyword, province: searchProvince },
          response: null,
          status: 'error',
          duration: Date.now() - startTime,
          error: '搜索失败',
        })
        return
      }
      const nursingKws = ['养老', '老年', '敬老', '颐养', '护理院', '老人院', '安养']
      const pois: NursingHome[] = []
      const n = results.getCurrentNumPois()
      for (let i = 0; i < n; i++) {
        const poi = results.getPoi(i)
        if (!nursingKws.some((kw) => poi.title.includes(kw))) continue
        pois.push({
          uid: poi.uid,
          name: poi.title,
          address: poi.address,
          province: searchForm.value.province,
          city: poi.city || '',
          location: { lat: poi.point.lat, lng: poi.point.lng },
          telephone: poi.phoneNumber,
        })
      }
      searchResults.value = pois

      // 记录成功的搜索
      apiLogger.addLog({
        page: '养老院搜索',
        api: '百度地图 LocalSearch - 养老院检索',
        method: 'SDK',
        url: `BMapGL.LocalSearch.search("${searchKeyword}", "${searchProvince}")`,
        params: { keyword: searchKeyword, province: searchProvince },
        response: {
          totalResults: n,
          filteredResults: pois.length,
          results: pois.slice(0, 5).map((p) => ({ name: p.name, address: p.address })),
        },
        status: 'success',
        duration: Date.now() - startTime,
      })

      if (pois.length === 0) {
        ElMessage.warning('未找到养老院，请换关键词或省份')
      } else {
        ElMessage.success(`找到 ${pois.length} 个养老院`)
        clearMarkers()
        pois.forEach((poi) => {
          const pt = new BMapGL.Point(poi.location.lng, poi.location.lat)
          const m = new BMapGL.Marker(pt, { icon: makeIcon('N', '#ff9800', 26) })
          m.addEventListener('click', () => selectNursingHome(poi))
          map!.addOverlay(m)
          markers.push(m)
        })
        map!.setViewport(pois.map((p) => new BMapGL.Point(p.location.lng, p.location.lat)))
      }
    },
  })

  // 附近医院搜索
  nearbySearch = new BMapGL.LocalSearch(map, {
    onSearchComplete: (results: LocalSearchResults) => {
      if (!nearbySearch || !selectedNursingHome.value) return
      if (nearbySearch.getStatus() !== window.BMAP_STATUS_SUCCESS) {
        ElMessage.error('医院搜索失败')
        return
      }
      const n = results.getCurrentNumPois()
      const hospitals: Hospital[] = []
      for (let i = 0; i < n; i++) {
        const poi = results.getPoi(i)
        const dist = Math.round(
          map!.getDistance(
            new BMapGL.Point(
              selectedNursingHome.value.location.lng,
              selectedNursingHome.value.location.lat,
            ),
            new BMapGL.Point(poi.point.lng, poi.point.lat),
          ),
        )
        hospitals.push({
          uid: poi.uid,
          name: poi.title,
          address: poi.address,
          location: { lat: poi.point.lat, lng: poi.point.lng },
          distance: dist,
          telephone: poi.phoneNumber,
        })
      }
      hospitals.sort((a, b) => a.distance - b.distance)
      nearbyHospitals.value = hospitals.slice(0, 10)

      // 重绘标记（保留养老院，加医院）
      clearMarkers()
      addNursingHomeMarker(selectedNursingHome.value)
      nearbyHospitals.value.forEach((h) => addHospitalMarker(h))

      const pts = [
        new BMapGL.Point(
          selectedNursingHome.value.location.lng,
          selectedNursingHome.value.location.lat,
        ),
        ...nearbyHospitals.value.map((h) => new BMapGL.Point(h.location.lng, h.location.lat)),
      ]
      map!.setViewport(pts)
      ElMessage.success(`找到 ${nearbyHospitals.value.length} 家附近医院，点击规划路径`)

      // 查询周边路况
      queryTrafficInPolygon()
    },
  })

  // 驾车路线 —— 使用 renderOptions 让百度地图自动渲染路线
  driving = new BMapGL.DrivingRoute(map, {
    policy: window.BMAP_DRIVING_POLICY_LEAST_DISTANCE,
    renderOptions: {
      map: map,
      autoViewport: true,
    },
    onSearchComplete: (results: any) => {
      const startTime = Date.now()
      console.log('路径规划回调触发', results)
      if (!driving || !selectedNursingHome.value || !selectedHospital.value) {
        console.log('缺少必要对象')
        return
      }

      const status = driving.getStatus()
      console.log('路径规划状态:', status)

      if (status !== window.BMAP_STATUS_SUCCESS) {
        console.log('路径规划状态失败:', status)
        ElMessage.error('路径规划失败')

        // 记录失败日志
        apiLogger.addLog({
          page: '养老院搜索',
          api: '百度地图 - 路线规划',
          method: 'SDK',
          url: 'BMapGL.DrivingRoute',
          params: {
            from: selectedNursingHome.value.name,
            to: selectedHospital.value.name,
            policy: 'LEAST_DISTANCE',
          },
          response: null,
          status: 'error',
          duration: Date.now() - startTime,
          error: `路径规划失败，状态码: ${status}`,
        })
        return
      }

      try {
        // 尝试获取方案
        const plan = results.getPlan(0)
        if (!plan) {
          ElMessage.error('未找到路径方案')

          // 记录失败日志
          apiLogger.addLog({
            page: '养老院搜索',
            api: '百度地图 - 路线规划',
            method: 'SDK',
            url: 'BMapGL.DrivingRoute',
            params: {
              from: selectedNursingHome.value.name,
              to: selectedHospital.value.name,
              policy: 'LEAST_DISTANCE',
            },
            response: null,
            status: 'error',
            duration: Date.now() - startTime,
            error: '未找到路径方案',
          })
          return
        }

        // 获取距离和时间
        let distKm = '未知'
        let dur = '未知'

        try {
          const distM = plan.getDistance(false)
          if (typeof distM === 'number') {
            distKm = (distM / 1000).toFixed(2) + ' km'
          }
        } catch (e) {
          console.error('获取距离失败:', e)
        }

        try {
          dur = plan.getDuration(true)
        } catch (e) {
          console.error('获取时间失败:', e)
        }

        // 为每条路线分配不同颜色（用于左侧列表显示）
        const color = ROUTE_COLORS[routeComparisons.value.length % ROUTE_COLORS.length]

        // 保存路线信息用于对比
        routeComparisons.value.push({
          from: selectedNursingHome.value.name,
          to: selectedHospital.value.name,
          distance: distKm,
          duration: dur,
          color,
          polyline: null as any, // 百度地图自动渲染
        })

        ElMessage.success(`路径 ${routeComparisons.value.length} 规划完成：${distKm}，约 ${dur}`)

        // 记录成功日志
        apiLogger.addLog({
          page: '养老院搜索',
          api: '百度地图 - 路线规划',
          method: 'SDK',
          url: 'BMapGL.DrivingRoute',
          params: {
            from: selectedNursingHome.value.name,
            to: selectedHospital.value.name,
            policy: 'LEAST_DISTANCE',
          },
          response: {
            success: true,
            distance: distKm,
            duration: dur,
            routeNumber: routeComparisons.value.length,
          },
          status: 'success',
          duration: Date.now() - startTime,
        })
      } catch (error) {
        console.error('路径规划处理错误:', error)
        ElMessage.error('路径处理失败')

        // 记录异常日志
        apiLogger.addLog({
          page: '养老院搜索',
          api: '百度地图 - 路线规划',
          method: 'SDK',
          url: 'BMapGL.DrivingRoute',
          params: {
            from: selectedNursingHome.value?.name || '未知',
            to: selectedHospital.value?.name || '未知',
            policy: 'LEAST_DISTANCE',
          },
          response: null,
          status: 'error',
          duration: Date.now() - startTime,
          error: error instanceof Error ? error.message : String(error),
        })
      }
    },
  })
}

// ─── 工具：生成 SVG 图标 ─────────────────────────────────────
const makeIcon = (letter: string, fill: string, size: number) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 1}" fill="${fill}" stroke="white" stroke-width="2"/><text x="${size / 2}" y="${size / 2 + 4}" text-anchor="middle" fill="white" font-size="${size * 0.45}" font-weight="bold" font-family="Arial">${letter}</text></svg>`
  return new window.BMapGL.Icon(
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
    new window.BMapGL.Size(size, size),
  )
}

// ─── 添加标记 ────────────────────────────────────────────────
const addNursingHomeMarker = (nh: NursingHome) => {
  const pt = new window.BMapGL.Point(nh.location.lng, nh.location.lat)
  const m = new window.BMapGL.Marker(pt, { icon: makeIcon('N', '#ff4d4f', 36) })
  const win = new window.BMapGL.InfoWindow(
    `<div style="padding:8px 12px;min-width:180px"><b style="color:#ff4d4f">${nh.name}</b><br><span style="font-size:12px;color:#666">📍 ${nh.address}</span>${nh.telephone ? `<br><span style="font-size:12px">📞 ${nh.telephone}</span>` : ''}</div>`,
    { width: 260, height: 100 },
  )
  m.addEventListener('click', () => map!.openInfoWindow(win, pt))
  map!.addOverlay(m)
  map!.openInfoWindow(win, pt)
  markers.push(m)
}

const addHospitalMarker = (h: Hospital) => {
  const pt = new window.BMapGL.Point(h.location.lng, h.location.lat)
  const m = new window.BMapGL.Marker(pt, { icon: makeIcon('H', '#52c41a', 30) })
  const win = new window.BMapGL.InfoWindow(
    `<div style="padding:8px 12px;min-width:180px"><b style="color:#52c41a">${h.name}</b><br><span style="font-size:12px;color:#666">📍 ${h.address}</span><br><span style="font-size:12px">📏 ${h.distance} 米</span></div>`,
    { width: 260, height: 100 },
  )
  m.addEventListener('click', () => map!.openInfoWindow(win, pt))
  map!.addOverlay(m)
  markers.push(m)
}

const clearMarkers = () => {
  markers.forEach((m) => map?.removeOverlay(m))
  markers.length = 0
}

// ─── 查询周边路况（多边形） ──────────────────────────────────
const queryTrafficInPolygon = async () => {
  if (!selectedNursingHome.value || nearbyHospitals.value.length === 0) return

  trafficLoading.value = true
  ElMessage.info('正在查询周边路况...')

  try {
    // 1. 计算凸包多边形顶点（包含养老院和所有医院）
    const allPoints = [
      selectedNursingHome.value.location,
      ...nearbyHospitals.value.map((h) => h.location),
    ]

    // 使用 Graham 扫描算法计算凸包
    let convexHull = computeConvexHull(allPoints)
    let diagonal = calculateDiagonal(convexHull)

    console.log(
      `初始多边形对角线距离: ${diagonal.toFixed(0)}m (包含 ${nearbyHospitals.value.length} 个医院)`,
    )

    // 如果对角线超过 2km，逐步减少医院数量直到满足要求
    if (diagonal > 2000) {
      console.warn(`多边形对角线距离 ${diagonal.toFixed(0)}m 超过 2km 限制，尝试缩小范围`)

      // 尝试使用最近的 4 个医院
      let hospitalCount = 4
      let foundValidPolygon = false

      while (hospitalCount >= 3 && !foundValidPolygon) {
        const nearestHospitals = nearbyHospitals.value.slice(0, hospitalCount)
        const reducedPoints = [
          selectedNursingHome.value.location,
          ...nearestHospitals.map((h) => h.location),
        ]

        convexHull = computeConvexHull(reducedPoints)
        diagonal = calculateDiagonal(convexHull)

        console.log(`尝试使用最近的 ${hospitalCount} 个医院，对角线距离: ${diagonal.toFixed(0)}m`)

        if (diagonal <= 2000) {
          foundValidPolygon = true
          ElMessage.success(
            `使用最近的 ${hospitalCount} 个医院查询路况（范围 ${diagonal.toFixed(0)}m）`,
          )
          break
        }

        hospitalCount--
      }

      if (!foundValidPolygon) {
        // 如果多边形方式无法满足，改用矩形范围查询最近的医院
        console.log('多边形方式无法满足 2km 限制，改用矩形范围查询最近的医院')
        ElMessage.info('使用最近医院的矩形范围查询路况')
        await queryTrafficByBounds()
        trafficLoading.value = false
        return
      }
    } else {
      console.log(`多边形大小符合要求，使用所有 ${nearbyHospitals.value.length} 个医院`)
    }

    // 绘制多边形并调用 API
    drawTrafficPolygon(convexHull)
    await callTrafficAPI(convexHull)
  } catch (error) {
    console.error('路况查询失败:', error)
    ElMessage.error('路况查询失败，请检查网络连接')

    apiLogger.addLog({
      page: '养老院搜索',
      api: '百度路况 API - 多边形路况查询',
      method: 'GET',
      url: '路况查询',
      params: {},
      response: null,
      status: 'error',
      duration: 0,
      error: String(error),
    })
  } finally {
    trafficLoading.value = false
  }
}

// ─── 调用路况 API ────────────────────────────────────────────
const callTrafficAPI = async (convexHull: Point[]) => {
  // 确保顶点按逆时针排列
  const orderedHull = ensureCounterClockwise(convexHull)

  const vertexes = orderedHull.map((p) => `${p.lat},${p.lng}`).join(';')

  console.log('调用路况 API:', {
    vertexes: orderedHull.map((p) => `${p.lat},${p.lng}`),
    diagonal: `${calculateDiagonal(orderedHull).toFixed(0)}m`,
  })

  const startTime = Date.now()

  try {
    // 使用 API Key 管理器自动重试
    const result = await fetchWithApiKeyRetry((ak) => {
      return `/baidu-traffic-api/traffic/v1/polygon?vertexes=${encodeURIComponent(vertexes)}&coord_type_input=bd09ll&coord_type_output=bd09ll&road_grade=0&ak=${ak}`
    })

    const duration = Date.now() - startTime
    const data = result.data

    console.log('路况 API 响应:', data)

    // 记录 API 调用（包含尝试记录）
    apiLogger.addLog({
      page: '养老院搜索',
      api: '百度路况 API - 多边形路况查询',
      method: 'GET',
      url: '(使用自动重试机制)',
      params: {
        vertexes: orderedHull.map((p) => `${p.lat},${p.lng}`),
        coord_type_input: 'bd09ll',
        coord_type_output: 'bd09ll',
        road_grade: 0,
        diagonal: `${calculateDiagonal(orderedHull).toFixed(0)}m`,
      },
      response: data,
      status: data.status === 0 ? 'success' : 'error',
      duration,
      apiKeyAttempts: result.attempts,
      error: data.status !== 0 ? data.message : undefined,
    })

    if (data.status === 0) {
      trafficData.value = data
      showTrafficInfo(data)
    } else {
      ElMessage.error(`路况查询失败：${data.message}`)
    }
  } catch (error) {
    console.error('路况 API 请求失败:', error)
    ElMessage.error('路况 API 请求失败，请检查网络连接')

    apiLogger.addLog({
      page: '养老院搜索',
      api: '百度路况 API - 多边形路况查询',
      method: 'GET',
      url: 'AK_HIDDEN',
      params: {},
      response: null,
      status: 'error',
      duration: Date.now() - startTime,
      error: String(error),
    })
  }
}

// ─── 矩形范围查询路况（用于最近的医院） ──────────────────────
const queryTrafficByBounds = async () => {
  if (!selectedNursingHome.value || nearbyHospitals.value.length === 0) return

  // 使用最近的医院
  const nearestHospital = nearbyHospitals.value[0]

  console.log(`使用最近的医院进行矩形范围查询: ${nearestHospital.name}`)

  // 计算养老院和最近医院的中心点
  const centerLat = (selectedNursingHome.value.location.lat + nearestHospital.location.lat) / 2
  const centerLng = (selectedNursingHome.value.location.lng + nearestHospital.location.lng) / 2

  // 计算矩形范围（以中心点为基准，扩展约 0.7km）
  // 矩形对角线约 2km，满足百度 API 限制
  // 纬度 1 度约 111km，经度 1 度约 111km * cos(纬度)
  const latOffset = 0.0063 // 约 0.7km
  const lngOffset = 0.0063 / Math.cos((centerLat * Math.PI) / 180) // 约 0.7km

  const bounds = {
    leftBottom: { lat: centerLat - latOffset, lng: centerLng - lngOffset },
    rightTop: { lat: centerLat + latOffset, lng: centerLng + lngOffset },
  }

  // 计算矩形对角线距离以验证
  const diagonal = getDistance(bounds.leftBottom, bounds.rightTop)
  console.log('矩形范围:', bounds)
  console.log(`矩形对角线距离: ${diagonal.toFixed(0)}m`)

  if (diagonal > 2000) {
    console.warn(`矩形对角线 ${diagonal.toFixed(0)}m 仍超过 2km，进一步缩小范围`)
    // 进一步缩小到 0.5km
    const smallerLatOffset = 0.0045 // 约 0.5km
    const smallerLngOffset = 0.0045 / Math.cos((centerLat * Math.PI) / 180)

    bounds.leftBottom = { lat: centerLat - smallerLatOffset, lng: centerLng - smallerLngOffset }
    bounds.rightTop = { lat: centerLat + smallerLatOffset, lng: centerLng + smallerLngOffset }

    const newDiagonal = getDistance(bounds.leftBottom, bounds.rightTop)
    console.log(`缩小后的矩形对角线距离: ${newDiagonal.toFixed(0)}m`)
  }

  // 绘制矩形
  drawTrafficRectangle(bounds)

  // 调用矩形范围路况 API
  await callTrafficBoundsAPI(bounds, nearestHospital.name)
}

// ─── 调用矩形范围路况 API ─────────────────────────────────────
const callTrafficBoundsAPI = async (bounds: any, hospitalName: string) => {
  // 百度路况 API 的矩形范围格式：左下角纬度,左下角经度;右上角纬度,右上角经度
  const boundsStr = `${bounds.leftBottom.lat},${bounds.leftBottom.lng};${bounds.rightTop.lat},${bounds.rightTop.lng}`

  console.log('调用矩形范围路况 API:', {
    bounds: boundsStr,
    hospital: hospitalName,
  })

  const startTime = Date.now()

  try {
    // 使用 API Key 管理器自动重试
    const result = await fetchWithApiKeyRetry((ak) => {
      return `/baidu-traffic-api/traffic/v1/bound?bounds=${encodeURIComponent(boundsStr)}&coord_type_input=bd09ll&coord_type_output=bd09ll&road_grade=0&ak=${ak}`
    })

    const duration = Date.now() - startTime
    const data = result.data

    console.log('矩形范围路况 API 响应:', data)

    // 记录 API 调用（包含尝试记录）
    apiLogger.addLog({
      page: '养老院搜索',
      api: '百度路况 API - 矩形范围路况查询',
      method: 'GET',
      url: '(使用自动重试机制)',
      params: {
        bounds: boundsStr,
        hospital: hospitalName,
        coord_type_input: 'bd09ll',
        coord_type_output: 'bd09ll',
        road_grade: 0,
      },
      response: data,
      status: data.status === 0 ? 'success' : 'error',
      duration,
      error: data.status !== 0 ? data.message : undefined,
      apiKeyAttempts: result.attempts,
    })

    if (data.status === 0) {
      trafficData.value = data
      showTrafficInfo(data, `最近医院（${hospitalName}）周边路况`)
    } else {
      ElMessage.error(`路况查询失败：${data.message}`)
    }
  } catch (error) {
    console.error('矩形范围路况 API 请求失败:', error)
    ElMessage.error(`路况 API 请求失败：${(error as Error).message}`)

    apiLogger.addLog({
      page: '养老院搜索',
      api: '百度路况 API - 矩形范围路况查询',
      method: 'GET',
      url: '(使用自动重试机制)',
      params: {},
      response: null,
      status: 'error',
      duration: Date.now() - startTime,
      error: String(error),
    })
  }
}

// ─── 绘制矩形范围 ────────────────────────────────────────────
const drawTrafficRectangle = (bounds: any) => {
  if (!map || !window.BMapGL) return

  // 清除旧的多边形
  if (trafficPolygon.value) {
    map.removeOverlay(trafficPolygon.value)
  }

  // 创建矩形的四个顶点
  const points = [
    new window.BMapGL.Point(bounds.leftBottom.lng, bounds.leftBottom.lat),
    new window.BMapGL.Point(bounds.rightTop.lng, bounds.leftBottom.lat),
    new window.BMapGL.Point(bounds.rightTop.lng, bounds.rightTop.lat),
    new window.BMapGL.Point(bounds.leftBottom.lng, bounds.rightTop.lat),
  ]

  const polygon = new window.BMapGL.Polygon(points, {
    strokeColor: '#f59e0b',
    strokeWeight: 2,
    strokeOpacity: 0.8,
    fillColor: '#f59e0b',
    fillOpacity: 0.1,
  })

  map.addOverlay(polygon)
  trafficPolygon.value = polygon
}

// ─── 计算多边形对角线距离 ────────────────────────────────────
const calculateDiagonal = (points: Point[]): number => {
  if (points.length < 2) return 0

  let maxDistance = 0
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const distance = getDistance(points[i], points[j])
      if (distance > maxDistance) {
        maxDistance = distance
      }
    }
  }
  return maxDistance
}

// ─── 计算两点之间的距离（米） ────────────────────────────────
const getDistance = (p1: Point, p2: Point): number => {
  const R = 6371000 // 地球半径（米）
  const lat1 = (p1.lat * Math.PI) / 180
  const lat2 = (p2.lat * Math.PI) / 180
  const deltaLat = ((p2.lat - p1.lat) * Math.PI) / 180
  const deltaLng = ((p2.lng - p1.lng) * Math.PI) / 180

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2)

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

// ─── 确保顶点按逆时针排列 ────────────────────────────────────
const ensureCounterClockwise = (points: Point[]): Point[] => {
  if (points.length < 3) return points

  // 计算多边形面积（带符号）
  let area = 0
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length
    area += points[i].lng * points[j].lat
    area -= points[j].lng * points[i].lat
  }

  // 如果面积为负，说明是顺时针，需要反转
  if (area < 0) {
    return [...points].reverse()
  }

  return points
}

// ─── 计算凸包（Graham 扫描算法） ─────────────────────────────
interface Point {
  lat: number
  lng: number
}

const computeConvexHull = (points: Point[]): Point[] => {
  if (points.length < 3) return points

  // 找到最下方的点（纬度最小）
  let lowest = points[0]
  for (const p of points) {
    if (p.lat < lowest.lat || (p.lat === lowest.lat && p.lng < lowest.lng)) {
      lowest = p
    }
  }

  // 按极角排序
  const sorted = points
    .filter((p) => p !== lowest)
    .sort((a, b) => {
      const angleA = Math.atan2(a.lat - lowest.lat, a.lng - lowest.lng)
      const angleB = Math.atan2(b.lat - lowest.lat, b.lng - lowest.lng)
      if (angleA !== angleB) return angleA - angleB
      // 如果角度相同，距离近的在前
      const distA = Math.hypot(a.lat - lowest.lat, a.lng - lowest.lng)
      const distB = Math.hypot(b.lat - lowest.lat, b.lng - lowest.lng)
      return distA - distB
    })

  const hull: Point[] = [lowest, sorted[0]]

  for (let i = 1; i < sorted.length; i++) {
    const p = sorted[i]
    while (hull.length >= 2) {
      const p2 = hull[hull.length - 1]
      const p1 = hull[hull.length - 2]
      // 计算叉积
      const cross = (p2.lng - p1.lng) * (p.lat - p1.lat) - (p2.lat - p1.lat) * (p.lng - p1.lng)
      if (cross > 0) break
      hull.pop()
    }
    hull.push(p)
  }

  return hull
}

// ─── 绘制路况多边形 ──────────────────────────────────────────
const drawTrafficPolygon = (vertices: Point[]) => {
  if (!map || !window.BMapGL) return

  // 清除旧的多边形
  if (trafficPolygon.value) {
    map.removeOverlay(trafficPolygon.value)
  }

  // 创建多边形
  const points = vertices.map((v) => new window.BMapGL.Point(v.lng, v.lat))
  const polygon = new window.BMapGL.Polygon(points, {
    strokeColor: '#3b82f6',
    strokeWeight: 2,
    strokeOpacity: 0.8,
    fillColor: '#3b82f6',
    fillOpacity: 0.1,
  })

  map.addOverlay(polygon)
  trafficPolygon.value = polygon
}

// ─── 显示路况信息 ────────────────────────────────────────────
const showTrafficInfo = (data: any, title: string = '周边路况分析') => {
  if (!data || !data.evaluation) return

  const { evaluation, description, road_traffic } = data

  // 构建路况信息 HTML
  let html = `<div style="padding:12px;max-width:400px">
    <div style="font-size:16px;font-weight:700;color:#1f2937;margin-bottom:8px">
      📊 ${title}
    </div>
    <div style="margin-bottom:12px">
      <span style="font-size:14px;color:#6b7280">整体评价：</span>
      <span style="font-size:14px;font-weight:600;color:${getTrafficColor(evaluation.status)}">${evaluation.status_desc}</span>
    </div>`

  if (description) {
    html += `<div style="font-size:13px;color:#4b5563;line-height:1.6;margin-bottom:12px">${description}</div>`
  }

  // 显示拥堵路段
  if (road_traffic && road_traffic.length > 0) {
    const congestedRoads = road_traffic.filter(
      (r: any) => r.congestion_sections && r.congestion_sections.length > 0,
    )

    if (congestedRoads.length > 0) {
      html += `<div style="font-size:13px;font-weight:600;color:#1f2937;margin-bottom:6px">拥堵路段：</div>`
      congestedRoads.slice(0, 5).forEach((road: any) => {
        html += `<div style="font-size:12px;color:#6b7280;margin-bottom:4px">
          🚗 ${road.road_name}
        </div>`
      })
    }
  }

  html += `</div>`

  // 在地图中心显示信息窗口
  if (map && selectedNursingHome.value) {
    const center = new window.BMapGL.Point(
      selectedNursingHome.value.location.lng,
      selectedNursingHome.value.location.lat,
    )
    const infoWindow = new window.BMapGL.InfoWindow(html, {
      width: 420,
      height: 200,
    })
    map.openInfoWindow(infoWindow, center)
  }

  ElMessage.success(`路况查询完成：${evaluation.status_desc}`)
}

// ─── 获取路况颜色 ────────────────────────────────────────────
const getTrafficColor = (status: number): string => {
  switch (status) {
    case 1:
      return '#52c41a' // 畅通 - 绿色
    case 2:
      return '#faad14' // 缓行 - 黄色
    case 3:
      return '#ff7a45' // 拥堵 - 橙色
    case 4:
      return '#ff4d4f' // 严重拥堵 - 红色
    default:
      return '#8c8c8c' // 未知 - 灰色
  }
}

// ─── 清除所有路线与对比 ──────────────────────────────────────
const clearAllRoutes = () => {
  // 清除百度地图自动渲染的路线：重新初始化 driving 对象
  if (map && window.BMapGL) {
    driving = new window.BMapGL.DrivingRoute(map, {
      policy: window.BMAP_DRIVING_POLICY_LEAST_DISTANCE,
      renderOptions: {
        map: map,
        autoViewport: true,
      },
      onSearchComplete: (results: any) => {
        if (!driving || !selectedNursingHome.value || !selectedHospital.value) return
        if (driving.getStatus() !== window.BMAP_STATUS_SUCCESS) {
          ElMessage.error('路径规划失败')
          return
        }
        try {
          const plan = results.getPlan(0)
          if (!plan) return
          let distKm = '未知'
          let dur = '未知'
          try {
            const distM = plan.getDistance(false)
            if (typeof distM === 'number') distKm = (distM / 1000).toFixed(2) + ' km'
          } catch (e) {
            console.error('获取距离失败:', e)
          }
          try {
            dur = plan.getDuration(true)
          } catch (e) {
            console.error('获取时间失败:', e)
          }
          const color = ROUTE_COLORS[routeComparisons.value.length % ROUTE_COLORS.length]
          routeComparisons.value.push({
            from: selectedNursingHome.value.name,
            to: selectedHospital.value.name,
            distance: distKm,
            duration: dur,
            color,
            polyline: null as any,
          })
          ElMessage.success(`路径 ${routeComparisons.value.length} 规划完成：${distKm}，约 ${dur}`)
        } catch (error) {
          console.error('路径规划处理错误:', error)
        }
      },
    })
  }
  routeComparisons.value = []
  selectedHospital.value = null
  ElMessage.success('已清除所有路线')
}

// ─── 搜索养老院 ──────────────────────────────────────────────
const searchNursingHomes = () => {
  if (!searchForm.value.province) {
    ElMessage.warning('请先选择省份')
    return
  }
  if (!searchForm.value.city) {
    ElMessage.warning('请先选择城市')
    return
  }
  if (!localSearch) {
    ElMessage.error('地图未初始化，请刷新')
    return
  }

  searching.value = true
  searchResults.value = []
  selectedNursingHome.value = null
  nearbyHospitals.value = []
  selectedHospital.value = null
  clearMarkers()

  // 清除旧的路况多边形
  if (trafficPolygon.value && map) {
    map.removeOverlay(trafficPolygon.value)
    trafficPolygon.value = null
  }
  trafficData.value = null

  const nursingKws = ['养老', '老年', '敬老', '颐养', '护理院', '老人院', '安养']
  const kw = searchForm.value.keyword.trim()
  const hasNursing = nursingKws.some((w) => kw.includes(w))
  const finalKw = kw ? (hasNursing ? kw : kw + '养老院') : '养老院'

  // 移动地图到城市
  moveMapToCity(searchForm.value.province, searchForm.value.city)
  // 使用城市进行搜索
  setTimeout(() => localSearch!.search(finalKw, searchForm.value.city), 300)
}

// ─── 选择养老院 ──────────────────────────────────────────────
const selectNursingHome = (nh: NursingHome) => {
  selectedNursingHome.value = nh
  selectedHospital.value = null
  clearMarkers()

  // 清除旧的路况多边形
  if (trafficPolygon.value && map) {
    map.removeOverlay(trafficPolygon.value)
    trafficPolygon.value = null
  }
  trafficData.value = null

  addNursingHomeMarker(nh)
  const pt = new window.BMapGL.Point(nh.location.lng, nh.location.lat)
  map!.centerAndZoom(pt, 14)
  nearbySearch!.searchNearby('医院', pt, 5000)
  ElMessage.info(`已选择「${nh.name}」，正在搜索附近医院…`)
}

// ─── 规划路径 ────────────────────────────────────────────────
const planRoute = (hospital: Hospital) => {
  console.log('planRoute 被调用')
  if (!selectedNursingHome.value) {
    ElMessage.warning('请先选择养老院')
    return
  }
  if (!driving) {
    console.error('driving 对象未初始化')
    ElMessage.error('路径规划服务未初始化')
    return
  }

  selectedHospital.value = hospital
  const start = new window.BMapGL.Point(
    selectedNursingHome.value.location.lng,
    selectedNursingHome.value.location.lat,
  )
  const end = new window.BMapGL.Point(hospital.location.lng, hospital.location.lat)

  console.log('起点:', start)
  console.log('终点:', end)
  console.log('开始搜索路径...')

  driving!.search(start, end)
  ElMessage.info('正在规划路径…')
}

// ─── 重置 ────────────────────────────────────────────────────
const resetSearch = () => {
  searchForm.value = { province: '', city: '', keyword: '' }
  searchResults.value = []
  selectedNursingHome.value = null
  nearbyHospitals.value = []
  selectedHospital.value = null
  clearMarkers()
  clearAllRoutes()

  // 清除路况多边形
  if (trafficPolygon.value && map) {
    map.removeOverlay(trafficPolygon.value)
    trafficPolygon.value = null
  }
  trafficData.value = null

  map?.centerAndZoom(new window.BMapGL.Point(116.404, 39.915), 5)
}

const moveMapToProvince = (province: string) => {
  const c = provinceCoordinates[province]
  if (c && map) map.centerAndZoom(new window.BMapGL.Point(c.lng, c.lat), 11)
}

const handleProvinceChange = (province: string) => {
  searchResults.value = []
  selectedNursingHome.value = null
  nearbyHospitals.value = []
  selectedHospital.value = null
  clearMarkers()

  // 清空城市选择
  searchForm.value.city = ''

  if (province) moveMapToProvince(province)
}

const handleCityChange = (city: string) => {
  searchResults.value = []
  selectedNursingHome.value = null
  nearbyHospitals.value = []
  selectedHospital.value = null
  clearMarkers()

  if (city && searchForm.value.province) {
    moveMapToCity(searchForm.value.province, city)
  }
}

// ─── 移动地图到城市 ──────────────────────────────────────────
const moveMapToCity = (province: string, city: string) => {
  if (!map) return

  // 使用百度地图的 LocalSearch 来获取城市中心点
  const tempSearch = new window.BMapGL.LocalSearch(map, {
    onSearchComplete: (results: any) => {
      if (results && results.getCurrentNumPois() > 0) {
        const poi = results.getPoi(0)
        map!.centerAndZoom(new window.BMapGL.Point(poi.point.lng, poi.point.lat), 12)
      } else {
        // 如果找不到城市，回退到省份
        moveMapToProvince(province)
      }
    },
  })
  tempSearch.search(city)
}

// ─── 加载 API ────────────────────────────────────────────────
const loadBaiduMapScript = () =>
  new Promise<void>((resolve, reject) => {
    if (window.BMapGL) {
      resolve()
      return
    }
    const s = document.createElement('script')
    s.type = 'text/javascript'
    const ak = import.meta.env.VITE_BAIDU_MAP_AK || 'YOUR_BAIDU_MAP_API_KEY'
    s.src = `https://api.map.baidu.com/api?v=1.0&type=webgl&ak=${ak}&callback=initBaiduMap`
    s.onerror = reject
    document.head.appendChild(s)
    window.initBaiduMap = resolve
  })

onMounted(async () => {
  try {
    await loadBaiduMapScript()
    initBaiduMap()
  } catch {
    ElMessage.error('地图加载失败，请刷新页面重试')
  }
})

onUnmounted(() => {
  clearMarkers()
  clearAllRoutes()
  map?.destroy()
})
</script>

<style scoped>
/* ── 整体布局 ─────────────────────────────────────────── */
.nhs-layout {
  display: flex;
  height: calc(100vh - 64px);
  background: #f0f2f5;
  overflow: hidden;
}

/* ── 左侧面板 ─────────────────────────────────────────── */
.nhs-sidebar {
  width: 360px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
  overflow-y: auto;
  background: #fff;
  border-right: 1px solid #e8e8e8;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.06);
}

.nhs-sidebar::-webkit-scrollbar {
  width: 4px;
}
.nhs-sidebar::-webkit-scrollbar-thumb {
  background: #d9d9d9;
  border-radius: 2px;
}

/* ── 头部 ─────────────────────────────────────────────── */
.sidebar-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 20px 16px;
  background: linear-gradient(135deg, #2d6a4f 0%, #1b4332 100%);
  color: #fff;
  flex-shrink: 0;
}

.header-icon {
  font-size: 28px;
  line-height: 1;
}

.header-title {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.header-sub {
  font-size: 12px;
  opacity: 0.8;
  margin-top: 2px;
}

/* ── 步骤块 ───────────────────────────────────────────── */
.step-block {
  padding: 16px 16px 12px;
  border-bottom: 1px solid #f0f0f0;
}

.step-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 12px;
}

.step-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #2d6a4f;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}

.ml-auto {
  margin-left: auto;
}
.mt-8 {
  margin-top: 8px;
}
.full-width {
  width: 100%;
}
.flex-1 {
  flex: 1;
}

.btn-row {
  display: flex;
  gap: 8px;
}

/* ── POI 卡片 ─────────────────────────────────────────── */
.poi-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  margin-bottom: 6px;
  border-radius: 8px;
  border: 1px solid #f0f0f0;
  cursor: pointer;
  transition: all 0.2s;
  background: #fafafa;
}

.poi-card:hover {
  border-color: #2d6a4f;
  background: #d8f3dc;
  transform: translateX(2px);
}

.poi-card--active {
  border-color: #2d6a4f;
  background: #d8f3dc;
  box-shadow: 0 0 0 2px rgba(45, 106, 79, 0.15);
}

.poi-card__icon {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  flex-shrink: 0;
}

.nursing-icon {
  background: #ff4d4f;
}
.hospital-icon {
  background: #52c41a;
}

.poi-card__body {
  flex: 1;
  min-width: 0;
}

.poi-card__name {
  font-size: 13px;
  font-weight: 600;
  color: #262626;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.poi-card__addr {
  font-size: 12px;
  color: #8c8c8c;
  margin-top: 3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ── 路线对比卡片 ─────────────────────────────────────── */
.route-card {
  border-left: 4px solid #1677ff;
  border-radius: 0 8px 8px 0;
  background: #fafafa;
  border-top: 1px solid #f0f0f0;
  border-right: 1px solid #f0f0f0;
  border-bottom: 1px solid #f0f0f0;
  padding: 10px 12px;
  margin-bottom: 8px;
}

.route-card__header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.route-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.route-card__title {
  font-size: 13px;
  font-weight: 700;
  color: #262626;
}

.route-card__row {
  display: flex;
  gap: 6px;
  font-size: 12px;
  margin-bottom: 4px;
  align-items: baseline;
}

.route-card__label {
  color: #8c8c8c;
  flex-shrink: 0;
  width: 28px;
}

.route-card__val {
  color: #434343;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.route-card__stats {
  display: flex;
  gap: 12px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed #e8e8e8;
}

.route-stat {
  flex: 1;
  text-align: center;
}

.route-stat__val {
  font-size: 14px;
  font-weight: 700;
  color: #2d6a4f;
}

.route-stat__key {
  font-size: 11px;
  color: #8c8c8c;
  margin-top: 2px;
}

/* ── 地图区域 ─────────────────────────────────────────── */
.nhs-map {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.baidu-map {
  width: 100%;
  height: 100%;
}

/* ── 图例 ─────────────────────────────────────────────── */
.map-legend {
  position: absolute;
  bottom: 24px;
  right: 16px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(4px);
  border-radius: 8px;
  padding: 10px 14px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.12);
  display: flex;
  flex-direction: column;
  gap: 6px;
  z-index: 10;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #434343;
}

.legend-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-line {
  border-radius: 2px;
  height: 4px;
  width: 18px;
  background: linear-gradient(90deg, #1677ff, #722ed1);
}

/* ── 响应式 ───────────────────────────────────────────── */
@media (max-width: 900px) {
  .nhs-layout {
    flex-direction: column;
    height: auto;
  }
  .nhs-sidebar {
    width: 100%;
    max-height: 60vh;
    border-right: none;
    border-bottom: 1px solid #e8e8e8;
  }
  .nhs-map {
    height: 50vh;
  }
}

/* ── 自定义按钮样式 ───────────────────────────────────── */
.search-nursing-btn {
  background: #ffffff !important;
  color: #2d6a4f !important;
  border: 1px solid #2d6a4f !important;
  font-weight: 600;
}

.search-nursing-btn:hover {
  background: #d8f3dc !important;
  color: #1b4332 !important;
  border-color: #1b4332 !important;
}

.search-nursing-btn:active {
  background: #b7e4c7 !important;
}
</style>
