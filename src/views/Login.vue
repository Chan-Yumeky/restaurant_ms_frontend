<template>
  <div class="login-page">
    <div class="bg-pattern" aria-hidden="true"></div>

    <div class="login-shell">
      <div class="brand-side">
        <div class="seal" aria-hidden="true">酒</div>
        <div class="brand-title">
          <div class="cn">酒楼管理系统</div>
          <div class="en">Restaurant Management System</div>
        </div>
        <div class="brand-desc">
          以现代管理之“简”，承中式酒楼之“雅”
        </div>
      </div>

      <div class="form-side">
        <div class="form-title">
          <div class="h">欢迎登录</div>
          <div class="sub">请使用员工账号进入后台</div>
        </div>

        <el-form
          ref="loginFormRef"
          :model="loginForm"
          :rules="loginRules"
          class="login-form"
          @submit.prevent="handleLogin"
        >
          <el-form-item prop="username">
            <el-input
              v-model="loginForm.username"
              placeholder="用户名"
              size="large"
              prefix-icon="User"
              clearable
            />
          </el-form-item>

          <el-form-item prop="password">
            <el-input
              v-model="loginForm.password"
              type="password"
              placeholder="密码"
              size="large"
              prefix-icon="Lock"
              show-password
              @keyup.enter="handleLogin"
            />
          </el-form-item>

          <el-form-item class="btn-row">
            <el-button
              type="primary"
              size="large"
              class="login-button"
              :loading="loading"
              @click="handleLogin"
            >
              {{ loading ? '登录中...' : '登录' }}
            </el-button>
          </el-form-item>
        </el-form>

        <div class="login-tips">
          <div class="tips-title">测试账号</div>
          <div class="tips-grid">
            <div class="tips-item"><span class="k">admin</span><span class="v">admin123（店长）</span></div>
            <div class="tips-item"><span class="k">manager</span><span class="v">admin123（楼面经理）</span></div>
            <div class="tips-item"><span class="k">finance</span><span class="v">admin123（财务主管）</span></div>
            <div class="tips-item"><span class="k">kitchen</span><span class="v">admin123（后厨主管）</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { authApi } from '@/api/operation'
import { useUserStore } from '@/stores/user'
import { jwtDecode } from 'jwt-decode'

const router = useRouter()
const userStore = useUserStore()

const loginFormRef = ref(null)
const loading = ref(false)

const loginForm = reactive({
  username: '',
  password: '',
})

const loginRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
  ],
}

// 解析JWT Token获取用户信息
function parseToken(token) {
  try {
    const decoded = jwtDecode(token)
    return {
      userId: decoded.userId,
      username: decoded.username,
      role: decoded.role,
    }
  } catch (error) {
    console.error('解析Token失败:', error)
    return null
  }
}

// 登录
async function handleLogin() {
  if (!loginFormRef.value) return
  
  await loginFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    loading.value = true
    
    try {
      const response = await authApi.login(loginForm.username, loginForm.password)
      
      // 登录接口返回的token在message字段中
      const token = response.message
      
      if (!token) {
        ElMessage.error('登录失败，未获取到Token')
        return
      }
      
      // 解析token获取用户信息
      const userInfo = parseToken(token)
      
      if (!userInfo) {
        ElMessage.error('登录失败，Token解析错误')
        return
      }
      
      // 保存token和用户信息
      userStore.login(token, userInfo)
      
      ElMessage.success('登录成功')
      
      // 跳转到首页
      router.push('/')
    } catch (error) {
      console.error('登录失败:', error)
      ElMessage.error(error.message || '登录失败，请检查用户名和密码')
    } finally {
      loading.value = false
    }
  })
}
</script>

<style scoped>
.login-page {
  position: relative;
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 28px;
  background: radial-gradient(1200px 600px at 10% 10%, rgba(212, 175, 55, 0.18), transparent 60%),
    radial-gradient(900px 500px at 90% 15%, rgba(120, 175, 220, 0.18), transparent 55%),
    linear-gradient(135deg, #0b0f16 0%, #111827 40%, #0b1220 100%);
  overflow: hidden;
}

.bg-pattern {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.9;
  background-image:
    radial-gradient(circle at 25px 25px, rgba(255, 255, 255, 0.05) 2px, transparent 2px),
    radial-gradient(circle at 75px 75px, rgba(212, 175, 55, 0.06) 1.5px, transparent 2px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(0deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 100px 100px, 120px 120px, 50px 50px, 50px 50px;
  mask-image: radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0.85), transparent 70%);
}

.login-shell {
  position: relative;
  width: min(980px, 100%);
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.10);
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(14px);
  overflow: hidden;
}

.brand-side {
  padding: 44px 46px;
  border-right: 1px solid rgba(255, 255, 255, 0.10);
  background:
    radial-gradient(800px 380px at 20% 10%, rgba(212, 175, 55, 0.22), transparent 60%),
    radial-gradient(700px 380px at 90% 30%, rgba(120, 175, 220, 0.14), transparent 55%);
}

.seal {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.95), rgba(184, 148, 31, 0.95));
  color: rgba(15, 23, 42, 0.98);
  font-weight: 800;
  letter-spacing: 2px;
  box-shadow: 0 16px 40px rgba(212, 175, 55, 0.28);
  user-select: none;
}

.brand-title {
  margin-top: 18px;
}

.brand-title .cn {
  color: rgba(255, 255, 255, 0.92);
  font-size: 30px;
  font-weight: 700;
  letter-spacing: 1px;
}

.brand-title .en {
  margin-top: 8px;
  color: rgba(255, 255, 255, 0.62);
  font-size: 13px;
  letter-spacing: 0.6px;
}

.brand-desc {
  margin-top: 18px;
  color: rgba(255, 255, 255, 0.72);
  font-size: 14px;
  line-height: 1.8;
  max-width: 420px;
}

.form-side {
  padding: 40px 40px 34px;
  background: rgba(17, 24, 39, 0.28);
}

.form-title .h {
  color: rgba(255, 255, 255, 0.92);
  font-size: 20px;
  font-weight: 700;
}

.form-title .sub {
  margin-top: 8px;
  color: rgba(255, 255, 255, 0.62);
  font-size: 13px;
}

.login-form {
  margin-top: 22px;
}

.btn-row {
  margin-top: 6px;
}

.login-button {
  width: 100%;
  height: 44px;
  border-radius: 12px;
  font-weight: 700;
  letter-spacing: 1px;
  box-shadow: 0 12px 30px rgba(212, 175, 55, 0.22);
}

.login-tips {
  margin-top: 18px;
  padding: 14px 14px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.10);
}

.tips-title {
  color: rgba(255, 255, 255, 0.78);
  font-size: 12px;
  margin-bottom: 10px;
}

.tips-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}

.tips-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: rgba(255, 255, 255, 0.68);
  font-size: 12px;
}

.tips-item .k {
  color: rgba(255, 255, 255, 0.92);
  font-weight: 700;
}

.tips-item .v {
  color: rgba(255, 255, 255, 0.68);
}

/* Element Plus 输入框在暗色背景下的可读性 */
:deep(.el-input__wrapper) {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.10);
  box-shadow: none;
}

:deep(.el-input__inner) {
  color: rgba(255, 255, 255, 0.92);
}

:deep(.el-input__inner::placeholder) {
  color: rgba(255, 255, 255, 0.45);
}

:deep(.el-form-item) {
  margin-bottom: 14px;
}

@media (max-width: 900px) {
  .login-shell {
    grid-template-columns: 1fr;
  }
  .brand-side {
    border-right: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.10);
    padding: 34px 28px;
  }
  .form-side {
    padding: 28px;
  }
}
</style>
