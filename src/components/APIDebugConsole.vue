<template>
  <el-dialog
    v-model="visible"
    title="API 调试控制台"
    width="90%"
    :append-to-body="true"
    class="api-console-dialog"
    @close="handleClose"
  >
    <div class="console-container">
      <!-- 顶部工具栏 -->
      <div class="console-toolbar">
        <div class="toolbar-left">
          <el-select
            v-model="filterPage"
            placeholder="筛选页面"
            size="small"
            style="width: 180px"
            clearable
          >
            <el-option label="全部页面" value="" />
            <el-option label="选址建议" value="选址建议" />
            <el-option label="养老院搜索" value="养老院搜索" />
            <el-option label="成果展示" value="成果展示" />
          </el-select>
          <el-select
            v-model="filterStatus"
            placeholder="筛选状态"
            size="small"
            style="width: 120px"
            clearable
          >
            <el-option label="全部状态" value="" />
            <el-option label="成功" value="success" />
            <el-option label="失败" value="error" />
          </el-select>
          <el-tag type="info" size="small">共 {{ filteredLogs.length }} 条日志</el-tag>
        </div>
        <div class="toolbar-right">
          <el-button size="small" @click="clearLogs">清空日志</el-button>
          <el-button size="small" type="primary" @click="exportLogs">导出日志</el-button>
        </div>
      </div>

      <!-- 日志列表 -->
      <div class="console-logs">
        <div
          v-for="log in filteredLogs"
          :key="log.id"
          class="log-item"
          :class="log.status"
          @click="selectLog(log)"
        >
          <div class="log-header">
            <span class="log-time">{{ log.timestamp }}</span>
            <el-tag
              :type="log.status === 'success' ? 'success' : 'danger'"
              size="small"
              effect="plain"
            >
              {{ log.status === 'success' ? '成功' : '失败' }}
            </el-tag>
            <el-tag type="info" size="small" effect="plain">{{ log.page }}</el-tag>
            <span class="log-api">{{ log.api }}</span>
            <span class="log-duration">{{ log.duration }}ms</span>
          </div>
          <div class="log-url">
            <span class="log-method">{{ log.method }}</span>
            <span class="log-url-text">{{ log.url }}</span>
          </div>
        </div>

        <div v-if="filteredLogs.length === 0" class="empty-logs">
          <span class="empty-icon">📭</span>
          <p>暂无 API 调用日志</p>
          <p class="empty-hint">在选址建议、养老院搜索或成果展示页面使用功能后，日志会显示在这里</p>
        </div>
      </div>

      <!-- 日志详情 -->
      <div v-if="selectedLog" class="console-detail">
        <div class="detail-header">
          <h3>日志详情</h3>
          <el-button size="small" text @click="selectedLog = null">关闭</el-button>
        </div>

        <el-tabs v-model="activeTab" class="detail-tabs">
          <el-tab-pane label="请求参数" name="params">
            <pre class="code-block">{{ JSON.stringify(selectedLog.params, null, 2) }}</pre>
          </el-tab-pane>
          <el-tab-pane label="响应数据" name="response">
            <pre class="code-block">{{ JSON.stringify(selectedLog.response, null, 2) }}</pre>
          </el-tab-pane>
          <el-tab-pane
            label="API Key 尝试"
            name="attempts"
            v-if="selectedLog.apiKeyAttempts && selectedLog.apiKeyAttempts.length > 0"
          >
            <div class="attempts-container">
              <div
                v-for="attempt in selectedLog.apiKeyAttempts"
                :key="attempt.attemptNumber"
                class="attempt-item"
                :class="attempt.status"
              >
                <div class="attempt-header">
                  <span class="attempt-number">尝试 #{{ attempt.attemptNumber }}</span>
                  <el-tag
                    :type="
                      attempt.status === 'success'
                        ? 'success'
                        : attempt.status === 'failed'
                          ? 'danger'
                          : 'info'
                    "
                    size="small"
                  >
                    {{
                      attempt.status === 'success'
                        ? '成功'
                        : attempt.status === 'failed'
                          ? '失败'
                          : '尝试中'
                    }}
                  </el-tag>
                  <span class="attempt-time">{{ attempt.timestamp }}</span>
                </div>
                <div class="attempt-body">
                  <div class="attempt-info">
                    <span class="attempt-label">API Key:</span>
                    <code class="attempt-key">{{ attempt.apiKey }}</code>
                  </div>
                  <div v-if="attempt.error" class="attempt-error">
                    <span class="attempt-label">错误:</span>
                    <span class="attempt-error-text">{{ attempt.error }}</span>
                  </div>
                </div>
              </div>
            </div>
          </el-tab-pane>
          <el-tab-pane label="完整信息" name="full">
            <div class="info-grid">
              <div class="info-item">
                <span class="info-label">时间：</span>
                <span class="info-value">{{ selectedLog.timestamp }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">页面：</span>
                <span class="info-value">{{ selectedLog.page }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">API：</span>
                <span class="info-value">{{ selectedLog.api }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">方法：</span>
                <span class="info-value">{{ selectedLog.method }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">URL：</span>
                <span class="info-value">{{ selectedLog.url }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">耗时：</span>
                <span class="info-value">{{ selectedLog.duration }}ms</span>
              </div>
              <div class="info-item">
                <span class="info-label">状态：</span>
                <el-tag
                  :type="selectedLog.status === 'success' ? 'success' : 'danger'"
                  size="small"
                >
                  {{ selectedLog.status === 'success' ? '成功' : '失败' }}
                </el-tag>
              </div>
              <div
                v-if="selectedLog.apiKeyAttempts && selectedLog.apiKeyAttempts.length > 0"
                class="info-item"
              >
                <span class="info-label">API Key 尝试次数：</span>
                <span class="info-value">{{ selectedLog.apiKeyAttempts.length }} 次</span>
              </div>
              <div v-if="selectedLog.error" class="info-item full-width">
                <span class="info-label">错误信息：</span>
                <span class="info-value error">{{ selectedLog.error }}</span>
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAPILoggerStore, type APILog } from '@/stores/apiLogger'
import { ElMessage } from 'element-plus'

const apiLogger = useAPILoggerStore()

const visible = defineModel<boolean>('visible', { default: false })

const filterPage = ref('')
const filterStatus = ref('')
const selectedLog = ref<APILog | null>(null)
const activeTab = ref('params')

const filteredLogs = computed(() => {
  let logs = apiLogger.logs

  if (filterPage.value) {
    logs = logs.filter((log) => log.page === filterPage.value)
  }

  if (filterStatus.value) {
    logs = logs.filter((log) => log.status === filterStatus.value)
  }

  return logs
})

function selectLog(log: APILog) {
  selectedLog.value = log
  activeTab.value = 'params'
}

function clearLogs() {
  apiLogger.clearLogs()
  selectedLog.value = null
  ElMessage.success('日志已清空')
}

function exportLogs() {
  const data = JSON.stringify(filteredLogs.value, null, 2)
  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `api-logs-${Date.now()}.json`
  a.click()
  URL.revokeObjectURL(url)
  ElMessage.success('日志已导出')
}

function handleClose() {
  selectedLog.value = null
}
</script>

<style scoped>
.api-console-dialog :deep(.el-dialog__body) {
  padding: 0;
  height: 70vh;
}

.console-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

/* 工具栏 */
.console-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
  background: #f9fafb;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* 日志列表 */
.console-logs {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
  background: #ffffff;
}

.log-item {
  padding: 12px 16px;
  margin-bottom: 8px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.log-item:hover {
  border-color: #3b82f6;
  background: #eff6ff;
}

.log-item.success {
  border-left: 3px solid #10b981;
}

.log-item.error {
  border-left: 3px solid #ef4444;
}

.log-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 13px;
}

.log-time {
  color: #6b7280;
  font-family: 'Consolas', monospace;
}

.log-api {
  font-weight: 600;
  color: #1f2937;
}

.log-duration {
  margin-left: auto;
  color: #6b7280;
  font-family: 'Consolas', monospace;
}

.log-url {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-family: 'Consolas', monospace;
}

.log-method {
  padding: 2px 6px;
  background: #3b82f6;
  color: #ffffff;
  border-radius: 4px;
  font-weight: 600;
}

.log-url-text {
  color: #6b7280;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.empty-logs {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: #9ca3af;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-hint {
  font-size: 12px;
  color: #d1d5db;
}

/* 日志详情 */
.console-detail {
  width: 500px;
  border-left: 1px solid #e5e7eb;
  background: #f9fafb;
  display: flex;
  flex-direction: column;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
}

.detail-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.detail-tabs {
  flex: 1;
  overflow: hidden;
}

.detail-tabs :deep(.el-tabs__content) {
  height: calc(100% - 55px);
  overflow-y: auto;
  padding: 16px 20px;
}

.code-block {
  background: #1f2937;
  color: #10b981;
  padding: 16px;
  border-radius: 8px;
  font-family: 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.6;
  overflow-x: auto;
  margin: 0;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

.info-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.info-item.full-width {
  grid-column: 1 / -1;
  flex-direction: column;
}

.info-label {
  font-weight: 600;
  color: #6b7280;
  min-width: 60px;
}

.info-value {
  color: #1f2937;
  word-break: break-all;
}

.info-value.error {
  color: #ef4444;
}

/* API Key 尝试记录 */
.attempts-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.attempt-item {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px;
  transition: all 0.2s;
}

.attempt-item.success {
  border-left: 3px solid #10b981;
  background: #f0fdf4;
}

.attempt-item.failed {
  border-left: 3px solid #ef4444;
  background: #fef2f2;
}

.attempt-item.trying {
  border-left: 3px solid #3b82f6;
  background: #eff6ff;
}

.attempt-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.attempt-number {
  font-weight: 600;
  color: #1f2937;
  font-size: 13px;
}

.attempt-time {
  margin-left: auto;
  color: #6b7280;
  font-size: 12px;
  font-family: 'Consolas', monospace;
}

.attempt-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.attempt-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.attempt-label {
  font-weight: 600;
  color: #6b7280;
  min-width: 60px;
}

.attempt-key {
  background: #1f2937;
  color: #10b981;
  padding: 2px 8px;
  border-radius: 4px;
  font-family: 'Consolas', monospace;
  font-size: 12px;
}

.attempt-error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
}

.attempt-error-text {
  color: #ef4444;
  flex: 1;
  word-break: break-word;
}
</style>
