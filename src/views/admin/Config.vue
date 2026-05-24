<template>
  <div class="config-page">
    <!-- ── 页面顶部 ── -->
    <div class="page-header">
      <div class="header-left">
        <div class="header-icon-wrap">
          <span class="header-icon">⚙️</span>
        </div>
        <div>
          <h1 class="page-title">城市节点与服务配置中心</h1>
          <p class="page-subtitle">多租户系统管理 · 地图服务编排 · 权限与日志</p>
        </div>
      </div>
      <div class="header-right">
        <div class="sys-status">
          <span class="status-dot"></span>
          <span class="status-text">系统运行正常</span>
        </div>
        <el-tag type="success" effect="light">v2.4.1</el-tag>
      </div>
    </div>

    <!-- ── 顶部统计卡片 ── -->
    <div class="stat-row">
      <div v-for="stat in topStats" :key="stat.label" class="stat-card">
        <div class="stat-icon-wrap" :style="{ background: stat.bg }">
          <span class="stat-icon">{{ stat.icon }}</span>
        </div>
        <div class="stat-info">
          <span class="stat-val" :style="{ color: stat.color }">{{ stat.val }}</span>
          <span class="stat-label">{{ stat.label }}</span>
        </div>
        <div class="stat-trend" :class="stat.trend > 0 ? 'up' : 'down'">
          {{ stat.trend > 0 ? '↑' : '↓' }} {{ Math.abs(stat.trend) }}%
        </div>
      </div>
    </div>

    <!-- ── 主体超级大卡片 ── -->
    <div class="main-card">
      <!-- 城市节点管理 -->
      <div class="section">
        <div class="section-header">
          <div class="section-title-group">
            <span class="section-dot green"></span>
            <h2 class="section-title">城市节点管理</h2>

            <el-tag size="small" type="success" effect="light">
              {{ cityNodes.length }} 个节点
            </el-tag>
          </div>
          <div class="section-actions">
            <el-input
              v-model="citySearch"
              placeholder="搜索城市..."
              size="small"
              clearable
              style="width: 180px"
            >
              <template #prefix>🔍</template>
            </el-input>
            <el-button type="success" size="small" class="add-btn" @click="openCityDialog(null)">
              <span class="add-btn-inner">+ 新增城市节点</span>
            </el-button>
          </div>
        </div>

        <!-- 城市节点表格 -->
        <el-table
          :data="filteredCityNodes"
          class="config-table"
          row-key="code"
          :default-sort="{ prop: 'name', order: 'ascending' }"
        >
          <el-table-column type="index" width="48" align="center" />

          <el-table-column prop="name" label="城市名称" min-width="110" sortable>
            <template #default="{ row }">
              <div class="city-name-cell">
                <span class="city-flag">{{ row.flag }}</span>
                <span class="city-name">{{ row.name }}</span>
              </div>
            </template>
          </el-table-column>

          <el-table-column prop="code" label="节点代码" width="100">
            <template #default="{ row }">
              <code class="code-tag">{{ row.code }}</code>
            </template>
          </el-table-column>

          <el-table-column label="中心坐标" width="180">
            <template #default="{ row }">
              <span class="coord-text"> {{ row.lat }}°N, {{ row.lng }}°E </span>
            </template>
          </el-table-column>

          <el-table-column prop="zoom" label="默认缩放" width="90" align="center">
            <template #default="{ row }">
              <el-tag size="small" effect="plain">Z{{ row.zoom }}</el-tag>
            </template>
          </el-table-column>

          <el-table-column prop="mapService" label="地图服务 URL" min-width="200">
            <template #default="{ row }">
              <div class="url-cell">
                <span class="url-text">{{ row.mapService }}</span>
                <button class="copy-btn" @click="copyText(row.mapService)" title="复制">📋</button>
              </div>
            </template>
          </el-table-column>

          <el-table-column prop="institutions" label="机构数" width="80" align="center" sortable>
            <template #default="{ row }">
              <span class="num-badge green">{{ row.institutions }}</span>
            </template>
          </el-table-column>

          <el-table-column prop="status" label="状态" width="90" align="center">
            <template #default="{ row }">
              <div class="status-cell" @click="toggleStatus(row)">
                <el-switch
                  :model-value="row.status === 'active'"
                  size="small"
                  active-color="#10b981"
                  inactive-color="#e2e8f0"
                />
              </div>
            </template>
          </el-table-column>

          <el-table-column label="操作" width="220" fixed="right">
            <template #default="{ row }">
              <el-button type="success" size="small" link @click="goToCityView(row)">
                查看
              </el-button>
              <el-button type="primary" size="small" link @click="openCityDialog(row)">
                编辑
              </el-button>
              <el-button type="info" size="small" link @click="testNode(row)"> 测试 </el-button>
              <el-button type="danger" size="small" link @click="deleteNode(row)"> 删除 </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="section-divider"></div>

      <!-- 地图服务配置 -->
      <div class="section">
        <div class="section-header">
          <div class="section-title-group">
            <span class="section-dot blue"></span>
            <h2 class="section-title">地图服务编排</h2>
          </div>
          <el-button size="small" type="primary" plain @click="openServiceDialog(null)">
            + 添加服务
          </el-button>
        </div>

        <div class="service-grid">
          <div
            v-for="svc in mapServices"
            :key="svc.id"
            class="service-card"
            :class="{ active: svc.active }"
          >
            <div class="svc-header">
              <span class="svc-type-icon">{{ svc.icon }}</span>
              <div class="svc-info">
                <span class="svc-name">{{ svc.name }}</span>
                <span class="svc-type">{{ svc.type }}</span>
              </div>
              <el-switch v-model="svc.active" size="small" active-color="#10b981" />
            </div>
            <div class="svc-url">{{ svc.url }}</div>
            <div class="svc-footer">
              <span
                class="svc-latency"
                :class="svc.latency < 100 ? 'fast' : svc.latency < 300 ? 'medium' : 'slow'"
              >
                ⚡{{ svc.latency }}ms
              </span>
              <div class="svc-actions">
                <button class="svc-btn" @click="testService(svc)">测试</button>
                <button class="svc-btn" @click="openServiceDialog(svc)">编辑</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="section-divider"></div>

      <!-- 系统参数 + 用户权限 两列 -->
      <div class="two-col-section">
        <!-- 左：系统参数 -->
        <div class="col-block">
          <div class="section-title-group" style="margin-bottom: 16px">
            <span class="section-dot orange"></span>
            <h2 class="section-title">系统参数</h2>
          </div>

          <el-form :model="sysParams" label-position="top" size="small">
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="系统名称">
                  <el-input v-model="sysParams.systemName" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="默认城市">
                  <el-select v-model="sysParams.defaultCity" style="width: 100%">
                    <el-option
                      v-for="n in cityNodes"
                      :key="n.code"
                      :label="n.name"
                      :value="n.code"
                    />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="默认缩放级别">
                  <el-slider v-model="sysParams.defaultZoom" :min="4" :max="18" show-input />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="数据刷新间隔（分钟）">
                  <el-input-number
                    v-model="sysParams.refreshInterval"
                    :min="1"
                    :max="60"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="24">
                <el-form-item label="功能开关">
                  <div class="toggle-grid">
                    <label
                      v-for="feat in features"
                      :key="feat.key"
                      class="toggle-item"
                      :class="{ 'has-route': feat.route }"
                    >
                      <el-switch v-model="feat.enabled" size="small" active-color="#10b981" />
                      <span class="toggle-label">{{ feat.label }}</span>
                      <el-button
                        v-if="feat.route && feat.enabled"
                        type="primary"
                        size="small"
                        link
                        @click="goToFeature(feat)"
                        class="feature-link-btn"
                      >
                        跳转 →
                      </el-button>
                    </label>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>
            <div class="form-actions">
              <el-button type="success" size="small" @click="saveSysParams">
                💾 保存配置
              </el-button>
              <el-button size="small" @click="resetSysParams">重置</el-button>
            </div>
          </el-form>
        </div>

        <!-- 右：用户权限 -->
        <div class="col-block">
          <div class="section-title-group" style="margin-bottom: 16px">
            <span class="section-dot purple"></span>
            <h2 class="section-title">用户权限管理</h2>
            <el-button size="small" type="primary" plain @click="openUserDialog(null)">
              + 新增用户
            </el-button>
          </div>

          <el-table :data="users" class="config-table" size="small">
            <el-table-column prop="username" label="用户名" width="100" />
            <el-table-column prop="name" label="姓名" width="80" />
            <el-table-column prop="role" label="角色" width="110">
              <template #default="{ row }">
                <el-tag size="small" :type="roleTagType(row.role)" effect="light">{{
                  row.role
                }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="城市权限" min-width="120">
              <template #default="{ row }">
                <div class="perm-tags">
                  <el-tag
                    v-for="c in row.cities"
                    :key="c"
                    size="small"
                    effect="plain"
                    type="success"
                    >{{ c }}</el-tag
                  >
                </div>
              </template>
            </el-table-column>
            <el-table-column label="" width="80" align="center">
              <template #default="{ row }">
                <el-button type="primary" size="small" link @click="openUserDialog(row)">
                  编辑
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>

      <div class="section-divider"></div>

      <!-- 操作日志 -->
      <div class="section">
        <div class="section-header">
          <div class="section-title-group">
            <span class="section-dot gray"></span>
            <h2 class="section-title">操作审计日志</h2>
          </div>
          <div class="section-actions">
            <el-select v-model="logFilter" size="small" style="width: 120px" @change="filterLogs">
              <el-option label="全部" value="all" />
              <el-option label="成功" value="success" />
              <el-option label="失败" value="error" />
            </el-select>
            <el-button size="small" plain @click="exportLogs">📥 导出日志</el-button>
          </div>
        </div>

        <el-table :data="filteredLogs" class="config-table" size="small" max-height="280">
          <el-table-column prop="time" label="时间" width="160">
            <template #default="{ row }">
              <span class="log-time">{{ row.time }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="user" label="操作用户" width="100">
            <template #default="{ row }">
              <div class="log-user">
                <span class="log-avatar">{{ row.user[0] }}</span>
                {{ row.user }}
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="module" label="模块" width="100">
            <template #default="{ row }">
              <el-tag size="small" effect="plain">{{ row.module }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="action" label="操作" width="130" />
          <el-table-column prop="detail" label="详情" min-width="180" />
          <el-table-column prop="ip" label="IP" width="120">
            <template #default="{ row }">
              <code class="ip-code">{{ row.ip }}</code>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="80" align="center">
            <template #default="{ row }">
              <span class="log-status" :class="row.status">
                {{ row.status === 'success' ? '✓' : '✗' }}
              </span>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>

    <!-- ── 新增/编辑城市节点 Dialog ── -->
    <el-dialog
      v-model="cityDialogVisible"
      :title="editingCity ? '编辑城市节点' : '新增城市节点'"
      width="560px"
      :append-to-body="true"
      class="config-dialog"
    >
      <el-form :model="cityForm" label-width="110px" size="small">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="城市名称" required>
              <el-input v-model="cityForm.name" placeholder="如：北京市" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="节点代码" required>
              <el-input v-model="cityForm.code" placeholder="如：beijing" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="中心纬度" required>
              <el-input-number
                v-model="cityForm.lat"
                :precision="4"
                :step="0.01"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="中心经度" required>
              <el-input-number
                v-model="cityForm.lng"
                :precision="4"
                :step="0.01"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="默认缩放">
              <el-slider v-model="cityForm.zoom" :min="4" :max="18" show-input />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="机构数量">
              <el-input-number v-model="cityForm.institutions" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="地图服务 URL" required>
              <el-input
                v-model="cityForm.mapService"
                placeholder="https://..."
                type="textarea"
                :rows="2"
              />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="备注">
              <el-input v-model="cityForm.remark" placeholder="可选备注信息" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <template #footer>
        <el-button @click="cityDialogVisible = false">取消</el-button>
        <el-button type="success" @click="saveCityNode">
          {{ editingCity ? '保存修改' : '确认新增' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- ── 新增/编辑地图服务 Dialog ── -->
    <el-dialog
      v-model="serviceDialogVisible"
      :title="editingService ? '编辑地图服务' : '添加地图服务'"
      width="480px"
      :append-to-body="true"
      class="config-dialog"
    >
      <el-form :model="serviceForm" label-width="100px" size="small">
        <el-form-item label="服务名称" required>
          <el-input v-model="serviceForm.name" />
        </el-form-item>
        <el-form-item label="服务类型">
          <el-select v-model="serviceForm.type" style="width: 100%">
            <el-option label="高德地图" value="高德地图" />
            <el-option label="OpenStreetMap" value="OpenStreetMap" />
            <el-option label="天地图" value="天地图" />
            <el-option label="GeoServer WMS" value="GeoServer WMS" />
            <el-option label="自定义 TMS" value="自定义 TMS" />
          </el-select>
        </el-form-item>
        <el-form-item label="服务 URL" required>
          <el-input v-model="serviceForm.url" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="启用状态">
          <el-switch v-model="serviceForm.active" active-color="#10b981" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="serviceDialogVisible = false">取消</el-button>
        <el-button type="success" @click="saveService">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCityStore } from '@/stores/city'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const cityStore = useCityStore()

// ── 顶部统计 ──────────────────────────────────────────────
const topStats = ref([
  { icon: '🏙️', label: '已开通城市', val: 8, color: '#10b981', bg: '#f0fdf4', trend: 14 },
  { icon: '🏠', label: '机构总数', val: 1247, color: '#3b82f6', bg: '#eff6ff', trend: 8 },
  { icon: '👥', label: '活跃用户', val: 36, color: '#f59e0b', bg: '#fffbeb', trend: 22 },
  { icon: '📡', label: '服务可用率', val: '99.8%', color: '#8b5cf6', bg: '#f5f3ff', trend: 0.2 },
])

// ── 城市节点数据 ──────────────────────────────────────────
interface CityNode {
  code: string
  name: string
  flag: string
  lat: number
  lng: number
  zoom: number
  mapService: string
  institutions: number
  status: 'active' | 'inactive'
  remark: string
}

const cityNodes = ref<CityNode[]>([
  {
    code: 'beijing',
    name: '北京市',
    flag: '🏛️',
    lat: 39.9042,
    lng: 116.4074,
    zoom: 11,
    mapService:
      'https://map.geoq.cn/ArcGIS/rest/services/ChinaOnlineStreetPurplishBlue/MapServer/tile/{z}/{y}/{x}',
    institutions: 156,
    status: 'active',
    remark: '首都节点，主要运营城市',
  },
  {
    code: 'shanghai',
    name: '上海市',
    flag: '🌆',
    lat: 31.2304,
    lng: 121.4737,
    zoom: 11,
    mapService:
      'https://map.geoq.cn/ArcGIS/rest/services/ChinaOnlineStreetPurplishBlue/MapServer/tile/{z}/{y}/{x}',
    institutions: 203,
    status: 'active',
    remark: '长三角核心节点',
  },
  {
    code: 'guangzhou',
    name: '广州市',
    flag: '🌸',
    lat: 23.1291,
    lng: 113.2644,
    zoom: 11,
    mapService:
      'https://map.geoq.cn/ArcGIS/rest/services/ChinaOnlineStreetPurplishBlue/MapServer/tile/{z}/{y}/{x}',
    institutions: 178,
    status: 'active',
    remark: '粤港澳大湾区节点',
  },
  {
    code: 'shenzhen',
    name: '深圳市',
    flag: '🏗️',
    lat: 22.5431,
    lng: 114.0579,
    zoom: 11,
    mapService:
      'https://map.geoq.cn/ArcGIS/rest/services/ChinaOnlineStreetPurplishBlue/MapServer/tile/{z}/{y}/{x}',
    institutions: 134,
    status: 'active',
    remark: '科技创新示范节点',
  },
  {
    code: 'hangzhou',
    name: '杭州市',
    flag: '🌿',
    lat: 30.2741,
    lng: 120.1551,
    zoom: 11,
    mapService:
      'https://map.geoq.cn/ArcGIS/rest/services/ChinaOnlineStreetPurplishBlue/MapServer/tile/{z}/{y}/{x}',
    institutions: 98,
    status: 'active',
    remark: '数字经济先行节点',
  },
  {
    code: 'chengdu',
    name: '成都市',
    flag: '🐼',
    lat: 30.5728,
    lng: 104.0668,
    zoom: 11,
    mapService:
      'https://map.geoq.cn/ArcGIS/rest/services/ChinaOnlineStreetPurplishBlue/MapServer/tile/{z}/{y}/{x}',
    institutions: 112,
    status: 'active',
    remark: '西南区域中心节点',
  },
  {
    code: 'wuhan',
    name: '武汉市',
    flag: '🌉',
    lat: 30.5931,
    lng: 114.3055,
    zoom: 11,
    mapService:
      'https://map.geoq.cn/ArcGIS/rest/services/ChinaOnlineStreetPurplishBlue/MapServer/tile/{z}/{y}/{x}',
    institutions: 145,
    status: 'active',
    remark: '华中区域中心节点',
  },
  {
    code: 'xian',
    name: '西安市',
    flag: '🏯',
    lat: 34.3416,
    lng: 108.9398,
    zoom: 11,
    mapService:
      'https://map.geoq.cn/ArcGIS/rest/services/ChinaOnlineStreetPurplishBlue/MapServer/tile/{z}/{y}/{x}',
    institutions: 89,
    status: 'inactive',
    remark: '西北区域节点（建设中）',
  },
])

const citySearch = ref('')

const filteredCityNodes = computed(() => {
  if (!citySearch.value) return cityNodes.value
  const kw = citySearch.value.toLowerCase()
  return cityNodes.value.filter((n) => n.name.includes(kw) || n.code.includes(kw))
})

// ── 地图服务 ──────────────────────────────────────────────
interface MapService {
  id: number
  name: string
  type: string
  icon: string
  url: string
  active: boolean
  latency: number
}

const mapServices = ref<MapService[]>([
  {
    id: 1,
    name: '高德浅色底图',
    type: '高德地图',
    icon: '🗺️',
    url: 'https://webrd01.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}',
    active: true,
    latency: 45,
  },
  {
    id: 2,
    name: '高德标准底图',
    type: '高德地图',
    icon: '🗺️',
    url: 'https://webrd01.is.autonavi.com/appmaptile?style=7&x={x}&y={y}&z={z}',
    active: true,
    latency: 52,
  },
  {
    id: 3,
    name: 'OpenStreetMap',
    type: 'OpenStreetMap',
    icon: '🌍',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    active: true,
    latency: 180,
  },
  {
    id: 4,
    name: '天地图矢量',
    type: '天地图',
    icon: '🇨🇳',
    url: 'https://t{s}.tianditu.gov.cn/vec_w/wmts?SERVICE=WMTS&tk=YOUR_KEY',
    active: false,
    latency: 320,
  },
  {
    id: 5,
    name: '养老机构WMS',
    type: 'GeoServer WMS',
    icon: '📡',
    url: 'https://gis.example.com/geoserver/elderly/wms?service=WMS&version=1.1.0',
    active: true,
    latency: 88,
  },
  {
    id: 6,
    name: '行政区划边界',
    type: 'GeoServer WMS',
    icon: '📡',
    url: 'https://gis.example.com/geoserver/boundary/wms?service=WMS&version=1.1.0',
    active: true,
    latency: 95,
  },
])

// ── 系统参数 ──────────────────────────────────────────────
const sysParams = ref({
  systemName: '智慧养老资源空间评估系统',
  defaultCity: 'beijing',
  defaultZoom: 11,
  refreshInterval: 15,
})

const features = ref([
  { key: 'heatmap', label: '热力图分析', enabled: true, route: '/analysis/heatmap' },
  { key: 'blindspot', label: '盲区识别', enabled: true, route: '/analysis/blindspot' },
  { key: 'evaluation', label: 'AHP 评估', enabled: true, route: '/analysis/evaluation' },
  { key: 'siteselect', label: '选址分析', enabled: true, route: '/analysis/site-selection' },
  { key: 'feedback', label: '公众留言', enabled: true, route: '/application/feedback' },
  { key: 'apiconsole', label: 'API 调试控制台', enabled: true, route: '' }, // 新增
  { key: 'export', label: '数据导出', enabled: false, route: '' },
  { key: 'notification', label: '消息推送', enabled: false, route: '' },
  { key: 'api', label: 'Open API', enabled: false, route: '' },
])

// ── 用户权限 ──────────────────────────────────────────────
interface User {
  id: number
  username: string
  name: string
  role: string
  cities: string[]
  lastLogin: string
}

const users = ref<User[]>([
  {
    id: 1,
    username: 'admin',
    name: '系统管理员',
    role: '超级管理员',
    cities: ['全部'],
    lastLogin: '2024-01-15 14:30',
  },
  {
    id: 2,
    username: 'analyst1',
    name: '张分析师',
    role: '高级分析师',
    cities: ['北京市', '上海市', '广州市'],
    lastLogin: '2024-01-15 10:20',
  },
  {
    id: 3,
    username: 'analyst2',
    name: '李分析师',
    role: '分析师',
    cities: ['成都市', '武汉市'],
    lastLogin: '2024-01-14 16:45',
  },
  {
    id: 4,
    username: 'viewer1',
    name: '王访客',
    role: '访客',
    cities: ['北京市'],
    lastLogin: '2024-01-13 09:00',
  },
  {
    id: 5,
    username: 'ops1',
    name: '赵运维',
    role: '运维人员',
    cities: ['北京市', '上海市', '广州市', '深圳市'],
    lastLogin: '2024-01-15 08:30',
  },
])

function roleTagType(role: string): '' | 'success' | 'warning' | 'danger' | 'info' {
  const map: Record<string, '' | 'success' | 'warning' | 'danger' | 'info'> = {
    超级管理员: 'danger',
    高级分析师: 'warning',
    分析师: '',
    运维人员: 'success',
    访客: 'info',
  }
  return map[role] ?? 'info'
}

// ── 操作日志 ──────────────────────────────────────────────
const logFilter = ref('all')

const allLogs = ref([
  {
    time: '2024-01-15 14:30:25',
    user: 'admin',
    module: '城市配置',
    action: '新增城市节点',
    detail: '新增西安市节点配置',
    ip: '192.168.1.100',
    status: 'success',
  },
  {
    time: '2024-01-15 14:25:10',
    user: 'analyst1',
    module: '数据查询',
    action: '导出数据',
    detail: '导出北京市养老机构列表',
    ip: '192.168.1.105',
    status: 'success',
  },
  {
    time: '2024-01-15 14:20:05',
    user: 'analyst2',
    module: '空间分析',
    action: '热力图分析',
    detail: '成都市热力图分析，半径25px',
    ip: '192.168.1.108',
    status: 'success',
  },
  {
    time: '2024-01-15 13:55:30',
    user: 'admin',
    module: '服务配置',
    action: '测试服务',
    detail: '天地图WMS 服务连接超时',
    ip: '192.168.1.100',
    status: 'error',
  },
  {
    time: '2024-01-15 13:40:12',
    user: 'ops1',
    module: '系统参数',
    action: '修改参数',
    detail: '更新数据刷新间隔为15 分钟',
    ip: '192.168.1.110',
    status: 'success',
  },
  {
    time: '2024-01-15 11:20:08',
    user: 'viewer1',
    module: '数据查询',
    action: '查询数据',
    detail: '查询朝阳区养老机构列表',
    ip: '192.168.1.120',
    status: 'success',
  },
  {
    time: '2024-01-15 10:15:44',
    user: 'analyst1',
    module: '盲区分析',
    action: '执行分析',
    detail: '上海市1000m 缓冲区分析',
    ip: '192.168.1.105',
    status: 'success',
  },
  {
    time: '2024-01-14 17:30:00',
    user: 'admin',
    module: '用户管理',
    action: '新增用户',
    detail: '新增用户 analyst2',
    ip: '192.168.1.100',
    status: 'success',
  },
])

const filteredLogs = computed(() => {
  if (logFilter.value === 'all') return allLogs.value
  return allLogs.value.filter((l) => l.status === logFilter.value)
})

function filterLogs() {
  /* computed 自动响应 */
}

function exportLogs() {
  ElMessage.success(`已导出 ${filteredLogs.value.length} 条日志`)
}

// ── 城市节点 Dialog ───────────────────────────────────────
const cityDialogVisible = ref(false)
const editingCity = ref<CityNode | null>(null)

const cityForm = ref({
  code: '',
  name: '',
  lat: 39.9042,
  lng: 116.4074,
  zoom: 11,
  mapService: '',
  institutions: 0,
  remark: '',
})

function openCityDialog(node: CityNode | null) {
  editingCity.value = node
  if (node) {
    cityForm.value = { ...node }
  } else {
    cityForm.value = {
      code: '',
      name: '',
      lat: 39.9042,
      lng: 116.4074,
      zoom: 11,
      mapService:
        'https://map.geoq.cn/ArcGIS/rest/services/ChinaOnlineStreetPurplishBlue/MapServer/tile/{z}/{y}/{x}',
      institutions: 0,
      remark: '',
    }
  }
  cityDialogVisible.value = true
}

function saveCityNode() {
  if (!cityForm.value.name || !cityForm.value.code) {
    ElMessage.warning('城市名称和节点代码为必填项')
    return
  }

  if (editingCity.value) {
    const idx = cityNodes.value.findIndex((n) => n.code === editingCity.value!.code)
    if (idx !== -1) {
      cityNodes.value[idx] = {
        ...cityNodes.value[idx],
        ...cityForm.value,
      }
    }
    ElMessage.success('城市节点已更新')
  } else {
    cityNodes.value.push({
      ...cityForm.value,
      flag: '🏙️',
      status: 'active',
    })
    ElMessage.success('城市节点已新增')
  }

  cityDialogVisible.value = false
}

function deleteNode(node: CityNode) {
  ElMessageBox.confirm(`确认删除城市节点「${node.name}」？此操作不可恢复。`, '删除确认', {
    confirmButtonText: '确认删除',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      cityNodes.value = cityNodes.value.filter((n) => n.code !== node.code)
      ElMessage.success('节点已删除')
    })
    .catch(() => {})
}

function toggleStatus(node: CityNode) {
  node.status = node.status === 'active' ? 'inactive' : 'active'
  ElMessage.success(`${node.name} 已${node.status === 'active' ? '启用' : '停用'}`)
}

function testNode(node: CityNode) {
  ElMessage({
    message: `正在测试 ${node.name} 节点连通性...`,
    type: 'info',
    duration: 1500,
  })
  setTimeout(() => {
    ElMessage.success(`${node.name} 节点响应正常，延迟 ${Math.floor(Math.random() * 80 + 20)}ms`)
  }, 1600)
}

// ── 地图服务 Dialog ───────────────────────────────────────
const serviceDialogVisible = ref(false)
const editingService = ref<MapService | null>(null)

const serviceForm = ref({
  name: '',
  type: '高德地图',
  url: '',
  active: true,
})

function openServiceDialog(svc: MapService | null) {
  editingService.value = svc
  if (svc) {
    serviceForm.value = { name: svc.name, type: svc.type, url: svc.url, active: svc.active }
  } else {
    serviceForm.value = { name: '', type: '高德地图', url: '', active: true }
  }
  serviceDialogVisible.value = true
}

function saveService() {
  if (!serviceForm.value.name || !serviceForm.value.url) {
    ElMessage.warning('服务名称和 URL 为必填项')
    return
  }

  if (editingService.value) {
    const svc = mapServices.value.find((s) => s.id === editingService.value!.id)
    if (svc) Object.assign(svc, serviceForm.value)
    ElMessage.success('服务配置已更新')
  } else {
    mapServices.value.push({
      id: Date.now(),
      ...serviceForm.value,
      icon: '📡',
      latency: Math.floor(Math.random() * 200 + 50),
    })
    ElMessage.success('地图服务已添加')
  }

  serviceDialogVisible.value = false
}

function testService(svc: MapService) {
  ElMessage.info(`测试 ${svc.name}...`)
  setTimeout(() => {
    const ok = Math.random() > 0.2
    if (ok) {
      svc.latency = Math.floor(Math.random() * 150 + 30)
      ElMessage.success(`${svc.name} 连接正常，延迟 ${svc.latency}ms`)
    } else {
      ElMessage.error(`${svc.name} 连接超时`)
    }
  }, 1200)
}

// ── 用户 Dialog（简化） ───────────────────────────────────
function openUserDialog(user: User | null) {
  ElMessage.info(user ? `编辑用户：${user.name}` : '打开新增用户表单')
}

// ── 系统参数 ──────────────────────────────────────────────
function saveSysParams() {
  ElMessage.success('系统参数已保存')
}

function resetSysParams() {
  sysParams.value = {
    systemName: '智慧养老资源空间评估系统',
    defaultCity: 'beijing',
    defaultZoom: 11,
    refreshInterval: 15,
  }
  ElMessage.info('已重置为默认值')
}

// ── 功能跳转 ──────────────────────────────────────────────
function goToFeature(feat: { key: string; label: string; enabled: boolean; route: string }) {
  if (!feat.enabled) {
    ElMessage.warning(`${feat.label} 功能未启用`)
    return
  }

  // 特殊处理：API 调试控制台 - 提示使用悬浮按钮
  if (feat.key === 'apiconsole') {
    ElMessage.info({
      message: '请点击页面右下角的绿色悬浮按钮打开 API 调试控制台',
      duration: 3000,
    })
    return
  }

  if (!feat.route) {
    ElMessage.info(`${feat.label} 功能暂无关联页面`)
    return
  }
  router.push(feat.route)
  ElMessage.success(`正在跳转到 ${feat.label}`)
}

// ── 快速跳转到城市 ────────────────────────────────────────
function goToCityView(node: CityNode) {
  // 设置省份和城市
  cityStore.setProvince(node.name)
  cityStore.selectedCity = node.name

  // 跳转到地图浏览
  router.push('/map')
  ElMessage.success(`正在查看 ${node.name} 地图`)
}

// ── 复制文本 ──────────────────────────────────────────────
function copyText(text: string) {
  navigator.clipboard
    .writeText(text)
    .then(() => {
      ElMessage.success('已复制到剪贴板')
    })
    .catch(() => {
      ElMessage.error('复制失败')
    })
}
</script>

<style scoped>
/* ── 整体页面 ─────────────────────────────────────────────── */
.config-page {
  height: 100%;
  overflow-y: auto;
  background: #f1f5f9;
  padding: 24px;
  box-sizing: border-box;
}

.config-page::-webkit-scrollbar {
  width: 6px;
}
.config-page::-webkit-scrollbar-track {
  background: transparent;
}
.config-page::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 3px;
}

/* ── 页面顶部 ─────────────────────────────────────────────── */
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 12px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.header-icon-wrap {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #10b981, #059669);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
  flex-shrink: 0;
}

.header-icon {
  font-size: 22px;
}

.page-title {
  font-size: 20px;
  font-weight: 800;
  color: #1e293b;
  margin: 0 0 3px 0;
}

.page-subtitle {
  font-size: 12px;
  color: #94a3b8;
  margin: 0;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.sys-status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #10b981;
  font-weight: 500;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10b981;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
  }
  50% {
    box-shadow: 0 0 0 6px rgba(16, 185, 129, 0.08);
  }
}

/* ── 顶部统计卡片 ─────────────────────────────────────────── */
.stat-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-bottom: 20px;
}

.stat-card {
  background: #ffffff;
  border-radius: 14px;
  padding: 16px 18px;
  display: flex;
  align-items: center;
  gap: 14px;
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.06);
  border: 1px solid #f1f5f9;
  transition: box-shadow 0.2s ease;
}

.stat-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.stat-icon-wrap {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-icon {
  font-size: 20px;
}

.stat-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-val {
  font-size: 22px;
  font-weight: 800;
  line-height: 1.2;
}

.stat-label {
  font-size: 12px;
  color: #94a3b8;
}

.stat-trend {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 10px;
}

.stat-trend.up {
  background: #f0fdf4;
  color: #10b981;
}
.stat-trend.down {
  background: #fef2f2;
  color: #ef4444;
}

/* ── 主体超级大卡片 ───────────────────────────────────────── */
.main-card {
  background: #ffffff;
  border-radius: 20px;
  box-shadow:
    0 4px 24px rgba(0, 0, 0, 0.07),
    0 1px 6px rgba(0, 0, 0, 0.04);
  border: 1px solid #f1f5f9;
  overflow: hidden;
}

/* ── 区块 ─────────────────────────────────────────────────── */
.section {
  padding: 24px 28px;
}

.section-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, #e2e8f0 20%, #e2e8f0 80%, transparent);
  margin: 0 28px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 10px;
}

.section-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.section-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.section-dot.green {
  background: #10b981;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.15);
}
.section-dot.blue {
  background: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
}
.section-dot.orange {
  background: #f59e0b;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.15);
}
.section-dot.purple {
  background: #8b5cf6;
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.15);
}
.section-dot.gray {
  background: #94a3b8;
  box-shadow: 0 0 0 3px rgba(148, 163, 184, 0.15);
}

.section-title {
  font-size: 15px;
  font-weight: 700;
  color: #1e293b;
  margin: 0;
}

.section-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* ── 新增按钮 ─────────────────────────────────────────────── */
.add-btn {
  background: linear-gradient(135deg, #10b981, #059669) !important;
  border: none !important;
  border-radius: 10px !important;
  box-shadow: 0 3px 10px rgba(16, 185, 129, 0.3) !important;
  font-weight: 700 !important;
  transition: all 0.2s ease !important;
}

.add-btn:hover {
  transform: translateY(-1px) !important;
  box-shadow: 0 5px 16px rgba(16, 185, 129, 0.4) !important;
}

.add-btn-inner {
  display: flex;
  align-items: center;
  gap: 4px;
}

/* ── 配置表格 ─────────────────────────────────────────────── */
.config-table :deep(.el-table__header-wrapper th) {
  background: #f8fafc !important;
  color: #475569;
  font-size: 12px;
  font-weight: 700;
  border-bottom: 2px solid #e2e8f0 !important;
}

.config-table :deep(.el-table__row:hover > td) {
  background: #f0fdf4 !important;
}

.config-table :deep(.el-table__cell) {
  border-bottom: 1px solid #f8fafc !important;
}

/* 城市名称单元格 */
.city-name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.city-flag {
  font-size: 16px;
}

.city-name {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
}

/* 代码标签 */
.code-tag {
  background: #f1f5f9;
  color: #475569;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 6px;
  font-family: 'Courier New', monospace;
  border: 1px solid #e2e8f0;
}

/* 坐标文本 */
.coord-text {
  font-size: 12px;
  color: #64748b;
  font-family: monospace;
}

/* URL 单元格 */
.url-cell {
  display: flex;
  align-items: center;
  gap: 6px;
}

.url-text {
  font-size: 11px;
  color: #64748b;
  font-family: monospace;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 180px;
}

.copy-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: #94a3b8;
  font-size: 14px;
  padding: 2px 4px;
  border-radius: 4px;
  flex-shrink: 0;
  transition: all 0.15s;
}

.copy-btn:hover {
  background: #f0fdf4;
  color: #10b981;
}

/* 数量徽章 */
.num-badge {
  font-size: 13px;
  font-weight: 700;
}

.num-badge.green {
  color: #10b981;
}

/* 状态单元格 */
.status-cell {
  cursor: pointer;
}

/* ── 地图服务网格 ─────────────────────────────────────────── */
.service-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 14px;
}

.service-card {
  background: #f8fafc;
  border: 1.5px solid #e2e8f0;
  border-radius: 14px;
  padding: 14px 16px;
  transition: all 0.2s ease;
}

.service-card:hover {
  border-color: #10b981;
  background: #f0fdf4;
  box-shadow: 0 2px 10px rgba(16, 185, 129, 0.1);
}

.service-card.active {
  border-color: rgba(16, 185, 129, 0.4);
}

.svc-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.svc-type-icon {
  font-size: 18px;
}

.svc-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.svc-name {
  font-size: 13px;
  font-weight: 700;
  color: #1e293b;
}

.svc-type {
  font-size: 11px;
  color: #94a3b8;
}

.svc-url {
  font-size: 11px;
  color: #64748b;
  font-family: monospace;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 10px;
  padding: 5px 8px;
  background: rgba(0, 0, 0, 0.03);
  border-radius: 6px;
}

.svc-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.svc-latency {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 10px;
}

.svc-latency.fast {
  background: #f0fdf4;
  color: #10b981;
}
.svc-latency.medium {
  background: #fffbeb;
  color: #f59e0b;
}
.svc-latency.slow {
  background: #fef2f2;
  color: #ef4444;
}

.svc-actions {
  display: flex;
  gap: 6px;
}

.svc-btn {
  padding: 3px 10px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #ffffff;
  color: #475569;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.15s;
}

.svc-btn:hover {
  border-color: #10b981;
  color: #10b981;
  background: #f0fdf4;
}

/* ── 两列区块 ─────────────────────────────────────────────── */
.two-col-section {
  padding: 24px 28px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 28px;
}

.col-block {
  background: #f8fafc;
  border: 1px solid #f1f5f9;
  border-radius: 14px;
  padding: 18px;
}

/* 功能开关网格 */
.toggle-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.toggle-item {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 6px 10px;
  border-radius: 6px;
  transition: all 0.2s ease;
  background: rgba(248, 250, 252, 0.5);
}

.toggle-item:hover {
  background: rgba(241, 245, 249, 0.8);
}

.toggle-item.has-route {
  border: 1px solid rgba(16, 185, 129, 0.15);
}

.toggle-label {
  font-size: 12px;
  color: #475569;
  flex: 1;
}

.feature-link-btn {
  font-size: 11px;
  padding: 0 4px;
  margin-left: auto;
}

/* 表单操作按钮 */
.form-actions {
  display: flex;
  gap: 10px;
  margin-top: 4px;
}

/* 权限标签 */
.perm-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

/* ── 日志样式 ─────────────────────────────────────────────── */
.log-time {
  font-size: 12px;
  color: #64748b;
  font-family: monospace;
}

.log-user {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #334155;
}

.log-avatar {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: linear-gradient(135deg, #10b981, #34d399);
  color: white;
  font-size: 10px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ip-code {
  font-size: 11px;
  color: #64748b;
  font-family: monospace;
  background: #f1f5f9;
  padding: 1px 6px;
  border-radius: 4px;
}

.log-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 700;
}

.log-status.success {
  background: #f0fdf4;
  color: #10b981;
}

.log-status.error {
  background: #fef2f2;
  color: #ef4444;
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

/* ── Dialog 覆盖 ──────────────────────────────────────────── */
:deep(.config-dialog .el-dialog__header) {
  padding: 16px 20px 14px;
  border-bottom: 1px solid #f1f5f9;
  margin-bottom: 0;
}

:deep(.config-dialog .el-dialog__title) {
  font-size: 16px;
  font-weight: 700;
  color: #1e293b;
}

:deep(.config-dialog .el-dialog__body) {
  padding: 20px;
}

:deep(.config-dialog .el-dialog__footer) {
  padding: 14px 20px;
  border-top: 1px solid #f1f5f9;
}

/* ── 分页覆盖 ─────────────────────────────────────────────── */
:deep(.el-pagination.is-background .el-pager li.is-active) {
  background: #10b981 !important;
}
</style>

<style>
/* Config 响应式 */
@media (max-width: 1400px) {
  .stat-row {
    grid-template-columns: repeat(2, 1fr) !important;
  }
}

@media (max-width: 1100px) {
  .two-col-section {
    grid-template-columns: 1fr !important;
  }
  .service-grid {
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)) !important;
  }
}

@media (max-width: 900px) {
  .config-page {
    padding: 16px !important;
  }
  .stat-row {
    grid-template-columns: repeat(2, 1fr) !important;
    gap: 10px !important;
  }
  .stat-val {
    font-size: 18px !important;
  }
  .page-title {
    font-size: 16px !important;
  }
  .page-subtitle {
    display: none;
  }
  .section {
    padding: 16px 18px !important;
  }
  .section-divider {
    margin: 0 18px !important;
  }
  /* 表格横向滚动 */
  .config-table {
    overflow-x: auto;
  }
  .url-text {
    max-width: 120px !important;
  }
}

@media (max-width: 600px) {
  .stat-row {
    grid-template-columns: 1fr 1fr !important;
    gap: 8px !important;
  }
  .stat-card {
    padding: 12px !important;
    gap: 10px !important;
  }
  .stat-icon-wrap {
    width: 36px !important;
    height: 36px !important;
  }
  .stat-icon {
    font-size: 16px !important;
  }
  .stat-val {
    font-size: 16px !important;
  }
  .stat-trend {
    display: none;
  }
  .section-header {
    flex-direction: column !important;
    align-items: flex-start !important;
    gap: 8px !important;
  }
  .section-actions {
    width: 100%;
    justify-content: space-between;
  }
  .service-grid {
    grid-template-columns: 1fr !important;
  }
  .toggle-grid {
    grid-template-columns: 1fr 1fr !important;
  }
  /* 隐藏部分表格列 */
  .config-table :deep(.el-table__cell:nth-child(5)),
  .config-table :deep(.el-table__cell:nth-child(6)) {
    display: none;
  }
  :deep(.config-dialog .el-dialog) {
    width: 95vw !important;
    margin: 0 auto !important;
  }
}

@media (max-width: 480px) {
  .config-page {
    padding: 10px !important;
  }
  .header-icon-wrap {
    width: 38px !important;
    height: 38px !important;
  }
  .header-icon {
    font-size: 18px !important;
  }
  .sys-status {
    display: none;
  }
  .main-card {
    border-radius: 14px !important;
  }
}
</style>
