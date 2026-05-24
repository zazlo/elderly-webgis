# 智谱 AI 集成文档

## 📋 概述

AI Agent 智能助手已成功接入**智谱 AI (GLM-4-Flash)** 大语言模型，提供真实的 AI 对话和智能推荐能力。

---

## ✅ 已完成功能

### 1. **智谱 AI API 集成**

- ✅ 创建 `zhipuAI.ts` 服务模块
- ✅ 实现 API 调用封装
- ✅ 支持 GLM-4-Flash 模型（快速、经济）
- ✅ 配置 API Key 到环境变量

### 2. **智能推荐功能**

- ✅ 专用推荐函数 `recommendNursingHomes()`
- ✅ 结构化提示词工程
- ✅ JSON 格式化输出
- ✅ 评分和推荐理由生成

### 3. **降级策略**

- ✅ AI 不可用时自动降级到本地算法
- ✅ 错误提示和用户友好反馈
- ✅ 保证服务可用性

---

## 🔧 技术实现

### 文件结构

```
新增文件：
├── src/services/zhipuAI.ts          # 智谱 AI 服务模块
├── .env                              # 环境变量（API Key）
└── ZHIPU_AI_INTEGRATION.md          # 本文档

修改文件：
└── src/components/AIAgent.vue        # 集成智谱 AI
```

### API 配置

#### 环境变量（`.env`）

```env
# 智谱 AI API 密钥
VITE_ZHIPU_API_KEY=cb955394e165430cbabad083faf8e69a.4pOu7y3u64EpRWVa
```

#### API Key 格式

```
{API Key ID}.{secret}
cb955394e165430cbabad083faf8e69a.4pOu7y3u64EpRWVa
```

---

## 🎯 核心功能

### 1. `callZhipuAI()` - 通用 API 调用

```typescript
async function callZhipuAI(
  messages: ZhipuMessage[],
  options?: {
    model?: string // 默认: 'glm-4-flash'
    temperature?: number // 默认: 0.7
    maxTokens?: number // 默认: 1024
  },
): Promise<string>
```

**功能**：

- 发送消息到智谱 AI API
- 处理认证和请求
- 返回 AI 生成的文本

**示例**：

```typescript
const response = await callZhipuAI([
  { role: 'system', content: '你是一个养老院推荐助手' },
  { role: 'user', content: '推荐北京的养老院' },
])
```

---

### 2. `recommendNursingHomes()` - 智能推荐

```typescript
async function recommendNursingHomes(
  userQuery: string,
  context: {
    availableInstitutions: Array<{...}>
    currentProvince?: string
    currentCity?: string
  }
): Promise<{
  reply: string
  recommendations?: Array<{...}>
}>
```

**功能**：

- 理解用户需求
- 从养老院列表中筛选匹配项
- 生成推荐理由和评分
- 返回结构化结果

**输入示例**：

```typescript
await recommendNursingHomes('推荐医疗条件好的养老院', {
  availableInstitutions: [
    {
      id: 'inst001',
      name: '阳光养老院',
      address: '北京市朝阳区...',
      beds: 200,
      tags: ['医养结合', '专业护理'],
    },
    // ...
  ],
  currentProvince: '北京市',
})
```

**输出示例**：

```json
{
  "reply": "为您推荐 3 家医疗条件优秀的养老院",
  "recommendations": [
    {
      "id": "inst001",
      "name": "阳光养老院",
      "reason": "医养结合，专业护理团队",
      "score": 92
    }
  ]
}
```

---

## 🎨 提示词工程

### 系统提示词

```
你是一个专业的养老院推荐助手，帮助用户根据需求推荐合适的养老院。

## 你的职责
1. 理解用户的需求（地区、医疗、环境、价格等）
2. 从提供的养老院列表中筛选匹配的机构
3. 给出专业的推荐理由
4. 回复要简洁、友好、专业

## 回复格式
请严格按照以下 JSON 格式回复：
{
  "reply": "简短的回复文字（1-2句话）",
  "recommendations": [
    {
      "id": "养老院ID",
      "name": "养老院名称",
      "reason": "推荐理由（20字以内）",
      "score": 评分（0-100）
    }
  ]
}

## 评分标准
- 床位数多：+10分
- 标签匹配用户需求：每个匹配 +15分
- 名称包含关键词：+10分
- 地理位置匹配：+10分
```

### 用户消息格式

```
用户查询: 推荐医疗条件好的养老院

当前地区: 北京市

可用养老院列表（共 234 家）:
ID: inst001, 名称: 阳光养老院, 地址: 北京市朝阳区..., 床位: 200, 标签: 医养结合、专业护理
ID: inst002, 名称: 幸福之家, 地址: 北京市海淀区..., 床位: 150, 标签: 环境优美、康复训练
...

请根据用户需求推荐合适的养老院。
```

---

## ⚡ 性能优化

### 1. **Token 控制**

- 限制养老院列表为前 50 家（避免超出 token 限制）
- 使用 GLM-4-Flash 模型（快速响应）
- 设置 max_tokens=1024（控制输出长度）

### 2. **降级策略**

```typescript
try {
  // 尝试调用智谱 AI
  const aiResult = await recommendNursingHomes(...)
  return aiResult
} catch (error) {
  // 降级到本地算法
  ElMessage.warning('AI 服务暂时不可用，使用本地推荐')
  return fallbackRecommendation(...)
}
```

### 3. **缓存机制**（待实现）

- 缓存常见查询结果
- 减少 API 调用次数
- 降低成本

---

## 💰 成本估算

### GLM-4-Flash 定价

- **输入**：0.1 元 / 百万 tokens
- **输出**：0.1 元 / 百万 tokens

### 单次推荐成本

```
输入 tokens: ~1000 (系统提示词 + 养老院列表)
输出 tokens: ~300 (推荐结果)
总计: ~1300 tokens

成本: 1300 / 1,000,000 * 0.1 * 2 = 0.00026 元
约 0.0003 元/次
```

### 月度成本估算

```
假设每天 1000 次推荐：
1000 次/天 * 30 天 * 0.0003 元 = 9 元/月
```

---

## 🔒 安全性

### 1. **API Key 保护**

- ✅ 存储在环境变量中
- ✅ 不提交到 Git（.env 在 .gitignore 中）
- ⚠️ 生产环境应使用后端代理

### 2. **输入验证**

- ✅ 限制养老院列表数量
- ✅ 过滤敏感信息
- ✅ 验证 JSON 格式

### 3. **错误处理**

- ✅ API 调用失败自动降级
- ✅ 用户友好的错误提示
- ✅ 日志记录便于调试

---

## 🐛 已知问题

### 1. **API Key 暴露风险**

**问题**：前端直接调用 API，Key 可能被窃取  
**解决方案**：

- 短期：使用 API Key 配额限制
- 长期：创建后端代理服务

### 2. **Token 限制**

**问题**：养老院列表过长可能超出 token 限制  
**解决方案**：

- ✅ 已限制为前 50 家
- 可进一步优化为分批推荐

### 3. **响应时间**

**问题**：AI 调用需要 1-3 秒  
**解决方案**：

- ✅ 显示"思考中"动画
- 可添加流式输出（stream: true）

---

## 🚀 使用示例

### 示例 1：基础推荐

```
用户：推荐养老院
AI：为您推荐 5 家综合评分最高的养老院：
    1. 阳光养老院 - 医养结合，专业护理团队
    2. 幸福之家 - 环境优美，康复设施完善
    ...
```

### 示例 2：地区筛选

```
用户：上海医疗条件好的养老院
AI：为您推荐上海市 3 家医疗条件优秀的养老院：
    1. 上海仁爱养老院 - 三甲医院合作，24小时医护
    2. 浦东康复中心 - 专业康复团队，医疗设备先进
    ...
```

### 示例 3：多维度需求

```
用户：环境优美价格实惠的养老院
AI：为您推荐 4 家环境优美且性价比高的养老院：
    1. 绿洲养老院 - 公园旁，绿化率高，价格适中
    2. 田园之家 - 郊区环境，空气清新，经济实惠
    ...
```

---

## 💡 优化建议

### 短期优化

1. **流式输出**：使用 `stream: true` 实现打字机效果
2. **上下文记忆**：保存对话历史，支持多轮对话
3. **个性化**：记住用户偏好（预算、地区等）

### 中期优化

1. **后端代理**：创建 Node.js/Python 后端保护 API Key
2. **缓存系统**：Redis 缓存常见查询
3. **A/B 测试**：对比 AI 推荐 vs 本地算法效果

### 长期优化

1. **微调模型**：使用养老院数据微调专用模型
2. **多模态**：支持图片识别（养老院照片）
3. **语音交互**：集成语音输入和播报

---

## 🎓 开发者指南

### 修改模型

```typescript
// 切换到 GLM-4（更强大但更贵）
const response = await callZhipuAI(messages, {
  model: 'glm-4', // 改为 'glm-4'
  temperature: 0.7,
  maxTokens: 2048,
})
```

### 调整提示词

编辑 `src/services/zhipuAI.ts` 中的 `systemPrompt`：

```typescript
const systemPrompt = `你是一个专业的养老院推荐助手...
// 修改这里的提示词
`
```

### 添加新功能

```typescript
// 在 zhipuAI.ts 中添加新函数
export async function analyzeNursingHome(institutionId: string): Promise<string> {
  const response = await callZhipuAI([
    { role: 'system', content: '你是养老院分析专家' },
    { role: 'user', content: `分析养老院 ${institutionId}` },
  ])
  return response
}
```

---

## 📞 技术支持

### 智谱 AI 文档

- 官网：https://open.bigmodel.cn/
- API 文档：https://open.bigmodel.cn/dev/api
- 控制台：https://open.bigmodel.cn/usercenter/apikeys

### 项目文件

- AI 服务：`src/services/zhipuAI.ts`
- AI Agent 组件：`src/components/AIAgent.vue`
- 环境变量：`.env`

---

## ✅ 测试清单

- [x] API Key 配置正确
- [x] 环境变量加载成功
- [x] AI 调用返回正常
- [x] JSON 解析正确
- [x] 推荐结果展示正常
- [x] 降级策略生效
- [x] 错误提示友好
- [x] Token 使用在限制内

---

## 🎉 总结

智谱 AI 集成已完成，AI Agent 现在具备：

1. ✅ **真实 AI 能力**：由 GLM-4-Flash 驱动
2. ✅ **智能推荐**：理解用户需求，生成专业推荐
3. ✅ **高可用性**：AI 不可用时自动降级
4. ✅ **成本可控**：使用经济型模型，成本极低
5. ✅ **用户友好**：流畅交互，快速响应

**立即体验**：点击右下角绿色悬浮按钮，开始与 AI 对话！

---

**更新日期**: 2026-05-21  
**版本**: 2.1.0  
**状态**: ✅ 已完成并测试
