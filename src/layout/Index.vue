<template>
  <el-container class="layout-container">
    <!-- 侧边栏 -->
    <el-aside :width="isCollapse ? '64px' : '200px'" class="sidebar">
      <div class="logo">
        <h3 v-if="!isCollapse">酒楼管理系统</h3>
        <h3 v-else>酒楼</h3>
      </div>
      
      <el-menu
        :default-active="activeMenu"
        :collapse="isCollapse"
        :unique-opened="true"
        router
        class="sidebar-menu"
      >
        <template v-for="route in menuRoutes" :key="route.path">
          <!-- 有子菜单 -->
          <el-sub-menu v-if="route.children && route.children.length > 0" :index="route.path">
            <template #title>
              <el-icon><component :is="route.meta?.icon || 'Menu'" /></el-icon>
              <span>{{ route.meta?.title }}</span>
            </template>
            <el-menu-item
              v-for="child in route.children"
              :key="child.path"
              :index="toChildPath(route.path, child.path)"
            >
              <el-icon><component :is="child.meta?.icon || 'Menu'" /></el-icon>
              <span>{{ child.meta?.title }}</span>
            </el-menu-item>
          </el-sub-menu>
          
          <!-- 无子菜单 -->
          <el-menu-item v-else :index="toRootPath(route.path)">
            <el-icon><component :is="route.meta?.icon || 'Menu'" /></el-icon>
            <span>{{ route.meta?.title }}</span>
          </el-menu-item>
        </template>
      </el-menu>
    </el-aside>
    
    <!-- 主内容区 -->
    <el-container>
      <!-- 顶部导航 -->
      <el-header class="header">
        <div class="header-left">
          <el-icon class="collapse-icon" @click="toggleCollapse">
            <component :is="isCollapse ? 'Expand' : 'Fold'" />
          </el-icon>
        </div>
        
        <div class="header-right">
          <el-dropdown @command="handleCommand">
            <span class="user-info">
              <el-icon><User /></el-icon>
              <span>{{ userStore.userInfo?.username }}</span>
              <span class="role-tag">({{ getRoleName(userStore.userInfo?.role) }})</span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      
      <!-- 内容区 -->
      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { getRoleName } from '@/utils/permission'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const isCollapse = ref(false)

function toRootPath(path) {
  if (!path) return '/'
  return path.startsWith('/') ? path : `/${path}`
}

function toChildPath(parent, child) {
  const parentPath = toRootPath(parent).replace(/\/$/, '')
  const childPath = (child || '').replace(/^\//, '')
  return `${parentPath}/${childPath}`
}

// 当前激活的菜单
const activeMenu = computed(() => {
  return route.path
})

// 获取菜单路由（根据权限过滤）
const menuRoutes = computed(() => {
  const routes = router.options.routes.find(r => r.path === '/')?.children || []
  const userRole = userStore.getUserRole()
  
  return routes.filter(route => {
    // 过滤掉登录页
    if (route.path === 'login') return false
    
    // 过滤掉专注制作页（独立路由，不在菜单中显示）
    if (route.path === 'kitchen/order/:id/work' || route.path?.includes('order/:id/work')) {
      return false
    }
    
    // 后厨主管不能看到仪表盘
    if (userRole === 'KITCHEN_MANAGER' && route.path === 'dashboard') {
      return false
    }
    
    // 检查权限
    if (route.meta?.roles && route.meta.roles.length > 0) {
      return route.meta.roles.includes(userRole)
    }
    
    // 如果有子菜单，也要过滤子菜单
    if (route.children) {
      route.children = route.children.filter(child => {
        // 过滤掉隐藏的子菜单（如专注制作页）
        if (child.meta?.hidden) return false
        
        // 检查权限
        if (child.meta?.roles && child.meta.roles.length > 0) {
          return child.meta.roles.includes(userRole)
        }
        return true
      })
      // 如果子菜单都被过滤掉了，这个父菜单也不显示
      return route.children.length > 0
    }
    
    return true
  })
})

// 切换侧边栏折叠
function toggleCollapse() {
  isCollapse.value = !isCollapse.value
}

// 处理下拉菜单命令
function handleCommand(command) {
  if (command === 'logout') {
    ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }).then(() => {
      userStore.logout()
      ElMessage.success('已退出登录')
      router.push('/login')
    }).catch(() => {})
  }
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
  background: var(--bg-app);
}

.sidebar {
  background: linear-gradient(180deg, #ffffff 0%, #f6f7fb 65%, #f3f4f7 100%);
  transition: width 0.3s;
  overflow: hidden;
  border-right: 1px solid #e4e7ed;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: linear-gradient(135deg, #ffffff, #f7f3e7);
  color: #303133;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 1px;
  border-bottom: 1px solid #e4e7ed;
}

.logo::before {
  content: '酒';
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background-image: linear-gradient(135deg, var(--color-gold), var(--color-gold-dark));
  color: #111827;
  font-size: 15px;
  box-shadow: 0 10px 26px rgba(212, 175, 55, 0.45);
}

.sidebar-menu {
  border: none;
  background: transparent;
  height: calc(100vh - 60px);
  overflow-y: auto;
}

.sidebar-menu :deep(.el-menu-item),
.sidebar-menu :deep(.el-sub-menu__title) {
  color: #606266;
  font-size: 13px;
}

.sidebar-menu :deep(.el-menu-item:hover),
.sidebar-menu :deep(.el-sub-menu__title:hover) {
  background: linear-gradient(90deg, #f5f7fa, #fef9e7);
  color: #303133;
}

.sidebar-menu :deep(.el-menu-item.is-active) {
  background: linear-gradient(90deg, #fef9e7, #fffdf5);
  color: #303133;
  font-weight: 600;
}

.sidebar-menu :deep(.el-menu-item.is-active .el-icon),
.sidebar-menu :deep(.el-menu-item.is-active span) {
  color: #111827;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: linear-gradient(135deg, #ffffff, #f8fafc);
  border-bottom: 1px solid #e4e7ed;
  padding: 0 20px;
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08);
}

.header-left {
  display: flex;
  align-items: center;
}

.collapse-icon {
  font-size: 20px;
  cursor: pointer;
  color: #606266;
}

.collapse-icon:hover {
  color: var(--color-gold-dark);
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  cursor: pointer;
  color: #606266;
  font-size: 13px;
}

.user-info .el-icon {
  margin-right: 6px;
}

.role-tag {
  margin-left: 6px;
  color: #909399;
  font-size: 12px;
}

.main-content {
  padding: 18px 20px 22px;
  min-height: calc(100vh - 60px);
  background: var(--bg-app);
}
</style>
