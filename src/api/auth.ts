// ============================================================
// 用户认证 API - 模拟后端接口
// ============================================================

export interface User {
  id: string
  username: string
  password: string
  phone?: string
  createdAt: string
}

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  username: string
  password: string
  phone?: string
}

export interface ResetPasswordRequest {
  phone: string
  code: string
  newPassword: string
}

// 模拟数据库（使用 localStorage）
const DB_KEY = 'webgis_users'

// 获取所有用户
function getUsers(): User[] {
  const data = localStorage.getItem(DB_KEY)
  return data ? JSON.parse(data) : []
}

// 保存用户
function saveUsers(users: User[]) {
  localStorage.setItem(DB_KEY, JSON.stringify(users))
}

// 初始化默认用户
function initDefaultUsers() {
  const users = getUsers()
  if (users.length === 0) {
    const defaultUser: User = {
      id: '1',
      username: 'admin',
      password: '123456',
      phone: '13800138000',
      createdAt: new Date().toISOString(),
    }
    saveUsers([defaultUser])
  }
}

initDefaultUsers()

// 登录
export async function login(
  data: LoginRequest,
): Promise<{ success: boolean; message: string; user?: User }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const users = getUsers()
      const user = users.find((u) => u.username === data.username && u.password === data.password)

      if (user) {
        // 保存登录状态
        localStorage.setItem('current_user', JSON.stringify(user))
        resolve({
          success: true,
          message: '登录成功',
          user: { ...user, password: '' }, // 不返回密码
        })
      } else {
        resolve({
          success: false,
          message: '用户名或密码错误',
        })
      }
    }, 800)
  })
}

// 注册
export async function register(
  data: RegisterRequest,
): Promise<{ success: boolean; message: string }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const users = getUsers()

      // 检查用户名是否已存在
      if (users.some((u) => u.username === data.username)) {
        resolve({
          success: false,
          message: '用户名已存在',
        })
        return
      }

      // 检查手机号是否已存在
      if (data.phone && users.some((u) => u.phone === data.phone)) {
        resolve({
          success: false,
          message: '手机号已被注册',
        })
        return
      }

      // 创建新用户
      const newUser: User = {
        id: Date.now().toString(),
        username: data.username,
        password: data.password,
        phone: data.phone,
        createdAt: new Date().toISOString(),
      }

      users.push(newUser)
      saveUsers(users)

      resolve({
        success: true,
        message: '注册成功',
      })
    }, 800)
  })
}

// 发送验证码（模拟）
export async function sendVerificationCode(
  phone: string,
): Promise<{ success: boolean; message: string; code?: string }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const users = getUsers()
      const user = users.find((u) => u.phone === phone)

      if (!user) {
        resolve({
          success: false,
          message: '该手机号未注册',
        })
        return
      }

      // 生成6位随机验证码
      const code = Math.floor(100000 + Math.random() * 900000).toString()

      // 保存验证码（实际应该保存到服务器，这里用 sessionStorage 模拟）
      sessionStorage.setItem(`verify_code_${phone}`, code)
      sessionStorage.setItem(`verify_code_time_${phone}`, Date.now().toString())

      console.log(`[模拟短信] 手机号: ${phone}, 验证码: ${code}`)

      resolve({
        success: true,
        message: '验证码已发送',
        code, // 实际生产环境不应返回验证码
      })
    }, 1000)
  })
}

// 重置密码
export async function resetPassword(
  data: ResetPasswordRequest,
): Promise<{ success: boolean; message: string }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const savedCode = sessionStorage.getItem(`verify_code_${data.phone}`)
      const savedTime = sessionStorage.getItem(`verify_code_time_${data.phone}`)

      if (!savedCode || !savedTime) {
        resolve({
          success: false,
          message: '请先获取验证码',
        })
        return
      }

      // 检查验证码是否过期（5分钟）
      const now = Date.now()
      const codeTime = parseInt(savedTime)
      if (now - codeTime > 5 * 60 * 1000) {
        resolve({
          success: false,
          message: '验证码已过期',
        })
        return
      }

      // 验证验证码
      if (savedCode !== data.code) {
        resolve({
          success: false,
          message: '验证码错误',
        })
        return
      }

      // 更新密码
      const users = getUsers()
      const userIndex = users.findIndex((u) => u.phone === data.phone)

      if (userIndex === -1) {
        resolve({
          success: false,
          message: '用户不存在',
        })
        return
      }

      users[userIndex].password = data.newPassword
      saveUsers(users)

      // 清除验证码
      sessionStorage.removeItem(`verify_code_${data.phone}`)
      sessionStorage.removeItem(`verify_code_time_${data.phone}`)

      resolve({
        success: true,
        message: '密码重置成功',
      })
    }, 800)
  })
}

// 获取当前登录用户
export function getCurrentUser(): User | null {
  const data = localStorage.getItem('current_user')
  return data ? JSON.parse(data) : null
}

// 退出登录
export function logout() {
  localStorage.removeItem('current_user')
}
