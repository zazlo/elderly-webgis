// API 调试日志存储
import { ref } from 'vue'
import { defineStore } from 'pinia'

export interface APIKeyAttempt {
  attemptNumber: number
  apiKey: string // 部分显示的 API Key
  status: 'trying' | 'success' | 'failed'
  error?: string
  timestamp: string
}

export interface APILog {
  id: string
  timestamp: string
  page: string
  api: string
  method: string
  url: string
  params: Record<string, unknown>
  response: unknown
  status: 'success' | 'error'
  duration: number
  error?: string
  apiKeyAttempts?: APIKeyAttempt[] // API Key 尝试记录
}

export const useAPILoggerStore = defineStore('apiLogger', () => {
  const logs = ref<APILog[]>([])
  const maxLogs = 100 // 最多保存 100 条日志

  function addLog(log: Omit<APILog, 'id' | 'timestamp'>) {
    const newLog: APILog = {
      ...log,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    }

    logs.value.unshift(newLog)

    // 限制日志数量
    if (logs.value.length > maxLogs) {
      logs.value = logs.value.slice(0, maxLogs)
    }

    // 同时输出到控制台
    if (log.status === 'success') {
      console.log(`[API] ${log.page} - ${log.api}:`, {
        url: log.url,
        params: log.params,
        response: log.response,
        duration: `${log.duration}ms`,
        apiKeyAttempts: log.apiKeyAttempts,
      })
    } else {
      console.error(`[API] ${log.page} - ${log.api} 失败:`, {
        url: log.url,
        error: log.error,
        duration: `${log.duration}ms`,
        apiKeyAttempts: log.apiKeyAttempts,
      })
    }
  }

  function clearLogs() {
    logs.value = []
  }

  function getLogsByPage(page: string) {
    return logs.value.filter((log) => log.page === page)
  }

  return {
    logs,
    addLog,
    clearLogs,
    getLogsByPage,
  }
})
