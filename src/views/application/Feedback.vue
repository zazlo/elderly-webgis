<template>
  <div class="feedback-page">
    <!-- ── 地图容器（铺满全屏） ── -->
    <div ref="mapRef" class="map-container"></div>

    <!-- ── 顶部提示横幅 ── -->
    <div class="hint-banner">
      <span class="hint-icon">💬</span>
      <span class="hint-text">在地图上 <b>右键点击</b> 任意位置，添加您的评价留言</span>
      <span class="hint-count">
        已有 <b>{{ cityPins.length }}</b> 条留言
      </span>
    </div>

    <!-- ── 右键弹出表单（用绝对定位模拟 popover） ── -->
    <transition name="popover-pop">
      <div
        v-if="popoverVisible"
        class="feedback-popover"
        :style="{ left: popoverX + 'px', top: popoverY + 'px' }"
        @click.stop
      >
        <!-- 小三角 -->
        <div class="popover-arrow"></div>

        <!-- 标题 -->
        <div class="popover-header">
          <span class="popover-icon">📍</span>
          <span class="popover-title">添加评价</span>
          <button class="popover-close" @click="closePopover">✕</button>
        </div>

        <!-- 坐标显示 -->
        <div class="popover-coord">
          {{ pendingLat.toFixed(4) }}°N, {{ pendingLng.toFixed(4) }}°E
        </div>

        <!-- 昵称 -->
        <el-input
          v-model="form.nickname"
          placeholder="您的昵称（选填）"
          size="small"
          class="popover-input"
          maxlength="12"
          show-word-limit
        />

        <!-- 评分 -->
        <div class="popover-rate-row">
          <span class="rate-label">满意度</span>
          <el-rate
            v-model="form.rating"
            :colors="['#10b981', '#10b981', '#10b981']"
            :void-color="'#d1fae5'"
            size="small"
          />
          <span class="rate-num">{{ form.rating }} 分</span>
        </div>

        <!-- 留言内容 -->
        <el-input
          v-model="form.content"
          type="textarea"
          :rows="3"
          placeholder="请输入您的评价或建议..."
          size="small"
          class="popover-input"
          maxlength="200"
          show-word-limit
          resize="none"
        />

        <!-- 提交按钮 -->
        <button
          class="submit-btn"
          :class="{ loading: submitting }"
          :disabled="submitting || !form.content.trim()"
          @click="submitFeedback"
        >
          <span v-if="!submitting">💚 提交留言</span>
          <span v-else class="btn-loading">
            <span class="btn-spinner"></span>
            提交中...
          </span>
        </button>
      </div>
    </transition>

    <!-- ── 右侧留言列表面板 ── -->
    <div class="list-panel" :class="{ collapsed: listCollapsed }">
      <!-- 面板标题 -->
      <div class="list-header" @click="listCollapsed = !listCollapsed">
        <span class="list-icon">💌</span>
        <span class="list-title">公众留言墙</span>
        <span class="list-badge">{{ cityPins.length }}</span>
        <span class="list-toggle">{{ listCollapsed ? '◀' : '▶' }}</span>
      </div>

      <transition name="list-slide">
        <div v-show="!listCollapsed" class="list-body">
          <!-- 空状态 -->
          <div v-if="cityPins.length === 0" class="list-empty">
            <div class="empty-icon">🗺️</div>
            <p>右键地图添加第一条留言</p>
          </div>

          <!-- 留言列表 -->
          <div v-for="pin in cityPins" :key="pin.id" class="pin-card" @click="flyToPin(pin)">
            <div class="pin-card-header">
              <div class="pin-avatar">{{ pin.nickname ? pin.nickname[0] : '匿' }}</div>
              <div class="pin-meta">
                <span class="pin-nickname">{{ pin.nickname || '匿名用户' }}</span>
                <span class="pin-time">{{ formatTime(pin.createdAt) }}</span>
              </div>
              <button class="pin-delete" @click.stop="deletePin(pin.id)" title="删除">✕</button>
            </div>

            <el-rate
              :model-value="pin.rating"
              disabled
              :colors="['#10b981', '#10b981', '#10b981']"
              :void-color="'#d1fae5'"
              :disabled-void-color="'#d1fae5'"
              size="small"
              class="pin-rate"
            />

            <p class="pin-content">{{ pin.content }}</p>

            <div class="pin-coord">📍 {{ pin.lat.toFixed(3) }}°N, {{ pin.lng.toFixed(3) }}°E</div>
          </div>
        </div>
      </transition>
    </div>

    <!-- ── 加载遮罩 ── -->
    <transition name="fade">
      <div v-if="mapLoading" class="map-loading">
        <div class="loading-ring"></div>
        <span>地图初始化...</span>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useDataStore } from '@/stores/data'
import { useRealData } from '@/composables/useRealData'
import { useFeedbackStore, type FeedbackPin } from '@/stores/feedback'
import { ElMessage } from 'element-plus'

// ── 类型声明 ──────────────────────────────────────────────
declare const L: any

// ── Store ─────────────────────────────────────────────────
const dataStore = useDataStore()
const feedbackStore = useFeedbackStore()
const { mapPoints, currentRegionKey, currentLocationName } = useRealData()

// ── 当前留言（全部留言，不再按城市过滤） ─────────────────
const cityPins = computed(() => feedbackStore.pins)

// ── 地图状态 ──────────────────────────────────────────────
const mapRef = ref<HTMLElement | null>(null)
const mapLoading = ref(true)
let map: any = null
let pinLayer: any = null
let instLayer: any = null // 机构背景点位层
const markerMap = new Map<string, any>()

// ── Popover 状态 ──────────────────────────────────────────
const popoverVisible = ref(false)
const popoverX = ref(0)
const popoverY = ref(0)
const pendingLat = ref(0)
const pendingLng = ref(0)

// ── 表单 ──────────────────────────────────────────────────
const form = ref({
  nickname: '',
  rating: 5,
  content: '',
})

const submitting = ref(false)

// ── 面板折叠 ──────────────────────────────────────────────
const listCollapsed = ref(false)

// ── 心形 SVG 图标 ─────────────────────────────────────────
function heartIcon(rating: number, isNew = false) {
  // 根据评分选颜色
  const colors: Record<number, string> = {
    5: '#10b981',
    4: '#34d399',
    3: '#f59e0b',
    2: '#f97316',
    1: '#ef4444',
  }
  const color = colors[Math.round(rating)] ?? '#10b981'

  const animClass = isNew ? 'heart-new' : 'heart-pin'

  return L.divIcon({
    html: `
      <div class="${animClass}" style="--heart-color:${color}">
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402
                   0-3.791 3.068-5.191 5.281-5.191
                   1.312 0 4.151.501 5.719 4.457
                   1.59-3.968 4.464-4.447 5.726-4.447
                   2.54 0 5.274 1.621 5.274 5.181
                   0 4.069-5.136 8.625-11 14.402z"
                fill="${color}"
                stroke="white"
                stroke-width="1.5"/>
        </svg>
        <div class="heart-shadow"></div>
      </div>
    `,
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 28],
    popupAnchor: [0, -30],
  })
}

// ── 渲染所有留言图标 ──────────────────────────────────────
function renderPins(pins: FeedbackPin[]) {
  if (!map) return
  if (pinLayer) {
    map.removeLayer(pinLayer)
    pinLayer = null
  }
  markerMap.clear()

  pinLayer = L.layerGroup()

  for (const pin of pins) {
    addPinMarker(pin, false)
  }

  pinLayer.addTo(map)
}

function addPinMarker(pin: FeedbackPin, isNew = false) {
  if (!map || !pinLayer) return

  const marker = L.marker([pin.lat, pin.lng], {
    icon: heartIcon(pin.rating, isNew),
    zIndexOffset: isNew ? 1000 : 0,
  })

  const stars = '★'.repeat(Math.round(pin.rating))
  marker.bindPopup(
    `<div class="fb-popup">
      <div class="fb-popup-header">
        <span class="fb-avatar">${pin.nickname ? pin.nickname[0] : '匿'}</span>
        <div>
          <b class="fb-name">${pin.nickname || '匿名用户'}</b>
          <div class="fb-stars" style="color:#10b981">${stars}</div>
        </div>
      </div>
      <p class="fb-text">${pin.content}</p>
      <div class="fb-time">${formatTime(pin.createdAt)}</div>
    </div>`,
    { maxWidth: 240, className: 'fb-popup-wrap' },
  )

  markerMap.set(pin.id, marker)
  pinLayer.addLayer(marker)
}

// ── 右键事件处理 ──────────────────────────────────────────
function onMapContextMenu(e: any) {
  // 阻止浏览器默认右键菜单
  e.originalEvent?.preventDefault()

  pendingLat.value = e.latlng.lat
  pendingLng.value = e.latlng.lng

  // 计算 popover 位置（相对于地图容器）
  const mapEl = mapRef.value
  if (!mapEl) return
  const rect = mapEl.getBoundingClientRect()
  const point = map.latLngToContainerPoint(e.latlng)

  // 确保 popover 不超出右边界
  const popW = 280
  const popH = 320
  let x = point.x + 12
  let y = point.y - 20

  if (x + popW > rect.width) x = point.x - popW - 12
  if (y + popH > rect.height) y = rect.height - popH - 10
  if (y < 10) y = 10

  popoverX.value = x
  popoverY.value = y

  // 重置表单
  form.value = { nickname: '', rating: 5, content: '' }
  popoverVisible.value = true
}

// ── 关闭 popover ──────────────────────────────────────────
function closePopover() {
  popoverVisible.value = false
}

// ── 提交留言 ──────────────────────────────────────────────
async function submitFeedback() {
  if (!form.value.content.trim()) {
    ElMessage.warning('请输入评价内容')
    return
  }

  submitting.value = true
  await new Promise((r) => setTimeout(r, 500)) // 模拟提交延迟

  const pin = feedbackStore.addPin({
    lat: pendingLat.value,
    lng: pendingLng.value,
    content: form.value.content.trim(),
    rating: form.value.rating,
    nickname: form.value.nickname.trim(),
    city: `${dataStore.filterProvince}__${dataStore.filterCity}` || 'all',
  })

  // 在地图上添加新图标（带入场动画）
  addPinMarker(pin, true)

  // 打开新图标的 popup
  setTimeout(() => {
    const marker = markerMap.get(pin.id)
    if (marker) marker.openPopup()
  }, 300)

  submitting.value = false
  popoverVisible.value = false

  ElMessage({
    message: '留言已提交，感谢您的参与！💚',
    type: 'success',
    duration: 2500,
  })
}

// ── 删除留言 ──────────────────────────────────────────────
function deletePin(id: string) {
  const marker = markerMap.get(id)
  if (marker && pinLayer) {
    pinLayer.removeLayer(marker)
    markerMap.delete(id)
  }
  feedbackStore.removePin(id)
  ElMessage.info('留言已删除')
}

// ── 飞到留言位置 ──────────────────────────────────────────
function flyToPin(pin: FeedbackPin) {
  if (!map) return
  map.flyTo([pin.lat, pin.lng], 15, { animate: true, duration: 0.8 })
  setTimeout(() => {
    const marker = markerMap.get(pin.id)
    if (marker) marker.openPopup()
  }, 850)
}

// ── 时间格式化 ────────────────────────────────────────────
function formatTime(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const diff = (now.getTime() - d.getTime()) / 1000

  if (diff < 60) return '刚刚'
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`
  return d.toLocaleDateString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ── 初始化地图 ────────────────────────────────────────────
function initMap() {
  if (!mapRef.value || !L) return

  map = L.map(mapRef.value, {
    center: [35.0, 105.0],
    zoom: 5,
    zoomControl: false,
    attributionControl: false,
    contextmenu: false,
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

  map.on('contextmenu', onMapContextMenu)
  map.on('click', () => {
    if (popoverVisible.value) closePopover()
  })

  // 机构背景层（先加，在留言层下面）
  instLayer = L.layerGroup().addTo(map)
  pinLayer = L.layerGroup().addTo(map)

  mapLoading.value = false
  renderPins(cityPins.value)
  // 初始渲染点位（如果数据已加载）
  if (mapPoints.value.length > 0) renderInstLayer()
}

// ── 渲染机构背景点位（高性能 Canvas 渲染 + 分批添加） ────
let renderInstToken = 0 // 用于取消上一次未完成的渲染
function renderInstLayer() {
  if (!map || !instLayer) return

  // 增加 token，让进行中的旧渲染失效
  const myToken = ++renderInstToken

  // 清空旧图层
  instLayer.clearLayers()

  // 限制最多 1500 个点（足够展示密度，又不会卡死）
  const allPts = mapPoints.value
  const MAX_POINTS = 1500
  let pts = allPts
  if (allPts.length > MAX_POINTS) {
    const step = Math.ceil(allPts.length / MAX_POINTS)
    pts = allPts.filter((_, i) => i % step === 0)
  }

  if (pts.length === 0) return

  // 使用 Canvas 渲染器（性能远高于 SVG）
  const renderer = L.canvas({ padding: 0.5 })

  // 分批添加（每批 200 个），避免一次性阻塞主线程
  const BATCH_SIZE = 200
  let index = 0

  const addBatch = () => {
    // 取消旧渲染
    if (myToken !== renderInstToken) return
    if (!map || !instLayer) return

    const end = Math.min(index + BATCH_SIZE, pts.length)
    for (let i = index; i < end; i++) {
      const r = pts[i]
      const color = r.dataSource === 'institution' ? '#10b981' : '#3b82f6'
      const marker = L.circleMarker([r.lat, r.lng], {
        renderer,
        radius: 7, // 更大的点位，方便点击
        fillColor: color,
        color: '#fff',
        weight: 1.5,
        opacity: 0.9,
        fillOpacity: 0.75,
        interactive: true, // 启用交互
        bubblingMouseEvents: false, // 禁止冒泡，避免触发地图点击事件
        className: 'inst-point', // 用于设置鼠标样式
      })

      // 绑定 tooltip 显示机构信息
      marker.bindTooltip(
        `<div style="font-size:12px;line-height:1.5">
          <b style="color:${color}">${r.name}</b>
          ${r.address ? `<br><span style="color:#666">📍 ${r.address}</span>` : ''}
        </div>`,
        {
          direction: 'top',
          offset: [0, -5],
          className: 'inst-point-tooltip',
        },
      )

      // 鼠标悬停高亮放大
      marker.on('mouseover', function (this: any) {
        this.setStyle({
          radius: 10,
          weight: 2,
          fillOpacity: 1,
          opacity: 1,
        })
      })
      marker.on('mouseout', function (this: any) {
        this.setStyle({
          radius: 7,
          weight: 1.5,
          fillOpacity: 0.75,
          opacity: 0.9,
        })
      })

      marker.addTo(instLayer)
    }

    index = end
    if (index < pts.length) {
      // 用 requestAnimationFrame 让浏览器有空隙处理其它任务
      requestAnimationFrame(addBatch)
    }
  }

  addBatch()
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

    // 如果还没有加载任何数据，主动触发加载默认省份（北京），
    // 让用户进来就能看到背景点位，而不是空白页面
    if (!dataStore.loaded && dataStore.loadedProvinces.size === 0) {
      try {
        await dataStore.ensureProvinceLoaded('北京市')
      } catch (e) {
        console.warn('默认省份加载失败:', e)
      }
    }
  } catch (e) {
    console.warn('Leaflet 加载失败', e)
    mapLoading.value = false
  }
  window.addEventListener('resize', () => map?.invalidateSize({ animate: false }))
})

onUnmounted(() => {
  if (map) {
    map.remove()
    map = null
  }
})

// ── 监听数据变化，更新机构背景层（防抖避免频繁渲染） ─────
let renderTimer: number | null = null
watch([() => mapPoints.value.length, currentRegionKey], () => {
  if (!map) return
  if (renderTimer !== null) {
    clearTimeout(renderTimer)
  }
  renderTimer = window.setTimeout(() => {
    if (map) renderInstLayer()
    renderTimer = null
  }, 300)
})

// ── 监听留言变化 ──────────────────────────────────────────
watch(
  () => feedbackStore.pins.length,
  () => renderPins(cityPins.value),
)
</script>

<style scoped>
/* ── 整体容器 ─────────────────────────────────────────────── */
.feedback-page {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.map-container {
  width: 100%;
  height: 100%;
  /* 禁用浏览器右键菜单 */
  -webkit-user-select: none;
  user-select: none;
}

/* ── 顶部提示横幅 ─────────────────────────────────────────── */
.hint-banner {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: 24px;
  padding: 8px 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  white-space: nowrap;
}

.hint-icon {
  font-size: 16px;
}

.hint-text {
  font-size: 13px;
  color: #475569;
}

.hint-text b {
  color: #10b981;
}

.hint-count {
  font-size: 12px;
  color: #94a3b8;
  padding-left: 10px;
  border-left: 1px solid #e2e8f0;
}

.hint-count b {
  color: #10b981;
}

/* ── 右键 Popover ─────────────────────────────────────────── */
.feedback-popover {
  position: absolute;
  z-index: 2000;
  width: 280px;
  background: #1e2433;
  border-radius: 16px;
  box-shadow:
    0 12px 40px rgba(0, 0, 0, 0.4),
    0 4px 12px rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(16, 185, 129, 0.25);
  overflow: hidden;
}

/* 小三角（指向点击位置） */
.popover-arrow {
  position: absolute;
  top: -7px;
  left: 20px;
  width: 14px;
  height: 14px;
  background: #1e2433;
  border-left: 1px solid rgba(16, 185, 129, 0.25);
  border-top: 1px solid rgba(16, 185, 129, 0.25);
  transform: rotate(45deg);
  border-radius: 2px;
}

.popover-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px 10px;
  background: rgba(30, 36, 51, 0.95);
  border-bottom: 1px solid rgba(16, 185, 129, 0.2);
}

.popover-icon {
  font-size: 15px;
}

.popover-title {
  flex: 1;
  font-size: 14px;
  font-weight: 700;
  color: #10b981;
}

.popover-close {
  background: none;
  border: none;
  cursor: pointer;
  color: #94a3b8;
  font-size: 13px;
  padding: 2px 5px;
  border-radius: 5px;
  transition: all 0.15s;
}

.popover-close:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.popover-coord {
  padding: 6px 14px;
  font-size: 11px;
  color: #94a3b8;
  font-family: monospace;
  background: rgba(30, 36, 51, 0.8);
  border-bottom: 1px solid rgba(16, 185, 129, 0.15);
}

.popover-input {
  margin: 10px 14px 0;
  width: calc(100% - 28px);
}

/* el-input 覆盖 */
:deep(.popover-input .el-input__wrapper),
:deep(.popover-input .el-textarea__inner) {
  border-color: rgba(16, 185, 129, 0.3);
  font-size: 13px;
  background: rgba(30, 36, 51, 0.5);
  color: #e2e8f0;
}

:deep(.popover-input .el-input__wrapper:focus-within),
:deep(.popover-input .el-textarea__inner:focus) {
  border-color: #10b981;
  box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.12);
}

/* 评分行 */
.popover-rate-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px 0;
}

.rate-label {
  font-size: 12px;
  color: #cbd5e1;
  font-weight: 500;
  flex-shrink: 0;
}

.rate-num {
  font-size: 12px;
  font-weight: 700;
  color: #10b981;
}

/* 提交按钮 */
.submit-btn {
  display: block;
  width: calc(100% - 28px);
  margin: 12px 14px 14px;
  padding: 10px 0;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 3px 10px rgba(16, 185, 129, 0.3);
  transition: all 0.2s ease;
}

.submit-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 5px 16px rgba(16, 185, 129, 0.4);
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.btn-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Popover 弹出动画 */
.popover-pop-enter-active {
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.popover-pop-leave-active {
  transition: all 0.18s ease;
}

.popover-pop-enter-from,
.popover-pop-leave-to {
  opacity: 0;
  transform: scale(0.85) translateY(8px);
}

/* ── 右侧留言列表面板 ─────────────────────────────────────── */
.list-panel {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  transition: transform 0.3s ease;
}

.list-panel.collapsed {
  transform: translateX(calc(100% - 44px));
}

.list-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 16px;
  background: rgba(30, 36, 51, 0.96);
  backdrop-filter: blur(10px);
  border-left: 1px solid rgba(16, 185, 129, 0.2);
  border-bottom: 1px solid rgba(16, 185, 129, 0.2);
  cursor: pointer;
  user-select: none;
  flex-shrink: 0;
  min-width: 220px;
}

.list-icon {
  font-size: 16px;
}

.list-title {
  flex: 1;
  font-size: 14px;
  font-weight: 700;
  color: #10b981;
}

.list-badge {
  background: #10b981;
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 10px;
  min-width: 20px;
  text-align: center;
}

.list-toggle {
  font-size: 11px;
  color: #94a3b8;
}

.list-body {
  flex: 1;
  overflow-y: auto;
  background: rgba(30, 36, 51, 0.96);
  backdrop-filter: blur(10px);
  border-left: 1px solid rgba(16, 185, 129, 0.2);
  width: 260px;
  padding: 8px;
}

.list-body::-webkit-scrollbar {
  width: 4px;
}
.list-body::-webkit-scrollbar-track {
  background: transparent;
}
.list-body::-webkit-scrollbar-thumb {
  background: rgba(16, 185, 129, 0.3);
  border-radius: 2px;
}

/* 列表滑入动画 */
.list-slide-enter-active {
  transition: all 0.3s ease;
}
.list-slide-leave-active {
  transition: all 0.2s ease;
}
.list-slide-enter-from,
.list-slide-leave-to {
  opacity: 0;
}

/* 空状态 */
.list-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  gap: 10px;
  color: #94a3b8;
  font-size: 13px;
  text-align: center;
}

.empty-icon {
  font-size: 36px;
}

/* ── 留言卡片 ─────────────────────────────────────────────── */
.pin-card {
  background: rgba(30, 36, 51, 0.95);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 12px;
  padding: 12px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.pin-card:hover {
  border-color: #10b981;
  background: rgba(16, 185, 129, 0.1);
  transform: translateX(-2px);
}

.pin-card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.pin-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(135deg, #10b981, #34d399);
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.pin-meta {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.pin-nickname {
  font-size: 12px;
  font-weight: 600;
  color: #e2e8f0;
}

.pin-time {
  font-size: 10px;
  color: #94a3b8;
}

.pin-delete {
  background: none;
  border: none;
  cursor: pointer;
  color: #cbd5e1;
  font-size: 12px;
  padding: 2px 4px;
  border-radius: 4px;
  transition: all 0.15s;
}

.pin-delete:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.pin-rate {
  margin-bottom: 6px;
}

:deep(.pin-rate .el-rate__icon) {
  font-size: 12px !important;
  margin-right: 1px !important;
}

.pin-content {
  font-size: 12px;
  color: #cbd5e1;
  line-height: 1.6;
  margin: 0 0 6px 0;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.pin-coord {
  font-size: 10px;
  color: #94a3b8;
  font-family: monospace;
}

/* ── 加载遮罩 ─────────────────────────────────────────────── */
.map-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(248, 250, 252, 0.88);
  gap: 14px;
  font-size: 14px;
  color: #64748b;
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

<!-- 全局样式：心形图标动画 + popup -->
<style>
/* 心形图标基础 */
.heart-pin,
.heart-new {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.heart-pin svg,
.heart-new svg {
  width: 28px;
  height: 28px;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.25));
  transition: transform 0.2s ease;
}

.heart-pin:hover svg {
  transform: scale(1.2);
}

/* 新增心形：弹跳入场动画 */
.heart-new svg {
  animation: heartDrop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

@keyframes heartDrop {
  0% {
    transform: scale(0) translateY(-20px);
    opacity: 0;
  }
  60% {
    transform: scale(1.2) translateY(4px);
    opacity: 1;
  }
  100% {
    transform: scale(1) translateY(0);
    opacity: 1;
  }
}

/* 心形阴影 */
.heart-shadow {
  position: absolute;
  bottom: -4px;
  left: 50%;
  transform: translateX(-50%);
  width: 16px;
  height: 4px;
  background: rgba(0, 0, 0, 0.15);
  border-radius: 50%;
  filter: blur(2px);
}

/* Popup 样式 */
.fb-popup-wrap .leaflet-popup-content-wrapper {
  border-radius: 14px !important;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.12) !important;
  border: 1px solid #f1f5f9 !important;
  padding: 0 !important;
  overflow: hidden;
}

.fb-popup-wrap .leaflet-popup-content {
  margin: 0 !important;
}

.fb-popup {
  padding: 14px 16px;
  min-width: 200px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.fb-popup-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.fb-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #10b981, #34d399);
  color: white;
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.fb-name {
  font-size: 13px;
  font-weight: 700;
  color: #1e293b;
  display: block;
}

.fb-stars {
  font-size: 12px;
  letter-spacing: 1px;
}

.fb-text {
  font-size: 13px;
  color: #475569;
  line-height: 1.6;
  margin: 0 0 8px 0;
}

.fb-time {
  font-size: 11px;
  color: #94a3b8;
}

/* ── 机构点位 Tooltip ─────────────────────────────────────── */
.inst-point-tooltip {
  background: rgba(30, 36, 51, 0.96) !important;
  border: 1px solid rgba(16, 185, 129, 0.4) !important;
  color: #e2e8f0 !important;
  border-radius: 8px !important;
  padding: 6px 10px !important;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4) !important;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
}

.inst-point-tooltip::before {
  border-top-color: rgba(30, 36, 51, 0.96) !important;
}

/* ── 机构点位 Canvas 鼠标样式 ─────────────────────────────── */
/* Leaflet Canvas 在悬停可交互对象时会自动设置为 pointer */
.leaflet-interactive {
  cursor: pointer !important;
}

/* Canvas 渲染层默认 cursor 保持地图样式 */
.leaflet-container {
  cursor: grab;
}
.leaflet-container:active {
  cursor: grabbing;
}
</style>

<style>
/* Feedback 响应式 */
@media (max-width: 900px) {
  .list-panel {
    /* 折叠时只露出标题栏 */
  }
  .list-body {
    width: 220px !important;
  }
  .hint-banner {
    padding: 6px 14px !important;
    font-size: 12px !important;
    max-width: 90vw;
  }
  .hint-text b {
    display: none;
  }
}

@media (max-width: 600px) {
  /* 留言面板改为底部全宽 */
  .list-panel {
    position: fixed !important;
    bottom: 0 !important;
    left: 0 !important;
    right: 0 !important;
    top: auto !important;
    transform: none !important;
    flex-direction: column-reverse;
  }
  .list-panel.collapsed {
    transform: translateY(calc(100% - 48px)) !important;
  }
  .list-header {
    border-left: none !important;
    border-top: 1px solid #e2e8f0;
    border-radius: 16px 16px 0 0;
    min-width: unset !important;
    justify-content: center;
  }
  .list-body {
    width: 100% !important;
    max-height: 45vh;
    border-left: none !important;
    border-top: 1px solid #e2e8f0;
  }
  /* Popover 在小屏幕居中显示 */
  .feedback-popover {
    position: fixed !important;
    left: 50% !important;
    top: 50% !important;
    transform: translate(-50%, -50%) !important;
    width: 90vw !important;
    max-width: 320px !important;
  }
  .popover-arrow {
    display: none;
  }
  .hint-banner {
    top: 8px !important;
    font-size: 11px !important;
    padding: 5px 12px !important;
  }
  .hint-count {
    display: none;
  }
}
</style>
