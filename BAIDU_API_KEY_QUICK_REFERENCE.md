# 百度地图 API Key 管理器 - 快速参考

## 🚀 快速开始

### 1. 导入管理器

```typescript
import { fetchWithApiKeyRetry } from '@/utils/baiduApiKeyManager'
```

### 2. 调用 API

```typescript
const data = await fetchWithApiKeyRetry((ak) => {
  return `/api-endpoint?param=value&ak=${ak}`
})
```

## 📦 可用的 API Keys

### 浏览器端（3个）

```
GygNAiNbJmEsxoSBifTzHxWtQnFZWUmK
esMKCmUEXPph17fVvA9QLcFYC6zh56j1
dbBlAunY3qR2ZskeOgWmWiq5lSfHT4sD
```

### 服务端（4个）

```
JWShhw3Y9gXEpP7pep2RPXVSWCAEuifq
UrnUHBukXr5gMZvfYKBp3WnOGKIWEdkN
7vG9fhAtsFIJfDpWETYfscTrs8VOYcjv
WJTZAoThrJSbcQVgAmXumEZGAmY3LTOK
```

## 🔧 常用函数

| 函数                          | 用途                     | 返回值        |
| ----------------------------- | ------------------------ | ------------- |
| `fetchWithApiKeyRetry(urlFn)` | 自动重试的 API 调用      | Promise<data> |
| `getCurrentServerApiKey()`    | 获取当前服务端 Key       | string        |
| `getCurrentBrowserApiKey()`   | 获取当前浏览器端 Key     | string        |
| `switchToNextServerKey()`     | 切换到下一个服务端 Key   | boolean       |
| `switchToNextBrowserKey()`    | 切换到下一个浏览器端 Key | boolean       |
| `resetFailedKeys()`           | 重置失败记录             | void          |
| `getApiKeyStatus()`           | 获取状态信息             | object        |

## 💡 使用模式

### 模式 1：简单 GET 请求

```typescript
const data = await fetchWithApiKeyRetry((ak) => `/api/endpoint?query=value&ak=${ak}`)
```

### 模式 2：带参数的请求

```typescript
const params = { query: 'hospital', radius: '1000' }
const data = await fetchWithApiKeyRetry((ak) => {
  const fullParams = { ...params, ak }
  const qs = new URLSearchParams(fullParams).toString()
  return `/api/endpoint?${qs}`
})
```

### 模式 3：错误处理

```typescript
try {
  const data = await fetchWithApiKeyRetry(...)
  // 处理成功
} catch (error) {
  ElMessage.error(`API 调用失败：${error.message}`)
}
```

## 🔍 调试命令

### 查看当前状态

```typescript
import { getApiKeyStatus } from '@/utils/baiduApiKeyManager'
console.log(getApiKeyStatus())
```

### 重置失败记录

```typescript
import { resetFailedKeys } from '@/utils/baiduApiKeyManager'
resetFailedKeys()
```

## 📊 日志输出

### 成功

```
[百度地图] 尝试使用 API Key: JWShhw3Y... (第 1/4 次)
[百度地图] API 调用成功
```

### 重试

```
[百度地图] 尝试使用 API Key: JWShhw3Y... (第 1/4 次)
[百度地图] API Key JWShhw3Y... 调用失败: ...
[百度地图] 切换到服务端 API Key: UrnUHBuk...
[百度地图] 尝试使用 API Key: UrnUHBuk... (第 2/4 次)
[百度地图] API 调用成功
```

### 全部失败

```
[百度地图] 所有服务端 API Key 都已失败
Error: 所有百度地图 API Key 都调用失败。最后错误: ...
```

## ⚠️ 常见错误

| 错误        | 原因     | 解决方法           |
| ----------- | -------- | ------------------ |
| `status: 2` | 配额超限 | 检查配额或切换 Key |
| `status: 4` | 权限不足 | 检查 Key 权限配置  |
| `HTTP 403`  | IP 限制  | 检查 IP 白名单     |
| `HTTP 401`  | Key 无效 | 检查 Key 是否正确  |

## 📁 相关文件

- `src/utils/baiduApiKeyManager.ts` - 核心代码
- `BAIDU_API_KEY_MANAGER.md` - 完整文档
- `BAIDU_API_KEY_USAGE_EXAMPLE.md` - 使用示例
- `.env` - 开发环境配置
- `.env.production` - 生产环境配置

## 🎯 已集成功能

- ✅ 养老院搜索 - 路况查询
- ✅ 选址分析 - 医疗设施检索

## 🔗 相关链接

- [百度地图开放平台](https://lbsyun.baidu.com/)
- [API 配额说明](https://lbsyun.baidu.com/index.php?title=webapi/guide/quota)
- [错误码对照](https://lbsyun.baidu.com/index.php?title=webapi/guide/webservice-geocoding)

---

**提示：** 更多详细信息请查看 `BAIDU_API_KEY_MANAGER.md`
