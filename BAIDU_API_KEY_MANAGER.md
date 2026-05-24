# 百度地图 API Key 自动切换管理器

## 概述

为了提高百度地图 API 的可用性和稳定性，我们实现了一个 API Key 自动切换管理器。当一个 API Key 调用失败时，系统会自动尝试下一个可用的 Key，直到所有 Key 都失败才会显示错误。

## 功能特性

- ✅ **多 API Key 支持**：支持配置多个浏览器端和服务端 API Key
- ✅ **自动切换**：当一个 Key 失败时自动切换到下一个
- ✅ **失败记录**：记录已失败的 Key，避免重复尝试
- ✅ **智能重试**：自动遍历所有可用的 Key 进行重试
- ✅ **状态监控**：提供 API Key 使用状态查询功能
- ✅ **错误处理**：统一的错误处理和日志记录

## API Key 配置

### 环境变量配置

在 `.env` 和 `.env.production` 文件中配置多个 API Key：

```env
# 浏览器端 API Keys（用于地图显示）
VITE_BAIDU_MAP_AK=GygNAiNbJmEsxoSBifTzHxWtQnFZWUmK
VITE_BAIDU_MAP_AK_2=esMKCmUEXPph17fVvA9QLcFYC6zh56j1
VITE_BAIDU_MAP_AK_3=dbBlAunY3qR2ZskeOgWmWiq5lSfHT4sD

# 服务端 API Keys（用于 Web 服务接口）
VITE_BAIDU_WEBAPI_AK=JWShhw3Y9gXEpP7pep2RPXVSWCAEuifq
VITE_BAIDU_WEBAPI_AK_2=UrnUHBukXr5gMZvfYKBp3WnOGKIWEdkN
VITE_BAIDU_WEBAPI_AK_3=7vG9fhAtsFIJfDpWETYfscTrs8VOYcjv
VITE_BAIDU_WEBAPI_AK_4=WJTZAoThrJSbcQVgAmXumEZGAmY3LTOK
```

### 代码中的配置

API Key 在 `src/utils/baiduApiKeyManager.ts` 中集中管理：

```typescript
// 浏览器端 API Keys
const BROWSER_API_KEYS = [
  'GygNAiNbJmEsxoSBifTzHxWtQnFZWUmK',
  'esMKCmUEXPph17fVvA9QLcFYC6zh56j1',
  'dbBlAunY3qR2ZskeOgWmWiq5lSfHT4sD',
]

// 服务端 API Keys
const SERVER_API_KEYS = [
  'JWShhw3Y9gXEpP7pep2RPXVSWCAEuifq',
  'UrnUHBukXr5gMZvfYKBp3WnOGKIWEdkN',
  '7vG9fhAtsFIJfDpWETYfscTrs8VOYcjv',
  'WJTZAoThrJSbcQVgAmXumEZGAmY3LTOK',
]
```

## 使用方法

### 1. 基本用法 - 自动重试

使用 `fetchWithApiKeyRetry` 函数进行 API 调用，它会自动处理 Key 切换和重试：

```typescript
import { fetchWithApiKeyRetry } from '@/utils/baiduApiKeyManager'

// 调用百度地图 API
const data = await fetchWithApiKeyRetry((ak) => {
  return `/baidu-traffic-api/traffic/v1/polygon?vertexes=${vertexes}&ak=${ak}`
})
```

### 2. 获取当前 API Key

```typescript
import { getCurrentServerApiKey, getCurrentBrowserApiKey } from '@/utils/baiduApiKeyManager'

// 获取当前服务端 API Key
const serverKey = getCurrentServerApiKey()

// 获取当前浏览器端 API Key
const browserKey = getCurrentBrowserApiKey()
```

### 3. 手动切换 API Key

```typescript
import { switchToNextServerKey, switchToNextBrowserKey } from '@/utils/baiduApiKeyManager'

// 切换到下一个服务端 Key
const hasNext = switchToNextServerKey()
if (!hasNext) {
  console.error('所有服务端 API Key 都已失败')
}

// 切换到下一个浏览器端 Key
const hasNextBrowser = switchToNextBrowserKey()
```

### 4. 重置失败记录

```typescript
import { resetFailedKeys } from '@/utils/baiduApiKeyManager'

// 重置所有失败记录（例如在一段时间后重试）
resetFailedKeys()
```

### 5. 查询 API Key 状态

```typescript
import { getApiKeyStatus } from '@/utils/baiduApiKeyManager'

const status = getApiKeyStatus()
console.log('API Key 状态:', status)
// 输出示例：
// {
//   browser: {
//     total: 3,
//     current: 0,
//     currentKey: 'GygNAiNb...',
//     failed: 0,
//     available: 3
//   },
//   server: {
//     total: 4,
//     current: 0,
//     currentKey: 'JWShhw3Y...',
//     failed: 0,
//     available: 4
//   }
// }
```

## 工作原理

### 自动重试流程

1. **初始调用**：使用当前索引的 API Key 发起请求
2. **错误检测**：检查 HTTP 状态码和百度 API 的 status 字段
3. **Key 切换**：如果失败，将当前 Key 标记为失败，切换到下一个未失败的 Key
4. **重试循环**：重复步骤 1-3，直到成功或所有 Key 都失败
5. **错误抛出**：如果所有 Key 都失败，抛出包含最后错误信息的异常

### 失败判断标准

以下情况会被判定为 API 调用失败：

- HTTP 响应状态码不是 200
- 响应 JSON 中的 `status` 字段不等于 0
- 网络请求异常（fetch 抛出错误）

### 日志输出

管理器会在控制台输出详细的日志信息：

```
[百度地图] 尝试使用 API Key: JWShhw3Y... (第 1/4 次)
[百度地图] API 调用成功
```

或者在失败时：

```
[百度地图] 尝试使用 API Key: JWShhw3Y... (第 1/4 次)
[百度地图] API Key JWShhw3Y... 调用失败: API 错误 (status: 2)
[百度地图] 切换到服务端 API Key: UrnUHBuk...
[百度地图] 尝试使用 API Key: UrnUHBuk... (第 2/4 次)
[百度地图] API 调用成功
```

## 已集成的功能

以下功能已经集成了 API Key 自动切换：

### 1. 养老院搜索 (NursingHomeSearch.vue)

- ✅ 多边形路况查询 (`callTrafficAPI`)
- ✅ 矩形范围路况查询 (`callTrafficBoundsAPI`)

### 2. 选址分析 (SiteSelection.vue)

- ✅ 医疗设施检索（圆形和矩形区域）

## 错误处理

### 单个 Key 失败

当单个 API Key 失败时，系统会自动切换到下一个 Key，用户不会感知到错误。

### 所有 Key 失败

当所有 API Key 都失败时，会抛出错误并显示用户友好的提示：

```typescript
try {
  const data = await fetchWithApiKeyRetry(...)
} catch (error) {
  ElMessage.error(`路况 API 请求失败：${error.message}`)
}
```

错误消息示例：

```
所有百度地图 API Key 都调用失败。最后错误: API 错误 (status: 2)
```

## 最佳实践

### 1. API Key 申请

- 为每个 Key 申请足够的配额
- 确保所有 Key 都启用了相同的服务（Place API、路况 API 等）
- 定期检查 Key 的使用情况和配额

### 2. 错误监控

- 监控控制台日志，了解 Key 切换频率
- 如果频繁切换，可能需要增加配额或添加更多 Key
- 定期使用 `getApiKeyStatus()` 检查 Key 状态

### 3. 配额管理

- 合理分配多个 Key 的使用
- 考虑在不同时间段重置失败记录
- 为高峰期准备更多备用 Key

### 4. 安全性

- 不要在客户端代码中硬编码 API Key（已在管理器中集中管理）
- 生产环境建议使用后端代理，避免暴露 Key
- 定期轮换 API Key

## 未来改进

- [ ] 支持从环境变量动态加载 API Key 列表
- [ ] 添加 Key 使用统计和配额监控
- [ ] 实现基于时间的失败记录自动重置
- [ ] 支持 Key 优先级和权重配置
- [ ] 添加 Key 健康检查功能
- [ ] 支持浏览器端地图加载的自动重试

## 相关文件

- `src/utils/baiduApiKeyManager.ts` - API Key 管理器核心代码
- `src/views/application/NursingHomeSearch.vue` - 养老院搜索（已集成）
- `src/views/analysis/SiteSelection.vue` - 选址分析（已集成）
- `.env` - 开发环境配置
- `.env.production` - 生产环境配置

## 技术支持

如有问题或建议，请查看：

- [百度地图开放平台](https://lbsyun.baidu.com/)
- [API 配额说明](https://lbsyun.baidu.com/index.php?title=webapi/guide/quota)
- [错误码对照表](https://lbsyun.baidu.com/index.php?title=webapi/guide/webservice-geocoding)
