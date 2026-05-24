// ============================================================
// 智谱 AI (GLM-4) 服务集成
// ============================================================

interface ZhipuMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface ZhipuResponse {
  choices: Array<{
    message: {
      role: string
      content: string
    }
    finish_reason: string
  }>
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

/**
 * 生成 JWT Token（智谱 AI 认证）
 */
function generateToken(apiKey: string): string {
  const [id, secret] = apiKey.split('.')
  if (!id || !secret) {
    throw new Error('Invalid API Key format')
  }

  // 简化版 JWT：使用 Base64 编码
  // 注意：生产环境应使用标准 JWT 库
  const header = {
    alg: 'HS256',
    sign_type: 'SIGN',
  }

  const payload = {
    api_key: id,
    exp: Date.now() + 3600 * 1000, // 1 小时过期
    timestamp: Date.now(),
  }

  const encodedHeader = btoa(JSON.stringify(header))
  const encodedPayload = btoa(JSON.stringify(payload))

  // 简化签名（实际应使用 HMAC-SHA256）
  const signature = btoa(`${encodedHeader}.${encodedPayload}.${secret}`)

  return `${encodedHeader}.${encodedPayload}.${signature}`
}

/**
 * 调用智谱 AI API
 */
export async function callZhipuAI(
  messages: ZhipuMessage[],
  options: {
    model?: string
    temperature?: number
    maxTokens?: number
  } = {},
): Promise<string> {
  const apiKey = import.meta.env.VITE_ZHIPU_API_KEY

  if (!apiKey) {
    throw new Error('智谱 AI API Key 未配置')
  }

  const {
    model = 'glm-4-flash', // 使用 GLM-4-Flash（快速、便宜）
    temperature = 0.7,
    maxTokens = 1024,
  } = options

  try {
    // 智谱 AI API 端点
    const apiUrl = 'https://open.bigmodel.cn/api/paas/v4/chat/completions'

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
        stream: false,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('[ZhipuAI] API 错误:', response.status, errorText)
      throw new Error(`智谱 AI API 请求失败: ${response.status}`)
    }

    const data: ZhipuResponse = await response.json()

    if (!data.choices || data.choices.length === 0) {
      throw new Error('智谱 AI 返回数据为空')
    }

    const content = data.choices[0]?.message?.content || ''
    console.log('[ZhipuAI] Token 使用:', data.usage)

    return content
  } catch (error) {
    console.error('[ZhipuAI] 调用失败:', error)
    throw error
  }
}

/**
 * 养老院推荐专用 AI 助手
 */
export async function recommendNursingHomes(
  userQuery: string,
  context: {
    availableInstitutions: Array<{
      id: string
      name: string
      address: string
      beds: number
      tags: string[]
      province?: string
      city?: string
    }>
    currentProvince?: string
    currentCity?: string
    totalCount?: number
  },
): Promise<{
  reply: string
  recommendations?: Array<{
    id: string
    name: string
    reason: string
    score: number
  }>
}> {
  // 构建系统提示词
  const systemPrompt = `你是一个专业的养老院推荐助手，帮助用户根据需求推荐合适的养老院。

## 你的职责
1. 理解用户的需求（地区、医疗、环境、价格等）
2. 从提供的养老院列表中筛选匹配的机构
3. 给出专业的推荐理由
4. 回复要简洁、友好、专业

## 重要：地区识别
- 用户可能提到省份（如"北京"、"上海"、"广东"）
- 用户可能提到城市（如"杭州"、"成都"、"深圳"）
- 优先匹配城市，如果没有城市则匹配省份
- 如果用户提到的城市在列表中，只推荐该城市的养老院
- 如果用户只提到省份，可以推荐该省份下所有城市的养老院

## 回复格式
请严格按照以下 JSON 格式回复（不要包含其他文字）：
{
  "reply": "简短的回复文字（1-2句话，要提到具体的省份或城市）",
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
- 城市精确匹配：+5分

## 注意事项
- 最多推荐 5 家养老院
- 评分范围 0-100
- 推荐理由要具体、有说服力
- 如果没有合适的养老院，recommendations 为空数组
- 回复中要明确提到地区（省份或城市）`

  // 构建用户消息（包含上下文）
  const institutionsContext = context.availableInstitutions
    .slice(0, 50) // 限制数量，避免 token 过多
    .map(
      (inst) =>
        `ID: ${inst.id}, 名称: ${inst.name}, 城市: ${inst.city || '未知'}, 地址: ${inst.address}, 床位: ${inst.beds}, 标签: ${inst.tags.join('、')}`,
    )
    .join('\n')

  // 构建地区信息
  let locationInfo = '未选择'
  if (context.currentCity) {
    locationInfo = `${context.currentProvince || ''} ${context.currentCity}`
  } else if (context.currentProvince) {
    locationInfo = context.currentProvince
  }

  const userMessage = `用户查询: ${userQuery}

当前地区: ${locationInfo}

可用养老院列表（共 ${context.totalCount || context.availableInstitutions.length} 家，展示前 50 家）:
${institutionsContext}

请根据用户需求推荐合适的养老院。注意：
1. 如果用户提到具体城市（如"杭州"、"成都"），只推荐该城市的养老院
2. 如果用户只提到省份（如"浙江"、"四川"），可以推荐该省份下所有城市的养老院
3. 在回复中明确提到推荐的地区（省份或城市）`

  try {
    const aiResponse = await callZhipuAI(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      {
        model: 'glm-4-flash',
        temperature: 0.7,
        maxTokens: 1024,
      },
    )

    // 解析 AI 返回的 JSON
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('AI 返回格式错误')
    }

    const result = JSON.parse(jsonMatch[0])
    return result
  } catch (error) {
    console.error('[ZhipuAI] 推荐失败:', error)
    // 降级到本地推荐
    throw error
  }
}
