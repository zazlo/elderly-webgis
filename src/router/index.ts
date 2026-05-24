import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '@/layout/MainLayout.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // 导入页（全屏动画入口）
    {
      path: '/',
      redirect: '/intro',
    },
    {
      path: '/intro',
      name: 'Intro',
      component: () => import('@/views/intro/IntroPage.vue'),
      meta: { title: '欢迎' },
    },
    // 登录页面
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/auth/Login.vue'),
      meta: { title: '个人中心' },
    },
    // 主应用布局
    {
      path: '/',
      component: MainLayout,
      children: [
        {
          path: 'dashboard',
          name: 'Dashboard',
          component: () => import('@/views/dashboard/Index.vue'),
          meta: { title: '工作台' },
        },
        {
          path: 'map',
          name: 'MapViewer',
          component: () => import('@/views/map/MapViewer.vue'),
          meta: { title: '地图浏览' },
        },
        // 空间分析模块
        {
          path: 'analysis/heatmap',
          name: 'Heatmap',
          component: () => import('@/views/analysis/Heatmap.vue'),
          meta: { title: '热力图分析' },
        },
        {
          path: 'analysis/blindspot',
          name: 'BlindSpot',
          component: () => import('@/views/analysis/BlindSpot.vue'),
          meta: { title: '盲区识别' },
        },
        {
          path: 'analysis/evaluation',
          name: 'Evaluation',
          component: () => import('@/views/analysis/Evaluation.vue'),
          meta: { title: '资源评估' },
        },
        {
          path: 'analysis/site-selection',
          name: 'SiteSelection',
          component: () => import('@/views/analysis/SiteSelection.vue'),
          meta: { title: '选址建议' },
        },
        // 应用服务模块
        {
          path: 'application/data-query',
          name: 'DataQuery',
          component: () => import('@/views/application/DataQuery.vue'),
          meta: { title: '数据查询' },
        },
        {
          path: 'application/showcase',
          name: 'Showcase',
          component: () => import('@/views/application/Showcase.vue'),
          meta: { title: '成果展示' },
        },
        {
          path: 'application/feedback',
          name: 'Feedback',
          component: () => import('@/views/application/Feedback.vue'),
          meta: { title: '意见反馈' },
        },
        {
          path: 'application/nursing-home-search',
          name: 'NursingHomeSearch',
          component: () => import('@/views/application/NursingHomeSearch.vue'),
          meta: { title: '养老院搜索' },
        },
        // 系统管理模块
        {
          path: 'admin/config',
          name: 'Config',
          component: () => import('@/views/admin/Config.vue'),
          meta: { title: '系统配置' },
        },
        // 调试页面（开发用）
        {
          path: 'debug/data',
          name: 'DataDebug',
          component: () => import('@/views/debug/DataDebug.vue'),
          meta: { title: '数据调试' },
        },
      ],
    },
  ],
})

export default router
