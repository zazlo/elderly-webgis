<template>
  <div class="ai-agent-wrapper">
    <!-- 悬浮按钮 -->
    <transition name="bounce">
      <button v-if="!isOpen" class="ai-fab" @click="toggleChat" title="AI 智能助手">
        <div class="fab-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            <path d="M8 10h.01M12 10h.01M16 10h.01" />
          </svg>
        </div>
        <div class="fab-pulse"></div>
      </button>
    </transition>

    <!-- 聊天窗口 -->
    <transition name="slide-up">
      <div v-if="isOpen" class="ai-chat-panel">
        <!-- 头部 -->
        <div class="chat-header">
          <div class="header-left">
            <div class="ai-avatar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                <line x1="9" y1="9" x2="9.01" y2="9" />
                <line x1="15" y1="9" x2="15.01" y2="9" />
              </svg>
            </div>
            <div class="header-info">
              <span class="ai-name">智能养老助手</span>
              <span class="ai-status">
                <span class="status-dot"></span>
                在线服务
              </span>
            </div>
          </div>
          <button class="close-btn" @click="toggleChat" title="关闭">✕</button>
        </div>

        <!-- 消息列表 -->
        <div ref="messagesRef" class="chat-messages">
          <div v-for="(msg, idx) in messages" :key="idx" class="message" :class="msg.role">
            <div v-if="msg.role === 'assistant'" class="msg-avatar">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="12" r="10" />
              </svg>
            </div>
            <div class="msg-bubble">
              <div v-if="msg.role === 'assistant' && msg.recommendations" class="recommendations">
                <div
                  v-for="(rec, i) in msg.recommendations"
                  :key="i"
                  class="rec-card"
                  @click="viewDetails(rec)"
                >
                  <div class="rec-header">
                    <span class="rec-rank">{{ i + 1 }}</span>
                    <span class="rec-name">{{ rec.name }}</span>
                    <span class="rec-rating">★ {{ rec.rating }}</span>
                  </div>
                  <div class="rec-info">
                    <span class="rec-item">📍 {{ rec.address }}</span>
                    <span class="rec-item">🛏️ {{ rec.beds }} 张床位</span>
                  </div>
                  <div class="rec-tags">
                    <span v-for="tag in rec.tags.slice(0, 3)" :key="tag" class="rec-tag">{{
                      tag
                    }}</span>
                  </div>
                </div>
              </div>
              <div v-else class="msg-text" v-html="formatMessage(msg.content)"></div>
            </div>
          </div>

          <!-- 加载动画 -->
          <div v-if="isThinking" class="message assistant">
            <div class="msg-avatar">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="12" r="10" />
              </svg>
            </div>
            <div class="msg-bubble thinking">
              <span class="dot"></span>
              <span class="dot"></span>
              <span class="dot"></span>
            </div>
          </div>
        </div>

        <!-- 输入框 -->
        <div class="chat-input-area">
          <div class="quick-questions">
            <button
              v-for="q in quickQuestions"
              :key="q"
              class="quick-btn"
              @click="sendQuickQuestion(q)"
            >
              {{ q }}
            </button>
          </div>
          <div class="input-wrapper">
            <input
              v-model="userInput"
              type="text"
              placeholder="询问养老院推荐、设施信息..."
              class="chat-input"
              @keyup.enter="sendMessage"
            />
            <button class="send-btn" :disabled="!userInput.trim()" @click="sendMessage">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch } from 'vue'
import { useDataStore } from '@/stores/data'
import { useCityStore } from '@/stores/city'
import type { InstitutionRecord } from '@/types/data'
import { recommendNursingHomes, callZhipuAI } from '@/services/zhipuAI'
import { ElMessage } from 'element-plus'

interface Message {
  role: 'user' | 'assistant'
  content: string
  recommendations?: RecommendationCard[]
}

interface RecommendationCard {
  id: string
  name: string
  address: string
  beds: number
  rating: number
  tags: string[]
  score: number
}

const dataStore = useDataStore()
const cityStore = useCityStore()

const isOpen = ref(false)
const userInput = ref('')
const messages = ref<Message[]>([])
const isThinking = ref(false)
const messagesRef = ref<HTMLElement | null>(null)

const quickQuestions = ['推荐养老院', '医疗条件好的', '你是什么AI？', '系统有什么功能？']

// 初始欢迎消息
const welcomeMessage: Message = {
  role: 'assistant',
  content: `您好！我是智能养老助手，由智谱 AI (GLM-4) 驱动 🤖

我可以帮您：
• 根据需求智能推荐合适的养老院
• 查询养老院的详细信息
• 分析周边医疗和环境条件
• 对比不同养老院的优劣

请告诉我您的需求，比如"推荐北京的养老院"或"医疗条件好的养老院"`,
}

function toggleChat() {
  isOpen.value = !isOpen.value
  if (isOpen.value && messages.value.length === 0) {
    messages.value.push(welcomeMessage)
  }
}

function sendQuickQuestion(question: string) {
  userInput.value = question
  sendMessage()
}

async function sendMessage() {
  const input = userInput.value.trim()
  if (!input) return

  // 添加用户消息
  messages.value.push({ role: 'user', content: input })
  userInput.value = ''
  isThinking.value = true

  await nextTick()
  scrollToBottom()

  // 模拟思考延迟
  await new Promise((resolve) => setTimeout(resolve, 800))

  // 处理用户请求
  const response = await processUserQuery(input)
  messages.value.push(response)
  isThinking.value = false

  await nextTick()
  scrollToBottom()
}

function scrollToBottom() {
  if (messagesRef.value) {
    messagesRef.value.scrollTop = messagesRef.value.scrollHeight
  }
}

// 通用 AI 对话（非养老院推荐）
async function generalAIChat(query: string): Promise<Message> {
  try {
    const response = await callZhipuAI(
      [
        {
          role: 'system',
          content: `你是智慧养老资源空间评估系统的 AI 助手，由智谱 AI (GLM-4) 驱动。

你的职责：
1. 回答用户关于本系统的问题
2. 介绍系统功能和使用方法
3. 提供养老相关的咨询和建议
4. 友好、专业、简洁地回复

系统功能：
- 工作台：数据概览和统计
- 空间分析：热力图、盲区识别、资源评估、选址建议
- 应用服务：数据查询、养老院搜索、成果展示、意见反馈
- 地图浏览：查看养老院分布
- 系统配置：个性化设置

回复要求：
- 简洁明了，1-3 句话
- 友好专业的语气
- 如果用户想查询养老院，引导他们使用包含"养老院"、"推荐"等关键词`,
        },
        {
          role: 'user',
          content: query,
        },
      ],
      {
        model: 'glm-4-flash',
        temperature: 0.7,
        maxTokens: 512,
      },
    )

    return {
      role: 'assistant',
      content: response,
    }
  } catch (error) {
    console.error('[AIAgent] 通用对话失败:', error)
    // 降级到简单回复
    return {
      role: 'assistant',
      content: `我是智慧养老资源空间评估系统的 AI 助手，由智谱 AI (GLM-4) 驱动。

我可以帮您：
• 推荐合适的养老院（请说"推荐养老院"）
• 介绍系统功能
• 回答养老相关问题

请问有什么可以帮您的吗？`,
    }
  }
}

// 核心：处理用户查询（使用智谱 AI）
async function processUserQuery(query: string): Promise<Message> {
  const lowerQuery = query.toLowerCase()

  // 判断是否是养老院推荐请求
  const isNursingHomeQuery =
    query.includes('养老院') ||
    query.includes('养老') ||
    query.includes('推荐') ||
    query.includes('找') ||
    query.includes('查询') ||
    query.includes('搜索')

  // 如果不是养老院相关查询，使用通用 AI 对话
  if (!isNursingHomeQuery) {
    return await generalAIChat(query)
  }

  // 以下是养老院推荐逻辑
  // 提取地区信息
  let targetProvince = ''
  let targetCity = ''

  // 1. 先检查是否提到具体城市（优先级最高）
  // 遍历所有已加载的数据，提取城市列表
  const allCities = new Set<string>()
  const cityToProvince = new Map<string, string>()

  for (const inst of dataStore.institutionList) {
    if (inst.city) {
      allCities.add(inst.city)
      cityToProvince.set(inst.city, inst.province)
    }
  }

  // 检查查询中是否包含城市名
  for (const city of allCities) {
    const cityName = city.replace('市', '').replace('区', '')
    if (query.includes(cityName)) {
      targetCity = city
      targetProvince = cityToProvince.get(city) || ''
      if (targetProvince) {
        await dataStore.ensureProvinceLoaded(targetProvince)
      }
      break
    }
  }

  // 2. 如果没找到城市，检查是否提到省份
  if (!targetProvince) {
    for (const prov of dataStore.provinceList) {
      const provName = prov
        .replace('省', '')
        .replace('市', '')
        .replace('自治区', '')
        .replace('特别行政区', '')
      if (query.includes(provName)) {
        targetProvince = prov
        await dataStore.ensureProvinceLoaded(prov)
        break
      }
    }
  }

  // 3. 如果都没有，使用当前选择的地区
  if (!targetProvince && cityStore.selectedProvince) {
    targetProvince = cityStore.selectedProvince
  }

  if (!targetCity && cityStore.selectedCity) {
    targetCity = cityStore.selectedCity
  }

  // 获取候选养老院
  let candidates = dataStore.institutionList.filter((inst) => {
    if (targetProvince && inst.province !== targetProvince) return false
    if (targetCity && inst.city !== targetCity) return false
    return inst.bedsCount > 0
  })

  if (candidates.length === 0) {
    return {
      role: 'assistant',
      content: `抱歉，暂未找到${targetProvince || targetCity || '该地区'}的养老院数据。

您可以：
• 尝试选择其他省份或城市
• 在顶部导航栏选择地区后再询问`,
    }
  }

  try {
    // 调用智谱 AI 进行推荐
    const aiResult = await recommendNursingHomes(query, {
      availableInstitutions: candidates.slice(0, 100).map((inst) => ({
        id: inst.id,
        name: inst.name,
        address: inst.address || inst.detailAddress,
        beds: inst.bedsCount,
        tags: inst.tagList,
        province: inst.province,
        city: inst.city,
      })),
      currentProvince: targetProvince,
      currentCity: targetCity,
      totalCount: candidates.length,
    })

    // 生成评分（模拟）
    const recommendations = aiResult.recommendations?.map((rec) => {
      const inst = candidates.find((i) => i.id === rec.id)
      const idNum = parseInt(rec.id.replace(/\D/g, '').slice(-8) || '1', 10)
      const rating = parseFloat((3.5 + (idNum % 15) / 10).toFixed(1))

      return {
        id: rec.id,
        name: rec.name,
        address: inst?.address || inst?.detailAddress || '',
        beds: inst?.bedsCount || 0,
        rating,
        tags: inst?.tagList.slice(0, 5) || [],
        score: rec.score,
      }
    })

    return {
      role: 'assistant',
      content: aiResult.reply,
      recommendations,
    }
  } catch (error) {
    console.error('[AIAgent] 智谱 AI 调用失败，使用本地推荐:', error)
    ElMessage.warning('AI 服务暂时不可用，使用本地推荐')

    // 降级到本地推荐算法
    return fallbackRecommendation(query, candidates, targetProvince, targetCity)
  }
}

// 降级推荐算法（当 AI 不可用时）
function fallbackRecommendation(
  query: string,
  candidates: InstitutionRecord[],
  targetProvince: string,
  targetCity: string,
): Message {
  const lowerQuery = query.toLowerCase()

  // 根据关键词筛选和评分
  const scoredCandidates = candidates.map((inst) => {
    let score = 50 // 基础分

    // 床位数评分（0-20分）
    score += Math.min(20, (inst.bedsCount / 500) * 20)

    // 关键词匹配
    const keywords = {
      医疗: ['医疗', '医院', '护理', '康复', '医养结合'],
      环境: ['环境', '绿化', '公园', '生态', '景观'],
      价格: ['价格', '实惠', '经济', '便宜', '性价比'],
      高端: ['高端', '豪华', '星级', '优质', '顶级'],
      专业: ['专业', '资质', '认证', '星级'],
    }

    for (const [category, words] of Object.entries(keywords)) {
      if (words.some((w) => lowerQuery.includes(w))) {
        // 检查标签匹配
        if (inst.tagList.some((tag) => words.some((w) => tag.includes(w)))) {
          score += 15
        }
        // 检查名称匹配
        if (words.some((w) => inst.name.includes(w))) {
          score += 10
        }
      }
    }

    // 标签丰富度（0-10分）
    score += Math.min(10, inst.tagList.length * 2)

    // 生成评分（模拟）
    const idNum = parseInt(inst.id.replace(/\D/g, '').slice(-8) || '1', 10)
    const rating = parseFloat((3.5 + (idNum % 15) / 10).toFixed(1))

    return {
      ...inst,
      score,
      rating,
    }
  })

  // 排序并取前5个
  const topRecommendations = scoredCandidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((inst, idx) => ({
      id: inst.id,
      name: inst.name,
      address: inst.address || inst.detailAddress,
      beds: inst.bedsCount,
      rating: inst.rating,
      tags: inst.tagList.slice(0, 5),
      score: inst.score,
    }))

  // 生成回复文本
  let responseText = `为您找到 ${candidates.length} 家养老院`
  if (targetCity) {
    responseText += `（${targetCity}）`
  } else if (targetProvince) {
    responseText += `（${targetProvince}）`
  }
  responseText += `，以下是综合评分最高的推荐：`

  return {
    role: 'assistant',
    content: responseText,
    recommendations: topRecommendations,
  }
}

function formatMessage(content: string): string {
  return content.replace(/\n/g, '<br>')
}

function viewDetails(rec: RecommendationCard) {
  // 跳转到成果展示页面（可以扩展为打开详情弹窗）
  console.log('查看详情:', rec)
  // TODO: 实现跳转或打开详情
}

// 监听地区变化，自动提示
watch(
  () => cityStore.selectedProvince,
  (newProv) => {
    if (isOpen.value && newProv && messages.value.length > 1) {
      messages.value.push({
        role: 'assistant',
        content: `检测到您切换到了 ${newProv}，我可以为您推荐该地区的养老院 😊`,
      })
      nextTick(() => scrollToBottom())
    }
  },
)
</script>

<style scoped>
/* ══════════════════════════════════════════════════════════
   AI Agent 全局悬浮助手
══════════════════════════════════════════════════════════ */

.ai-agent-wrapper {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 9999;
}

/* ── 悬浮按钮 ── */
.ai-fab {
  position: relative;
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: linear-gradient(135deg, #10b981 0%, #34d399 100%);
  border: none;
  box-shadow:
    0 4px 20px rgba(16, 185, 129, 0.4),
    0 2px 8px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.ai-fab:hover {
  transform: scale(1.1);
  box-shadow:
    0 6px 28px rgba(16, 185, 129, 0.5),
    0 4px 12px rgba(0, 0, 0, 0.25);
}

.ai-fab:active {
  transform: scale(0.95);
}

.fab-icon {
  position: relative;
  z-index: 2;
}

.fab-icon svg {
  width: 28px;
  height: 28px;
  color: #ffffff;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
}

/* 脉冲动画 */
.fab-pulse {
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(16, 185, 129, 0.4) 0%, transparent 70%);
  animation: pulse-ring 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

@keyframes pulse-ring {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.5;
    transform: scale(1.15);
  }
}

/* ── 聊天面板 ── */
.ai-chat-panel {
  width: 380px;
  height: 600px;
  background: #ffffff;
  border-radius: 20px;
  box-shadow:
    0 12px 48px rgba(0, 0, 0, 0.15),
    0 4px 16px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(16, 185, 129, 0.2);
}

/* ── 头部 ── */
.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: linear-gradient(135deg, #10b981 0%, #34d399 100%);
  color: #ffffff;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ai-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.25);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid rgba(255, 255, 255, 0.4);
}

.ai-avatar svg {
  width: 22px;
  height: 22px;
  color: #ffffff;
}

.header-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ai-name {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.3px;
}

.ai-status {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  opacity: 0.9;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ffffff;
  animation: pulse 2s ease-in-out infinite;
}

.close-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: #ffffff;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: rotate(90deg);
}

/* ── 消息列表 ── */
.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.chat-messages::-webkit-scrollbar {
  width: 6px;
}

.chat-messages::-webkit-scrollbar-track {
  background: transparent;
}

.chat-messages::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 3px;
}

.message {
  display: flex;
  gap: 10px;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.message.user {
  flex-direction: row-reverse;
}

.msg-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #10b981, #34d399);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.msg-avatar svg {
  width: 18px;
  height: 18px;
  color: #ffffff;
}

.msg-bubble {
  max-width: 75%;
  padding: 12px 16px;
  border-radius: 16px;
  font-size: 14px;
  line-height: 1.6;
  word-wrap: break-word;
}

.message.assistant .msg-bubble {
  background: #ffffff;
  color: #1e293b;
  border: 1px solid #e2e8f0;
  border-bottom-left-radius: 4px;
}

.message.user .msg-bubble {
  background: linear-gradient(135deg, #10b981, #34d399);
  color: #ffffff;
  border-bottom-right-radius: 4px;
}

.msg-text {
  white-space: pre-wrap;
}

/* 思考动画 */
.msg-bubble.thinking {
  display: flex;
  gap: 6px;
  padding: 16px 20px;
}

.msg-bubble.thinking .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10b981;
  animation: bounce 1.4s ease-in-out infinite;
}

.msg-bubble.thinking .dot:nth-child(2) {
  animation-delay: 0.2s;
}

.msg-bubble.thinking .dot:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes bounce {
  0%,
  60%,
  100% {
    transform: translateY(0);
  }
  30% {
    transform: translateY(-10px);
  }
}

/* ── 推荐卡片 ── */
.recommendations {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 8px;
}

.rec-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.rec-card:hover {
  background: #f0fdf4;
  border-color: #10b981;
  transform: translateX(4px);
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.15);
}

.rec-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.rec-rank {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: linear-gradient(135deg, #10b981, #34d399);
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.rec-name {
  flex: 1;
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
}

.rec-rating {
  font-size: 13px;
  color: #f59e0b;
  font-weight: 600;
}

.rec-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 8px;
}

.rec-item {
  font-size: 12px;
  color: #64748b;
}

.rec-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.rec-tag {
  padding: 2px 8px;
  background: #e0f2fe;
  color: #0369a1;
  font-size: 11px;
  border-radius: 10px;
  border: 1px solid #bae6fd;
}

/* ── 输入区域 ── */
.chat-input-area {
  padding: 16px;
  background: #ffffff;
  border-top: 1px solid #e2e8f0;
  flex-shrink: 0;
}

.quick-questions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.quick-btn {
  padding: 6px 12px;
  background: #f0fdf4;
  border: 1px solid #d1fae5;
  border-radius: 16px;
  font-size: 12px;
  color: #059669;
  cursor: pointer;
  transition: all 0.2s;
}

.quick-btn:hover {
  background: #d1fae5;
  border-color: #10b981;
}

.input-wrapper {
  display: flex;
  gap: 8px;
  align-items: center;
}

.chat-input {
  flex: 1;
  padding: 10px 14px;
  border: 1.5px solid #e2e8f0;
  border-radius: 12px;
  font-size: 14px;
  color: #1e293b;
  outline: none;
  transition: all 0.2s;
}

.chat-input:focus {
  border-color: #10b981;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.1);
}

.chat-input::placeholder {
  color: #94a3b8;
}

.send-btn {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: linear-gradient(135deg, #10b981, #34d399);
  border: none;
  color: #ffffff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  flex-shrink: 0;
}

.send-btn:hover:not(:disabled) {
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
}

.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.send-btn svg {
  width: 18px;
  height: 18px;
}

/* ── 动画 ── */
.bounce-enter-active {
  animation: bounceIn 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.bounce-leave-active {
  animation: bounceOut 0.3s ease;
}

@keyframes bounceIn {
  0% {
    opacity: 0;
    transform: scale(0.3);
  }
  50% {
    transform: scale(1.05);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes bounceOut {
  to {
    opacity: 0;
    transform: scale(0.8);
  }
}

.slide-up-enter-active {
  animation: slideUp 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.slide-up-leave-active {
  animation: slideDown 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes slideDown {
  to {
    opacity: 0;
    transform: translateY(20px);
  }
}

/* ── 响应式 ── */
@media (max-width: 480px) {
  .ai-chat-panel {
    width: calc(100vw - 32px);
    height: calc(100vh - 100px);
    max-height: 600px;
  }

  .ai-fab {
    width: 56px;
    height: 56px;
  }

  .fab-icon svg {
    width: 24px;
    height: 24px;
  }
}
</style>
