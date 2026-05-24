<template>
  <div class="debug-page">
    <div class="debug-header">
      <h2>📊 数据解析调试面板</h2>
      <div class="header-actions">
        <el-button type="primary" :loading="loading" @click="runDebug">
          🔄 重新加载数据
        </el-button>
        <el-button @click="clearLog">清空日志</el-button>
      </div>
    </div>

    <!-- 加载状态 -->
    <el-alert
      v-if="error"
      :title="error"
      type="error"
      :closable="false"
      style="margin-bottom:16px"
    />

    <!-- 总览卡片 -->
    <el-row :gutter="16" style="margin-bottom:16px">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-num" style="color:#10b981">{{ instCount }}</div>
          <div class="stat-label">机构养老记录</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-num" style="color:#3b82f6">{{ commCount }}</div>
          <div class="stat-label">社区养老记录</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-num" style="color:#f59e0b">{{ validCoordCount }}</div>
          <div class="stat-label">有效坐标点</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-num" style="color:#8b5cf6">{{ provinceCount }}</div>
          <div class="stat-label">覆盖省份数</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 主体 Tabs -->
    <el-tabs v-model="activeTab" type="border-card">

      <!-- Tab 1: 机构数据预览 -->
      <el-tab-pane label="🏠 机构数据（前20条）" name="inst">
        <div v-if="instSample.length === 0" class="empty-tip">暂无数据，请点击"重新加载"</div>
        <el-table v-else :data="instSample" size="small" border max-height="500">
          <el-table-column prop="name"          label="机构名称"   min-width="160" />
          <el-table-column prop="province"      label="省份"       width="80" />
          <el-table-column prop="city"          label="城市"       width="90" />
          <el-table-column prop="adminDistrict" label="行政区"     width="90" />
          <el-table-column label="坐标"         width="160">
            <template #default="{ row }">
              <span :class="row.lat && row.lng ? 'coord-ok' : 'coord-bad'">
                {{ row.lat ? `${row.lat.toFixed(4)}, ${row.lng.toFixed(4)}` : '❌ 无效' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="bedsCount"     label="床位数"     width="70" align="center" />
          <el-table-column label="标签"         min-width="120">
            <template #default="{ row }">
              <el-tag v-for="t in row.tagList" :key="t" size="small" style="margin:1px">{{ t }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="coordRaw"      label="原始坐标"   width="160" />
        </el-table>
      </el-tab-pane>

      <!-- Tab 2: 社区数据预览 -->
      <el-tab-pane label="🏘️ 社区数据（前20条）" name="comm">
        <div v-if="commSample.length === 0" class="empty-tip">暂无数据，请点击"重新加载"</div>
        <el-table v-else :data="commSample" size="small" border max-height="500">
          <el-table-column prop="name"         label="机构名称"   min-width="160" />
          <el-table-column prop="province"     label="省份"       width="80" />
          <el-table-column prop="city"         label="城市"       width="90" />
          <el-table-column label="坐标"        width="160">
            <template #default="{ row }">
              <span :class="row.lat && row.lng ? 'coord-ok' : 'coord-bad'">
                {{ row.lat ? `${row.lat.toFixed(4)}, ${row.lng.toFixed(4)}` : '❌ 无效' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="serviceHours" label="服务时间"   width="120" />
          <el-table-column prop="serviceScope" label="服务范围"   min-width="120" />
          <el-table-column label="标签"        min-width="120">
            <template #default="{ row }">
              <el-tag v-for="t in row.tagList" :key="t" size="small" style="margin:1px">{{ t }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="coordRaw"     label="原始坐标"   width="160" />
        </el-table>
      </el-tab-pane>

      <!-- Tab 3: 字段列名检测 -->
      <el-tab-pane label="🔑 字段列名检测" name="fields">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-card>
              <template #header><b>机构数据 Excel 列名</b></template>
              <div v-if="instColumns.length === 0" class="empty-tip">未加载</div>
              <div v-else>
                <el-tag
                  v-for="col in instColumns"
                  :key="col"
                  size="small"
                  :type="isKeyColumn(col, 'inst') ? 'success' : 'info'"
                  style="margin:3px"
                >{{ col }}</el-tag>
              </div>
            </el-card>
          </el-col>
          <el-col :span="12">
            <el-card>
              <template #header><b>社区数据 Excel 列名</b></template>
              <div v-if="commColumns.length === 0" class="empty-tip">未加载</div>
              <div v-else>
                <el-tag
                  v-for="col in commColumns"
                  :key="col"
                  size="small"
                  :type="isKeyColumn(col, 'comm') ? 'success' : 'info'"
                  style="margin:3px"
                >{{ col }}</el-tag>
              </div>
            </el-card>
          </el-col>
        </el-row>

        <!-- 字段映射诊断 -->
        <el-card style="margin-top:16px">
          <template #header><b>字段映射诊断（绿色=已识别，红色=未识别）</b></template>
          <el-table :data="fieldDiag" size="small" border>
            <el-table-column prop="field"    label="期望字段"   width="140" />
            <el-table-column prop="aliases"  label="匹配别名"   min-width="200" />
            <el-table-column prop="instHit"  label="机构数据"   width="100" align="center">
              <template #default="{ row }">
                <span :class="row.instHit ? 'hit-ok' : 'hit-bad'">
                  {{ row.instHit ? `✓ ${row.instHit}` : '✗ 未找到' }}
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="commHit"  label="社区数据"   width="100" align="center">
              <template #default="{ row }">
                <span v-if="row.commRequired !== false" :class="row.commHit ? 'hit-ok' : 'hit-bad'">
                  {{ row.commHit ? `✓ ${row.commHit}` : '✗ 未找到' }}
                </span>
                <span v-else class="hit-na">N/A</span>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>

      <!-- Tab 4: 地区统计 -->
      <el-tab-pane label="🗺️ 地区统计" name="region">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-card>
              <template #header><b>省份分布（Top 20）</b></template>
              <el-table :data="provinceStats" size="small" max-height="400">
                <el-table-column prop="name"  label="省份"   />
                <el-table-column prop="inst"  label="机构数" width="80" align="center" />
                <el-table-column prop="comm"  label="社区数" width="80" align="center" />
                <el-table-column prop="total" label="合计"   width="80" align="center">
                  <template #default="{ row }">
                    <b style="color:#10b981">{{ row.total }}</b>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </el-col>
          <el-col :span="12">
            <el-card>
              <template #header><b>坐标有效性统计</b></template>
              <div class="coord-stats">
                <div class="coord-stat-row">
                  <span>机构数据有效坐标</span>
                  <span class="coord-ok">{{ instValidCoord }} / {{ instCount }}</span>
                </div>
                <div class="coord-stat-row">
                  <span>社区数据有效坐标</span>
                  <span class="coord-ok">{{ commValidCoord }} / {{ commCount }}</span>
                </div>
                <div class="coord-stat-row">
                  <span>坐标无效/缺失</span>
                  <span class="coord-bad">{{ (instCount + commCount) - validCoordCount }}</span>
                </div>
              </div>

              <el-divider />

              <b>无效坐标样本（前5条）：</b>
              <div v-for="r in invalidCoordSample" :key="r.id" class="invalid-sample">
                <span>{{ r.name }}</span>
                <code>{{ r.coordRaw || '（空）' }}</code>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </el-tab-pane>

      <!-- Tab 5: 原始日志 -->
      <el-tab-pane label="📋 调试日志" name="log">
        <div class="log-box">
          <div
            v-for="(entry, i) in logs"
            :key="i"
            class="log-entry"
            :class="entry.level"
          >
            <span class="log-time">{{ entry.time }}</span>
            <span class="log-msg">{{ entry.msg }}</span>
          </div>
          <div v-if="logs.length === 0" class="empty-tip">暂无日志</div>
        </div>
      </el-tab-pane>

    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { loadExcelSheet, parseInstitutions, parseCommunities } from '@/utils/dataParser'
import type { InstitutionRecord, CommunityRecord } from '@/types/data'

// ── 状态 ──────────────────────────────────────────────────
const loading = ref(false)
const error   = ref('')
const activeTab = ref('inst')

const instData = ref<InstitutionRecord[]>([])
const commData = ref<CommunityRecord[]>([])
const instRawColumns = ref<string[]>([])
const commRawColumns = ref<string[]>([])
const instRawRows = ref<Record<string, unknown>[]>([])
const commRawRows = ref<Record<string, unknown>[]>([])

// ── 日志 ──────────────────────────────────────────────────
interface LogEntry { time: string; level: 'info' | 'warn' | 'error'; msg: string }
const logs = ref<LogEntry[]>([])

function log(level: LogEntry['level'], msg: string) {
  const time = new Date().toLocaleTimeString('zh-CN')
  logs.value.unshift({ time, level, msg })
  console[level](`[DataDebug] ${msg}`)
}

function clearLog() { logs.value = [] }

// ── 计算属性 ──────────────────────────────────────────────
const instCount      = computed(() => instData.value.length)
const commCount      = computed(() => commData.value.length)
const instValidCoord = computed(() => instData.value.filter(r => r.lat !== 0 && r.lng !== 0).length)
const commValidCoord = computed(() => commData.value.filter(r => r.lat !== 0 && r.lng !== 0).length)
const validCoordCount = computed(() => instValidCoord.value + commValidCoord.value)
const provinceCount  = computed(() => {
  const set = new Set([
    ...instData.value.map(r => r.province),
    ...commData.value.map(r => r.province),
  ].filter(Boolean))
  return set.size
})

const instSample = computed(() => instData.value.slice(0, 20))
const commSample = computed(() => commData.value.slice(0, 20))
const instColumns = computed(() => instRawColumns.value)
const commColumns = computed(() => commRawColumns.value)

// ── 省份统计 ──────────────────────────────────────────────
const provinceStats = computed(() => {
  const map = new Map<string, { inst: number; comm: number }>()
  for (const r of instData.value) {
    const p = r.province || '未知'
    if (!map.has(p)) map.set(p, { inst: 0, comm: 0 })
    map.get(p)!.inst++
  }
  for (const r of commData.value) {
    const p = r.province || '未知'
    if (!map.has(p)) map.set(p, { inst: 0, comm: 0 })
    map.get(p)!.comm++
  }
  return [...map.entries()]
    .map(([name, v]) => ({ name, ...v, total: v.inst + v.comm }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 20)
})

// ── 无效坐标样本 ──────────────────────────────────────────
const invalidCoordSample = computed(() => {
  const all = [
    ...instData.value.filter(r => r.lat === 0 || r.lng === 0),
    ...commData.value.filter(r => r.lat === 0 || r.lng === 0),
  ]
  return all.slice(0, 5)
})

// ── 字段映射诊断 ──────────────────────────────────────────
const FIELD_DEFS = [
  { field: '机构名称', aliases: ['机构名称', '名称', 'name', 'title'], commRequired: true },
  { field: '省份',     aliases: ['省份', '省', 'province'],             commRequired: true },
  { field: '地级市',   aliases: ['地级市', '城市', '市', 'city'],       commRequired: true },
  { field: '坐标',     aliases: ['坐标', 'coordinate', '经纬度'],       commRequired: true },
  { field: '地址',     aliases: ['地址', 'address'],                    commRequired: true },
  { field: '标签',     aliases: ['标签', 'tags', '类型'],               commRequired: true },
  { field: '行政区',   aliases: ['行政区', '行政区划', 'district'],     commRequired: false },
  { field: '床位信息', aliases: ['床位信息', '床位', 'beds'],           commRequired: false },
  { field: '服务内容', aliases: ['服务内容', '服务', 'services'],       commRequired: false },
  { field: '服务时间', aliases: ['服务时间', '营业时间'],               commRequired: true },
  { field: '服务范围', aliases: ['服务范围', 'service_scope'],          commRequired: true },
]

function findColumn(columns: string[], aliases: string[]): string {
  for (const alias of aliases) {
    const found = columns.find(c => c.trim().toLowerCase() === alias.toLowerCase())
    if (found) return found
  }
  return ''
}

const fieldDiag = computed(() =>
  FIELD_DEFS.map(def => ({
    field:        def.field,
    aliases:      def.aliases.join(' / '),
    instHit:      findColumn(instColumns.value, def.aliases),
    commHit:      findColumn(commColumns.value, def.aliases),
    commRequired: def.commRequired,
  }))
)

function isKeyColumn(col: string, type: 'inst' | 'comm'): boolean {
  return FIELD_DEFS.some(def =>
    def.aliases.some(a => a.toLowerCase() === col.trim().toLowerCase())
  )
}

// ── 主加载函数 ────────────────────────────────────────────
async function runDebug() {
  loading.value = true
  error.value   = ''
  logs.value    = []

  try {
    log('info', '开始加载机构养老服务数据...')
    const instRows = await loadExcelSheet('机构养老服务.xlsx')
    log('info', `机构原始行数：${instRows.length}`)

    if (instRows.length > 0) {
      instRawColumns.value = Object.keys(instRows[0])
      log('info', `机构列名（${instRawColumns.value.length}列）：${instRawColumns.value.join('、')}`)
      instRawRows.value = instRows
    } else {
      log('warn', '机构数据为空，请检查文件名和路径')
    }

    log('info', '开始加载社区养老服务数据...')
    const commRows = await loadExcelSheet('社区养老服务.xlsx')
    log('info', `社区原始行数：${commRows.length}`)

    if (commRows.length > 0) {
      commRawColumns.value = Object.keys(commRows[0])
      log('info', `社区列名（${commRawColumns.value.length}列）：${commRawColumns.value.join('、')}`)
      commRawRows.value = commRows
    } else {
      log('warn', '社区数据为空，请检查文件名和路径')
    }

    log('info', '开始解析机构数据...')
    instData.value = parseInstitutions(instRows)
    log('info', `机构解析完成：${instData.value.length} 条有效记录`)

    log('info', '开始解析社区数据...')
    commData.value = parseCommunities(commRows)
    log('info', `社区解析完成：${commData.value.length} 条有效记录`)

    // 坐标诊断
    const instBadCoord = instData.value.filter(r => r.lat === 0 || r.lng === 0)
    const commBadCoord = commData.value.filter(r => r.lat === 0 || r.lng === 0)
    if (instBadCoord.length > 0) {
      log('warn', `机构数据中有 ${instBadCoord.length} 条坐标无效，示例：${instBadCoord[0]?.coordRaw || '空'}`)
    }
    if (commBadCoord.length > 0) {
      log('warn', `社区数据中有 ${commBadCoord.length} 条坐标无效，示例：${commBadCoord[0]?.coordRaw || '空'}`)
    }

    // 省份诊断
    const emptyProvInst = instData.value.filter(r => !r.province).length
    const emptyCityInst = instData.value.filter(r => !r.city).length
    if (emptyProvInst > 0) log('warn', `机构数据中有 ${emptyProvInst} 条省份为空`)
    if (emptyCityInst > 0) log('warn', `机构数据中有 ${emptyCityInst} 条城市为空`)

    log('info', `✅ 调试完成！总计 ${instData.value.length + commData.value.length} 条有效记录，${validCoordCount.value} 个有效坐标`)

  } catch (err) {
    const msg = String(err)
    error.value = msg
    log('error', `加载失败：${msg}`)
  } finally {
    loading.value = false
  }
}

onMounted(() => runDebug())
</script>

<style scoped>
.debug-page {
  padding: 20px;
  height: 100%;
  overflow-y: auto;
  background: #f8fafc;
}

.debug-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.debug-header h2 {
  font-size: 20px;
  font-weight: 700;
  color: #1e293b;
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.stat-card {
  text-align: center;
  padding: 8px;
}

.stat-num {
  font-size: 32px;
  font-weight: 800;
  line-height: 1.2;
}

.stat-label {
  font-size: 13px;
  color: #64748b;
  margin-top: 4px;
}

.coord-ok  { color: #10b981; font-weight: 600; }
.coord-bad { color: #ef4444; font-weight: 600; }
.hit-ok    { color: #10b981; font-weight: 600; }
.hit-bad   { color: #ef4444; font-weight: 600; }
.hit-na    { color: #94a3b8; }

.empty-tip {
  color: #94a3b8;
  text-align: center;
  padding: 40px;
  font-size: 14px;
}

.coord-stats {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.coord-stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 14px;
  padding: 6px 0;
  border-bottom: 1px solid #f1f5f9;
}

.invalid-sample {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
  font-size: 12px;
  border-bottom: 1px solid #f8fafc;
}

.invalid-sample code {
  background: #f1f5f9;
  padding: 2px 6px;
  border-radius: 4px;
  color: #ef4444;
  font-size: 11px;
}

.log-box {
  background: #1e293b;
  border-radius: 8px;
  padding: 12px;
  max-height: 400px;
  overflow-y: auto;
  font-family: monospace;
}

.log-entry {
  display: flex;
  gap: 10px;
  padding: 3px 0;
  font-size: 12px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
}

.log-entry.info  { color: #a7f3d0; }
.log-entry.warn  { color: #fde68a; }
.log-entry.error { color: #fca5a5; }

.log-time {
  color: #64748b;
  flex-shrink: 0;
  width: 80px;
}

.log-msg { flex: 1; word-break: break-all; }
</style>
