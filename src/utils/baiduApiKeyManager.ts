/**
 * 百度地图 API Key 管理器
 * 支持多个 API Key 自动切换，当一个 Key 失败时自动尝试下一个
 */

/**
 * API Key 尝试记录
 */
export interface ApiKeyAttempt {
  attemptNumber: number
  apiKey: string // 部分显示的 API Key
  status: 'trying' | 'success' | 'failed'
  error?: string
  timestamp: string
}

/**
 * API 调用结果（包含尝试记录）
 */
export interface ApiCallResult<T = any> {
  data: T
  attempts: ApiKeyAttempt[]
}

// 浏览器端 API Keys（用于地图显示）
const BROWSER_API_KEYS = [
  'GygNAiNbJmEsxoSBifTzHxWtQnFZWUmK',
  'esMKCmUEXPph17fVvA9QLcFYC6zh56j1',
  'dbBlAunY3qR2ZskeOgWmWiq5lSfHT4sD',
]

// 服务端 API Keys（用于 Web 服务接口）
const SERVER_API_KEYS = [
  'JWShhw3Y9gXEpP7pep2RPXVSWCAEuifq',
  'UrnUHBukXr5gMZvfYKBp3WnOGKIWEdkN',
  '7vG9fhAtsFIJfDpWETYfscTrs8VOYcjv',
  'WJTZAoThrJSbcQVgAmXumEZGAmY3LTOK',
]

// 当前使用的 Key 索引
let currentBrowserKeyIndex = 0
let currentServerKeyIndex = 0

// 失败的 Key 记录（用于避免重复尝试已知失败的 Key）
const failedBrowserKeys = new Set<string>()
const failedServerKeys = new Set<string>()

/**
 * 获取当前浏览器端 API Key
 */
export function getCurrentBrowserApiKey(): string {
  return BROWSER_API_KEYS[currentBrowserKeyIndex]
}

/**
 * 获取当前服务端 API Key
 */
export function getCurrentServerApiKey(): string {
  return SERVER_API_KEYS[currentServerKeyIndex]
}

/**
 * 切换到下一个浏览器端 API Key
 * @returns 是否还有可用的 Key
 */
export function switchToNextBrowserKey(): boolean {
  const currentKey = BROWSER_API_KEYS[currentBrowserKeyIndex]
  failedBrowserKeys.add(currentKey)

  // 尝试找到下一个未失败的 Key
  for (let i = 0; i < BROWSER_API_KEYS.length; i++) {
    currentBrowserKeyIndex = (currentBrowserKeyIndex + 1) % BROWSER_API_KEYS.length
    const nextKey = BROWSER_API_KEYS[currentBrowserKeyIndex]
    if (!failedBrowserKeys.has(nextKey)) {
      console.log(`[百度地图] 切换到浏览器端 API Key: ${nextKey.substring(0, 8)}...`)
      return true
    }
  }

  // 所有 Key 都失败了
  console.error('[百度地图] 所有浏览器端 API Key 都已失败')
  return false
}

/**
 * 切换到下一个服务端 API Key
 * @returns 是否还有可用的 Key
 */
export function switchToNextServerKey(): boolean {
  const currentKey = SERVER_API_KEYS[currentServerKeyIndex]
  failedServerKeys.add(currentKey)

  // 尝试找到下一个未失败的 Key
  for (let i = 0; i < SERVER_API_KEYS.length; i++) {
    currentServerKeyIndex = (currentServerKeyIndex + 1) % SERVER_API_KEYS.length
    const nextKey = SERVER_API_KEYS[currentServerKeyIndex]
    if (!failedServerKeys.has(nextKey)) {
      console.log(`[百度地图] 切换到服务端 API Key: ${nextKey.substring(0, 8)}...`)
      return true
    }
  }

  // 所有 Key 都失败了
  console.error('[百度地图] 所有服务端 API Key 都已失败')
  return false
}

/**
 * 重置失败记录（例如在一段时间后重试）
 */
export function resetFailedKeys() {
  failedBrowserKeys.clear()
  failedServerKeys.clear()
  currentBrowserKeyIndex = 0
  currentServerKeyIndex = 0
  console.log('[百度地图] 已重置 API Key 失败记录')
}

/**
 * 使用自动重试机制调用百度 Web 服务 API
 * @param urlTemplate URL 模板函数，接收 API Key 作为参数
 * @param options 请求选项
 * @returns API 响应数据和尝试记录
 */
export async function fetchWithApiKeyRetry<T = any>(
  urlTemplate: (ak: string) => string,
  options?: RequestInit,
): Promise<ApiCallResult<T>> {
  let lastError: Error | null = null
  const attempts: ApiKeyAttempt[] = []

  // 尝试所有可用的服务端 API Key
  for (let attempt = 0; attempt < SERVER_API_KEYS.length; attempt++) {
    const ak = getCurrentServerApiKey()
    const url = urlTemplate(ak)
    const attemptNumber = attempt + 1
    const timestamp = new Date().toLocaleString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    })

    // 记录尝试开始
    attempts.push({
      attemptNumber,
      apiKey: ak.substring(0, 8) + '...',
      status: 'trying',
      timestamp,
    })

    try {
      console.log(
        `[百度地图] 尝试使用 API Key: ${ak.substring(0, 8)}... (第 ${attemptNumber}/${SERVER_API_KEYS.length} 次)`,
      )

      const response = await fetch(url, options)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()

      // 检查百度 API 的错误响应
      if (data.status !== undefined && data.status !== 0) {
        const errorMsg = data.message || data.msg || `API 错误 (status: ${data.status})`
        throw new Error(errorMsg)
      }

      // 成功，更新最后一次尝试的状态
      attempts[attempts.length - 1].status = 'success'
      console.log(`[百度地图] API 调用成功`)

      return {
        data,
        attempts,
      }
    } catch (error) {
      lastError = error as Error

      // 更新最后一次尝试的状态
      attempts[attempts.length - 1].status = 'failed'
      attempts[attempts.length - 1].error = lastError.message

      console.warn(`[百度地图] API Key ${ak.substring(0, 8)}... 调用失败:`, error)

      // 如果还有其他 Key 可以尝试，切换到下一个
      if (attempt < SERVER_API_KEYS.length - 1) {
        const hasNext = switchToNextServerKey()
        if (!hasNext) {
          break
        }
      }
    }
  }

  // 所有 Key 都失败了
  throw new Error(`所有百度地图 API Key 都调用失败。最后错误: ${lastError?.message || '未知错误'}`)
}

/**
 * 获取所有 API Key 的状态信息
 */
export function getApiKeyStatus() {
  return {
    browser: {
      total: BROWSER_API_KEYS.length,
      current: currentBrowserKeyIndex,
      currentKey: getCurrentBrowserApiKey().substring(0, 8) + '...',
      failed: failedBrowserKeys.size,
      available: BROWSER_API_KEYS.length - failedBrowserKeys.size,
    },
    server: {
      total: SERVER_API_KEYS.length,
      current: currentServerKeyIndex,
      currentKey: getCurrentServerApiKey().substring(0, 8) + '...',
      failed: failedServerKeys.size,
      available: SERVER_API_KEYS.length - failedServerKeys.size,
    },
  }
}
