<!--
  统一的空间分析进度遮罩组件
  - 全屏覆盖在地图上方，显示进度条 + 阶段文本
  - 用法：<AnalysisProgress :visible="..." :progress="..." :stage="..." :total="..." />
-->
<template>
  <transition name="fade">
    <div v-if="visible" class="ap-overlay">
      <div class="ap-card">
        <div class="ap-icon">📊</div>
        <div class="ap-stage">{{ stage || '处理中' }}</div>
        <div class="ap-bar">
          <div class="ap-bar-fill" :style="{ width: pct + '%' }"></div>
        </div>
        <div class="ap-pct">{{ pct }}%</div>
        <div v-if="hint" class="ap-hint">{{ hint }}</div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  visible: boolean
  /** 0-100 之间的整数进度 */
  progress: number
  /** 当前阶段名 */
  stage?: string
  /** 副提示信息（如已处理 X / Y） */
  hint?: string
}

const props = withDefaults(defineProps<Props>(), {
  stage: '处理中',
  hint: '',
})

const pct = computed(() => Math.max(0, Math.min(100, Math.round(props.progress))))
</script>

<style scoped>
.ap-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.78);
  backdrop-filter: blur(6px);
  z-index: 2500;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: all;
}

.ap-card {
  width: 360px;
  max-width: 86vw;
  background: linear-gradient(135deg, rgba(30, 36, 51, 0.96), rgba(30, 36, 51, 0.92));
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 16px;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.4);
  padding: 24px 28px 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.ap-icon {
  font-size: 28px;
  line-height: 1;
}

.ap-stage {
  font-size: 14px;
  font-weight: 700;
  color: #10b981;
  text-align: center;
}

.ap-bar {
  width: 100%;
  height: 8px;
  background: rgba(15, 23, 42, 0.7);
  border-radius: 4px;
  overflow: hidden;
}

.ap-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #34d399, #10b981);
  border-radius: 4px;
  transition: width 0.25s ease;
}

.ap-pct {
  font-size: 16px;
  font-weight: 700;
  color: #e2e8f0;
}

.ap-hint {
  font-size: 11px;
  color: #94a3b8;
  text-align: center;
  line-height: 1.5;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
