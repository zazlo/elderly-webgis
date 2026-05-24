<template>
  <div class="page-container">
    <div class="page-header">
      <h2>{{ pageTitle }}</h2>
      <el-tag type="success">{{ cityStore.currentCity.name }}</el-tag>
    </div>

    <el-card shadow="hover" class="content-card">
      <template #header>
        <div class="card-header">
          <span>内容区域</span>
          <el-button type="primary" size="small" :icon="Refresh" @click="loadData">
            刷新
          </el-button>
        </div>
      </template>

      <div class="card-content">
        <p>页面内容区域</p>
        <p class="hint">当前城市：{{ cityStore.currentCity.name }}</p>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { useCityStore } from '@/stores/city'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'

const cityStore = useCityStore()
const pageTitle = ref('页面标题')

// 页面加载时执行
onMounted(() => {
  loadData()
})

// 监听城市变化
watch(
  () => cityStore.currentCity,
  (newCity) => {
    console.log(`${pageTitle.value}：城市已切换至`, newCity.name)
    ElMessage.success(`已切换至 ${newCity.name}`)
    loadData()
  },
  { deep: true }
)

// 加载数据
const loadData = () => {
  console.log(`加载 ${cityStore.currentCity.name} 的数据`)
  // 这里调用 API 加载数据
}
</script>

<style scoped>
.page-container {
  padding: 24px;
  height: 100%;
  overflow-y: auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
}

.content-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.card-content {
  min-height: 200px;
}

.hint {
  color: #10b981;
  font-weight: 500;
}
</style>
