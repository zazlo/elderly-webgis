# 百度地图 API Key 管理器 - 使用示例

## 快速开始

### 示例 1：路况查询（已集成）

在 `NursingHomeSearch.vue` 中的路况查询已经集成了自动重试功能：

```typescript
import { fetchWithApiKeyRetry } from '@/utils/baiduApiKeyManager'

// 调用路况 API - 自动处理 Key 切换
const callTrafficAPI = async (convexHull: Point[]) => {
  const vertexes = orderedHull.map((p) => `${p.lat},${p.lng}`).join(';')

  try {
    // 使用 API Key 管理器自动重试
    const data = await fetchWithApiKeyRetry((ak) => {
      return `/baidu-traffic-api/traffic/v1/polygon?vertexes=${encodeURIComponent(vertexes)}&coord_type_input=bd09ll&coord_type_output=bd09ll&road_grade=0&ak=${ak}`
    })

    console.log('路况 API 响应:', data)
    // 处理成功响应...
  } catch (error) {
    console.error('所有 API Key 都失败了:', error)
    ElMessage.error(`路况 API 请求失败：${error.message}`)
  }
}
```

### 示例 2：地点检索（已集成）

在 `SiteSelection.vue` 中的医疗设施检索：

```typescript
import { fetchWithApiKeyRetry } from '@/utils/baiduApiKeyManager'

// 医疗设施检索 - 自动处理 Key 切换
const searchMedicalFacilities = async () => {
  const params = {
    query: '医院$社区卫生服务中心$诊所',
    output: 'json',
    scope: '2',
    location: `${lat},${lng}`,
    radius: '1000',
  }

  const apiBaseUrl = '/api/baidu/place/v2/search'

  try {
    // 使用 API Key 管理器自动重试
    const data = await fetchWithApiKeyRetry((ak) => {
      const fullParams = { ...params, ak }
      const queryString = new URLSearchParams(fullParams).toString()
      return `${apiBaseUrl}?${queryString}`
    })

    console.log('检索结果:', data)
    // 处理成功响应...
  } catch (error) {
    console.error('所有 API Key 都失败了:', error)
    ElMessage.error(`地点检索失败：${error.message}`)
  }
}
```

### 示例 3：地理编码

如果你需要添加地理编码功能：

```typescript
import { fetchWithApiKeyRetry } from '@/utils/baiduApiKeyManager'

// 地理编码 - 地址转坐标
const geocodeAddress = async (address: string) => {
  try {
    const data = await fetchWithApiKeyRetry((ak) => {
      const params = new URLSearchParams({
        address: address,
        output: 'json',
        ak: ak,
      })
      return `/api/baidu/geocoding/v3/?${params.toString()}`
    })

    if (data.status === 0) {
      const location = data.result.location
      console.log('坐标:', location.lng, location.lat)
      return location
    }
  } catch (error) {
    console.error('地理编码失败:', error)
    throw error
  }
}
```

### 示例 4：逆地理编码

```typescript
import { fetchWithApiKeyRetry } from '@/utils/baiduApiKeyManager'

// 逆地理编码 - 坐标转地址
const reverseGeocode = async (lat: number, lng: number) => {
  try {
    const data = await fetchWithApiKeyRetry((ak) => {
      const params = new URLSearchParams({
        location: `${lat},${lng}`,
        output: 'json',
        ak: ak,
      })
      return `/api/baidu/reverse_geocoding/v3/?${params.toString()}`
    })

    if (data.status === 0) {
      const address = data.result.formatted_address
      console.log('地址:', address)
      return address
    }
  } catch (error) {
    console.error('逆地理编码失败:', error)
    throw error
  }
}
```

## 控制台输出示例

### 成功场景（第一个 Key 就成功）

```
[百度地图] 尝试使用 API Key: JWShhw3Y... (第 1/4 次)
[百度地图] API 调用成功
路况 API 响应: { status: 0, result: {...} }
```

### 失败重试场景（第一个 Key 失败，第二个成功）

```
[百度地图] 尝试使用 API Key: JWShhw3Y... (第 1/4 次)
[百度地图] API Key JWShhw3Y... 调用失败: Error: API 错误 (status: 2)
[百度地图] 切换到服务端 API Key: UrnUHBuk...
[百度地图] 尝试使用 API Key: UrnUHBuk... (第 2/4 次)
[百度地图] API 调用成功
路况 API 响应: { status: 0, result: {...} }
```

### 所有 Key 都失败的场景

```
[百度地图] 尝试使用 API Key: JWShhw3Y... (第 1/4 次)
[百度地图] API Key JWShhw3Y... 调用失败: Error: HTTP 403: Forbidden
[百度地图] 切换到服务端 API Key: UrnUHBuk...
[百度地图] 尝试使用 API Key: UrnUHBuk... (第 2/4 次)
[百度地图] API Key UrnUHBuk... 调用失败: Error: HTTP 403: Forbidden
[百度地图] 切换到服务端 API Key: 7vG9fhAt...
[百度地图] 尝试使用 API Key: 7vG9fhAt... (第 3/4 次)
[百度地图] API Key 7vG9fhAt... 调用失败: Error: HTTP 403: Forbidden
[百度地图] 切换到服务端 API Key: WJTZAoTh...
[百度地图] 尝试使用 API Key: WJTZAoTh... (第 4/4 次)
[百度地图] API Key WJTZAoTh... 调用失败: Error: HTTP 403: Forbidden
[百度地图] 所有服务端 API Key 都已失败
所有 API Key 都失败了: Error: 所有百度地图 API Key 都调用失败。最后错误: HTTP 403: Forbidden
```

## 监控和调试

### 查看当前状态

在浏览器控制台中运行：

```javascript
import { getApiKeyStatus } from '@/utils/baiduApiKeyManager'

// 查看当前状态
console.log(getApiKeyStatus())
```

输出：

```javascript
{
  browser: {
    total: 3,           // 总共 3 个浏览器端 Key
    current: 0,         // 当前使用第 0 个
    currentKey: 'GygNAiNb...',
    failed: 0,          // 0 个失败
    available: 3        // 3 个可用
  },
  server: {
    total: 4,           // 总共 4 个服务端 Key
    current: 1,         // 当前使用第 1 个（第 0 个失败了）
    currentKey: 'UrnUHBuk...',
    failed: 1,          // 1 个失败
    available: 3        // 3 个可用
  }
}
```

### 重置失败记录

如果你想重新尝试所有 Key（例如在一段时间后）：

```javascript
import { resetFailedKeys } from '@/utils/baiduApiKeyManager'

// 重置所有失败记录
resetFailedKeys()
console.log('已重置，所有 Key 都可以重新尝试')
```

## 常见问题

### Q1: 为什么第一次调用就失败了？

**A:** 可能的原因：

- API Key 配额已用完
- API Key 没有启用相应的服务
- IP 白名单限制
- 请求参数错误

**解决方法：**

1. 检查百度地图控制台的配额使用情况
2. 确认 Key 已启用所需的服务（Place API、路况 API 等）
3. 检查 IP 白名单设置
4. 查看控制台的详细错误信息

### Q2: 所有 Key 都失败了怎么办？

**A:**

1. 检查网络连接
2. 确认所有 Key 都有足够的配额
3. 查看百度地图服务状态
4. 检查代理配置（开发环境）
5. 查看详细的错误日志

### Q3: 如何添加更多 API Key？

**A:**

1. 在 `.env` 文件中添加新的环境变量
2. 在 `src/utils/baiduApiKeyManager.ts` 中添加到对应的数组
3. 重启开发服务器

### Q4: 浏览器端地图加载支持自动重试吗？

**A:** 目前浏览器端地图加载（`<script>` 标签加载）还不支持自动重试。这个功能计划在未来版本中添加。目前只有 Web 服务 API（fetch 请求）支持自动重试。

## 性能考虑

### 重试延迟

当前实现是立即重试下一个 Key。如果需要添加延迟，可以修改 `fetchWithApiKeyRetry` 函数：

```typescript
// 在重试前添加延迟
if (attempt < SERVER_API_KEYS.length - 1) {
  await new Promise((resolve) => setTimeout(resolve, 1000)) // 延迟 1 秒
  const hasNext = switchToNextServerKey()
  if (!hasNext) break
}
```

### 并发请求

多个并发请求会共享同一个 Key 索引。如果需要为每个请求独立管理 Key，可以考虑创建多个管理器实例。

## 总结

百度地图 API Key 自动切换管理器提供了：

✅ **透明的重试机制** - 开发者无需关心 Key 切换细节  
✅ **详细的日志输出** - 方便调试和监控  
✅ **统一的错误处理** - 简化错误处理逻辑  
✅ **灵活的配置** - 支持多个 Key 和自定义策略

使用这个管理器，你可以大大提高百度地图 API 的可用性和稳定性！
