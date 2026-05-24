<template>
  <div class="login-container">
    <!-- 背景图片（无深色遮罩） -->
    <div class="bg-image"></div>

    <!-- 登录卡片 -->
    <div class="login-card">
      <!-- Logo 和标题 -->
      <div class="login-header">
        <div class="logo-wrap">
          <!-- 更复杂美观的 Logo -->
          <svg class="logo-svg" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color: #10b981; stop-opacity: 1" />
                <stop offset="100%" style="stop-color: #34d399; stop-opacity: 1" />
              </linearGradient>
              <linearGradient id="grad2" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color: #6ee7b7; stop-opacity: 1" />
                <stop offset="100%" style="stop-color: #a7f3d0; stop-opacity: 1" />
              </linearGradient>
            </defs>
            <!-- 外圈装饰 -->
            <circle
              cx="32"
              cy="32"
              r="30"
              stroke="url(#grad1)"
              stroke-width="1.5"
              fill="none"
              opacity="0.3"
            />
            <circle
              cx="32"
              cy="32"
              r="26"
              stroke="url(#grad2)"
              stroke-width="1"
              fill="none"
              opacity="0.5"
            />
            <!-- 中心图标 - 养老关怀 -->
            <path
              d="M32 12 C24 12 18 18 18 26 C18 36 32 48 32 48 C32 48 46 36 46 26 C46 18 40 12 32 12 Z"
              fill="url(#grad1)"
            />
            <circle cx="32" cy="26" r="6" fill="white" opacity="0.9" />
            <path
              d="M26 26 C26 22.7 28.7 20 32 20 C35.3 20 38 22.7 38 26"
              stroke="#10b981"
              stroke-width="2"
              fill="none"
            />
            <!-- 装饰元素 -->
            <circle cx="16" cy="16" r="2" fill="#34d399" opacity="0.6" />
            <circle cx="48" cy="16" r="2" fill="#34d399" opacity="0.6" />
            <circle cx="16" cy="48" r="2" fill="#6ee7b7" opacity="0.6" />
            <circle cx="48" cy="48" r="2" fill="#6ee7b7" opacity="0.6" />
            <!-- 光晕效果 -->
            <circle cx="32" cy="32" r="22" fill="url(#grad2)" opacity="0.1" />
          </svg>
        </div>
        <h1 class="login-title">智慧养老资源空间评估系统</h1>
        <p class="login-subtitle">Smart Elderly Care Resource Spatial Assessment System</p>
      </div>

      <!-- 标签页切换 -->
      <el-tabs v-model="activeTab" class="login-tabs">
        <!-- 登录 -->
        <el-tab-pane label="登录" name="login">
          <el-form ref="loginFormRef" :model="loginForm" :rules="loginRules" class="auth-form">
            <el-form-item prop="username">
              <el-input
                v-model="loginForm.username"
                placeholder="请输入用户名"
                size="large"
                clearable
              >
                <template #prefix>
                  <el-icon><User /></el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item prop="password">
              <el-input
                v-model="loginForm.password"
                type="password"
                placeholder="请输入密码"
                size="large"
                show-password
                clearable
                @keyup.enter="handleLogin"
              >
                <template #prefix>
                  <el-icon><Lock /></el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item>
              <div class="form-options">
                <el-checkbox v-model="loginForm.remember">记住密码</el-checkbox>
                <el-link type="primary" :underline="false" @click="activeTab = 'forgot'"
                  >忘记密码？</el-link
                >
              </div>
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                size="large"
                class="submit-btn"
                :loading="loading"
                @click="handleLogin"
              >
                {{ loading ? '登录中...' : '登录' }}
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 注册 -->
        <el-tab-pane label="注册" name="register">
          <el-form
            ref="registerFormRef"
            :model="registerForm"
            :rules="registerRules"
            class="auth-form"
          >
            <el-form-item prop="username">
              <el-input
                v-model="registerForm.username"
                placeholder="请输入用户名"
                size="large"
                clearable
              >
                <template #prefix>
                  <el-icon><User /></el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item prop="phone">
              <el-input
                v-model="registerForm.phone"
                placeholder="请输入手机号（选填）"
                size="large"
                clearable
              >
                <template #prefix>
                  <el-icon><Iphone /></el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item prop="password">
              <el-input
                v-model="registerForm.password"
                type="password"
                placeholder="请输入密码"
                size="large"
                show-password
                clearable
              >
                <template #prefix>
                  <el-icon><Lock /></el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item prop="confirmPassword">
              <el-input
                v-model="registerForm.confirmPassword"
                type="password"
                placeholder="请确认密码"
                size="large"
                show-password
                clearable
                @keyup.enter="handleRegister"
              >
                <template #prefix>
                  <el-icon><Lock /></el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                size="large"
                class="submit-btn"
                :loading="loading"
                @click="handleRegister"
              >
                {{ loading ? '注册中...' : '注册' }}
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 忘记密码 -->
        <el-tab-pane label="忘记密码" name="forgot">
          <el-form ref="forgotFormRef" :model="forgotForm" :rules="forgotRules" class="auth-form">
            <el-form-item prop="phone">
              <el-input
                v-model="forgotForm.phone"
                placeholder="请输入注册手机号"
                size="large"
                clearable
              >
                <template #prefix>
                  <el-icon><Iphone /></el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item prop="code">
              <el-input v-model="forgotForm.code" placeholder="请输入验证码" size="large" clearable>
                <template #prefix>
                  <el-icon><Message /></el-icon>
                </template>
                <template #append>
                  <el-button :disabled="countdown > 0" @click="handleSendCode">
                    {{ countdown > 0 ? `${countdown}秒后重试` : '获取验证码' }}
                  </el-button>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item prop="newPassword">
              <el-input
                v-model="forgotForm.newPassword"
                type="password"
                placeholder="请输入新密码"
                size="large"
                show-password
                clearable
              >
                <template #prefix>
                  <el-icon><Lock /></el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item prop="confirmPassword">
              <el-input
                v-model="forgotForm.confirmPassword"
                type="password"
                placeholder="请确认新密码"
                size="large"
                show-password
                clearable
                @keyup.enter="handleResetPassword"
              >
                <template #prefix>
                  <el-icon><Lock /></el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                size="large"
                class="submit-btn"
                :loading="loading"
                @click="handleResetPassword"
              >
                {{ loading ? '重置中...' : '重置密码' }}
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>

      <!-- 底部链接 -->
      <div class="login-footer">
        <el-link type="info" :underline="false" @click="handleBack">返回系统</el-link>
      </div>
    </div>

    <!-- 制作人信息 -->
    <div class="creator-info">
      <div class="creator-content">
        <div class="creator-text">
          <span class="creator-group">第三组</span>
          <span class="creator-divider">|</span>
          <span class="creator-name">张晋硕</span>
          <span class="creator-divider">|</span>
          <span class="creator-phone">📞 12345678</span>
        </div>
        <div class="social-links">
          <a href="#" class="social-icon douyin" title="抖音" @click.prevent>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path
                d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"
              />
            </svg>
          </a>
          <a href="#" class="social-icon xiaohongshu" title="小红书" @click.prevent>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path
                d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"
              />
            </svg>
          </a>
          <a href="#" class="social-icon bilibili" title="哔哩哔哩" @click.prevent>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path
                d="M17.813 4.653h.854c1.51.054 2.769.578 3.773 1.574 1.004.995 1.524 2.249 1.56 3.76v7.36c-.036 1.51-.556 2.769-1.56 3.773s-2.262 1.524-3.773 1.56H5.333c-1.51-.036-2.769-.556-3.773-1.56S.036 18.858 0 17.347v-7.36c.036-1.511.556-2.765 1.56-3.76 1.004-.996 2.262-1.52 3.773-1.574h.774l-1.174-1.12a1.234 1.234 0 0 1-.373-.906c0-.356.124-.658.373-.907l.027-.027c.267-.249.573-.373.92-.373.347 0 .653.124.92.373L9.653 4.44c.071.071.134.142.187.213h4.267a.836.836 0 0 1 .16-.213l2.853-2.747c.267-.249.573-.373.92-.373.347 0 .662.151.929.4.267.249.391.551.391.907 0 .355-.124.657-.373.906zM5.333 7.24c-.746.018-1.373.276-1.88.773-.506.498-.769 1.13-.786 1.894v7.52c.017.764.28 1.395.786 1.893.507.498 1.134.756 1.88.773h13.334c.746-.017 1.373-.275 1.88-.773.506-.498.769-1.129.786-1.893v-7.52c-.017-.765-.28-1.396-.786-1.894-.507-.497-1.134-.755-1.88-.773zM8 11.107c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c0-.373.129-.689.386-.947.258-.257.574-.386.947-.386zm8 0c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c.017-.391.15-.711.4-.96.249-.249.56-.373.933-.373Z"
              />
            </svg>
          </a>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { User, Lock, Iphone, Message } from '@element-plus/icons-vue'
import { login, register, sendVerificationCode, resetPassword } from '@/api/auth'

// 定义组件名称（多单词）
defineOptions({
  name: 'LoginPage',
})

const router = useRouter()
const activeTab = ref('login')
const loading = ref(false)
const countdown = ref(0)

// 表单引用
const loginFormRef = ref<FormInstance>()
const registerFormRef = ref<FormInstance>()
const forgotFormRef = ref<FormInstance>()

// 登录表单
const loginForm = reactive({
  username: '',
  password: '',
  remember: false,
})

// 注册表单
const registerForm = reactive({
  username: '',
  phone: '',
  password: '',
  confirmPassword: '',
})

// 忘记密码表单
const forgotForm = reactive({
  phone: '',
  code: '',
  newPassword: '',
  confirmPassword: '',
})

// 手机号验证
const validatePhone = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (value && !/^1[3-9]\d{9}$/.test(value)) {
    callback(new Error('请输入正确的手机号'))
  } else {
    callback()
  }
}

// 确认密码验证
const validateConfirmPassword = (form: { password?: string; newPassword?: string }) => {
  return (_rule: unknown, value: string, callback: (error?: Error) => void) => {
    if (value !== form.password && value !== form.newPassword) {
      callback(new Error('两次输入的密码不一致'))
    } else {
      callback()
    }
  }
}

// 登录表单验证规则
const loginRules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在 3 到 20 个字符', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在 6 到 20 个字符', trigger: 'blur' },
  ],
}

// 注册表单验证规则
const registerRules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在 3 到 20 个字符', trigger: 'blur' },
  ],
  phone: [{ validator: validatePhone, trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在 6 到 20 个字符', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    { validator: validateConfirmPassword(registerForm), trigger: 'blur' },
  ],
}

// 忘记密码表单验证规则
const forgotRules: FormRules = {
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { validator: validatePhone, trigger: 'blur' },
  ],
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { len: 6, message: '验证码为6位数字', trigger: 'blur' },
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在 6 到 20 个字符', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    { validator: validateConfirmPassword(forgotForm), trigger: 'blur' },
  ],
}

// 登录处理
const handleLogin = async () => {
  if (!loginFormRef.value) return

  try {
    await loginFormRef.value.validate()
    loading.value = true

    const result = await login({
      username: loginForm.username,
      password: loginForm.password,
    })

    if (result.success) {
      ElMessage.success(result.message)
      router.push('/dashboard')
    } else {
      ElMessage.error(result.message)
    }
  } catch (error) {
    console.error('登录失败:', error)
  } finally {
    loading.value = false
  }
}

// 注册处理
const handleRegister = async () => {
  if (!registerFormRef.value) return

  try {
    await registerFormRef.value.validate()
    loading.value = true

    const result = await register({
      username: registerForm.username,
      password: registerForm.password,
      phone: registerForm.phone || undefined,
    })

    if (result.success) {
      ElMessage.success(result.message)
      // 清空表单
      registerForm.username = ''
      registerForm.phone = ''
      registerForm.password = ''
      registerForm.confirmPassword = ''
      // 切换到登录标签
      activeTab.value = 'login'
    } else {
      ElMessage.error(result.message)
    }
  } catch (error) {
    console.error('注册失败:', error)
  } finally {
    loading.value = false
  }
}

// 发送验证码
const handleSendCode = async () => {
  if (!forgotForm.phone) {
    ElMessage.warning('请先输入手机号')
    return
  }

  if (!/^1[3-9]\d{9}$/.test(forgotForm.phone)) {
    ElMessage.warning('请输入正确的手机号')
    return
  }

  try {
    const result = await sendVerificationCode(forgotForm.phone)

    if (result.success) {
      ElMessage.success(`${result.message}，验证码为: ${result.code}`)
      // 开始倒计时
      countdown.value = 60
      const timer = setInterval(() => {
        countdown.value--
        if (countdown.value <= 0) {
          clearInterval(timer)
        }
      }, 1000)
    } else {
      ElMessage.error(result.message)
    }
  } catch (error) {
    console.error('发送验证码失败:', error)
  }
}

// 重置密码处理
const handleResetPassword = async () => {
  if (!forgotFormRef.value) return

  try {
    await forgotFormRef.value.validate()
    loading.value = true

    const result = await resetPassword({
      phone: forgotForm.phone,
      code: forgotForm.code,
      newPassword: forgotForm.newPassword,
    })

    if (result.success) {
      ElMessage.success(result.message)
      // 清空表单
      forgotForm.phone = ''
      forgotForm.code = ''
      forgotForm.newPassword = ''
      forgotForm.confirmPassword = ''
      // 切换到登录标签
      activeTab.value = 'login'
    } else {
      ElMessage.error(result.message)
    }
  } catch (error) {
    console.error('重置密码失败:', error)
  } finally {
    loading.value = false
  }
}

// 返回系统
const handleBack = () => {
  router.push('/dashboard')
}
</script>

<style scoped>
.login-container {
  width: 100%;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

/* ── 背景图片（无深色遮罩） ── */
.bg-image {
  position: absolute;
  inset: 0;
  /* 老年人陪伴主题 - 温馨关怀 */
  background-image: url('https://img95.699pic.com/photo/60015/4707.jpg_wh860.jpg');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  filter: brightness(1.08) saturate(1.1);
}

.login-card {
  width: 480px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 20px;
  padding: 40px 40px 32px;
  box-shadow:
    0 25px 70px rgba(0, 0, 0, 0.25),
    0 0 0 1px rgba(255, 255, 255, 0.3);
  position: relative;
  z-index: 1;
  animation: card-enter 0.8s cubic-bezier(0.34, 1.56, 0.64, 1);
  backdrop-filter: blur(10px);
}

@keyframes card-enter {
  from {
    opacity: 0;
    transform: translateY(30px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* ── 头部 ── */
.login-header {
  text-align: center;
  margin-bottom: 28px;
}

.logo-wrap {
  display: inline-block;
  margin-bottom: 16px;
}

.logo-svg {
  width: 80px;
  height: 80px;
  filter: drop-shadow(0 4px 12px rgba(16, 185, 129, 0.3));
  animation: logo-float 3s ease-in-out infinite;
}

@keyframes logo-float {
  0%,
  100% {
    transform: translateY(0) rotate(0deg);
  }
  50% {
    transform: translateY(-10px) rotate(5deg);
  }
}

.login-title {
  font-size: 24px;
  font-weight: 800;
  color: #1e293b;
  margin: 0 0 8px 0;
  letter-spacing: 0.5px;
  line-height: 1.3;
}

.login-subtitle {
  font-size: 11px;
  color: #64748b;
  margin: 0;
  letter-spacing: 1px;
  text-transform: uppercase;
  font-weight: 500;
}

/* ── 标签页 ── */
.login-tabs {
  margin-top: 24px;
}

:deep(.el-tabs__header) {
  margin-bottom: 24px;
}

:deep(.el-tabs__nav-wrap::after) {
  height: 1px;
  background-color: #e2e8f0;
}

:deep(.el-tabs__item) {
  font-size: 15px;
  font-weight: 600;
  color: #64748b;
  padding: 0 20px;
}

:deep(.el-tabs__item.is-active) {
  color: #10b981;
}

:deep(.el-tabs__active-bar) {
  background-color: #10b981;
  height: 3px;
}

/* ── 表单 ── */
.auth-form {
  margin-top: 20px;
}

:deep(.el-form-item) {
  margin-bottom: 20px;
}

:deep(.el-input__wrapper) {
  background: #f8fafc !important;
  border: 2px solid #e2e8f0 !important;
  border-radius: 10px;
  box-shadow: none !important;
  transition: all 0.3s ease;
  padding: 10px 14px;
}

:deep(.el-input__wrapper:hover) {
  border-color: #cbd5e1 !important;
  background: #ffffff !important;
}

:deep(.el-input__wrapper.is-focus) {
  border-color: #10b981 !important;
  background: #ffffff !important;
  box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.1) !important;
}

:deep(.el-input__inner) {
  color: #1e293b !important;
  font-size: 14px;
  font-weight: 500;
}

:deep(.el-input__inner::placeholder) {
  color: #94a3b8 !important;
}

:deep(.el-input__prefix) {
  color: #10b981;
}

:deep(.el-input-group__append) {
  background: #f8fafc;
  border: none;
  padding: 0;
}

:deep(.el-input-group__append .el-button) {
  background: transparent;
  border: none;
  color: #10b981;
  font-weight: 600;
  font-size: 13px;
}

:deep(.el-input-group__append .el-button:hover) {
  color: #059669;
}

:deep(.el-input-group__append .el-button.is-disabled) {
  color: #94a3b8;
}

/* 表单选项 */
.form-options {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

:deep(.el-checkbox__label) {
  color: #475569 !important;
  font-size: 14px;
  font-weight: 500;
}

:deep(.el-checkbox__inner) {
  background: #f8fafc !important;
  border-color: #cbd5e1 !important;
  border-width: 2px;
}

:deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
  background: #10b981 !important;
  border-color: #10b981 !important;
}

:deep(.el-link) {
  font-size: 14px;
  font-weight: 500;
}

/* 提交按钮 */
.submit-btn {
  width: 100%;
  height: 48px;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 1px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  border: none;
  border-radius: 10px;
  transition: all 0.3s ease;
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);
}

.submit-btn:hover {
  background: linear-gradient(135deg, #059669 0%, #047857 100%);
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(16, 185, 129, 0.4);
}

.submit-btn:active {
  transform: translateY(0);
}

/* ── 底部 ── */
.login-footer {
  text-align: center;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 2px solid #f1f5f9;
}

/* ── 制作人信息 ── */
.creator-info {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 2;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.6), transparent);
  padding: 24px 20px 20px;
}

.creator-content {
  max-width: 800px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.creator-text {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #e2e8f0;
  font-size: 14px;
  flex-wrap: wrap;
  justify-content: center;
}

.creator-group {
  font-weight: 700;
  color: #10b981;
  font-size: 15px;
}

.creator-name {
  font-weight: 600;
  color: #ffffff;
  font-size: 15px;
}

.creator-phone {
  font-weight: 500;
  color: #cbd5e1;
  font-size: 14px;
}

.creator-divider {
  color: #64748b;
  font-weight: 300;
}

/* 社交媒体图标 */
.social-links {
  display: flex;
  gap: 16px;
  align-items: center;
}

.social-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.3s ease;
  cursor: pointer;
  text-decoration: none;
}

.social-icon svg {
  width: 20px;
  height: 20px;
}

.social-icon.douyin {
  background: rgba(0, 0, 0, 0.6);
  color: #ffffff;
}

.social-icon.douyin:hover {
  background: #000000;
  transform: translateY(-3px) scale(1.1);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
}

.social-icon.xiaohongshu {
  background: rgba(255, 44, 85, 0.15);
  color: #ff2c55;
}

.social-icon.xiaohongshu:hover {
  background: #ff2c55;
  color: #ffffff;
  transform: translateY(-3px) scale(1.1);
  box-shadow: 0 6px 20px rgba(255, 44, 85, 0.4);
}

.social-icon.bilibili {
  background: rgba(0, 161, 214, 0.15);
  color: #00a1d6;
}

.social-icon.bilibili:hover {
  background: #00a1d6;
  color: #ffffff;
  transform: translateY(-3px) scale(1.1);
  box-shadow: 0 6px 20px rgba(0, 161, 214, 0.4);
}

/* ── 响应式 ── */
@media (max-width: 640px) {
  .login-card {
    width: 90%;
    padding: 32px 28px 24px;
  }

  .login-title {
    font-size: 20px;
  }

  .login-subtitle {
    font-size: 10px;
  }

  .creator-text {
    font-size: 12px;
  }

  .creator-group,
  .creator-name {
    font-size: 13px;
  }

  .social-icon {
    width: 32px;
    height: 32px;
  }

  .social-icon svg {
    width: 18px;
    height: 18px;
  }
}

@media (max-width: 480px) {
  .creator-content {
    padding: 0 10px;
  }

  .social-links {
    gap: 12px;
  }
}
</style>
