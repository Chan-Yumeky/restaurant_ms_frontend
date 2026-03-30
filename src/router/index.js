import { createRouter, createWebHistory } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录', requiresAuth: false },
  },
  {
    path: '/',
    component: () => import('@/layout/Index.vue'),
    redirect: '/dashboard',
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '仪表盘', icon: 'Odometer' },
      },
      // 运营监控模块
      {
        path: 'operation',
        name: 'Operation',
        redirect: '/operation/tables',
        meta: { title: '运营监控', icon: 'Monitor', roles: ['STORE_MANAGER', 'FLOOR_MANAGER', 'BOSS', 'FINANCE_MANAGER'] },
        children: [
          {
            path: 'tables',
            name: 'Tables',
            component: () => import('@/views/operation/Tables.vue'),
            meta: { title: '桌位管理', icon: 'Grid', roles: ['STORE_MANAGER', 'FLOOR_MANAGER', 'BOSS'] },
          },
          {
            path: 'orders',
            name: 'Orders',
            component: () => import('@/views/operation/Orders.vue'),
            meta: { title: '散客订单', icon: 'Document', roles: ['STORE_MANAGER', 'FLOOR_MANAGER', 'BOSS', 'FINANCE_MANAGER'] },
          },
          {
            path: 'menu',
            name: 'MenuManagement',
            component: () => import('@/views/operation/Menu.vue'),
            meta: { title: '菜品管理', icon: 'Dish', roles: ['STORE_MANAGER', 'FLOOR_MANAGER', 'BOSS'] },
          },
          {
            path: 'menu-categories',
            name: 'MenuCategories',
            component: () => import('@/views/operation/MenuCategories.vue'),
            meta: { title: '分类管理', icon: 'CollectionTag', roles: ['STORE_MANAGER', 'FLOOR_MANAGER', 'BOSS'] },
          },
        ],
      },
      // 婚宴管理模块
      {
        path: 'banquet',
        name: 'Banquet',
        redirect: '/banquet/bookings',
        meta: { title: '婚宴管理', icon: 'Calendar', roles: ['STORE_MANAGER', 'FLOOR_MANAGER', 'BOSS'] },
        children: [
          {
            path: 'bookings',
            name: 'BanquetBookings',
            component: () => import('@/views/banquet/Bookings.vue'),
            meta: { title: '婚宴预订', icon: 'Calendar' },
          },
          {
            path: 'orders',
            name: 'BanquetOrders',
            component: () => import('@/views/banquet/Orders.vue'),
            meta: { title: '婚宴订单', icon: 'Document' },
          },
          {
            path: 'casual-reservations',
            name: 'CasualReservations',
            component: () => import('@/views/banquet/CasualReservations.vue'),
            meta: { title: '散客预订', icon: 'Calendar' },
          },
          {
            path: 'venue-calendar',
            name: 'VenueCalendar',
            component: () => import('@/views/banquet/VenueCalendar.vue'),
            meta: { title: '锁厅日历', icon: 'Calendar' },
          },
        ],
      },
      // 财务管理模块
      {
        path: 'finance',
        name: 'Finance',
        redirect: '/finance/revenue',
        meta: { title: '财务管理', icon: 'Money', roles: ['STORE_MANAGER', 'FINANCE_MANAGER', 'BOSS'] },
        children: [
          {
            path: 'revenue',
            name: 'Revenue',
            component: () => import('@/views/finance/Revenue.vue'),
            meta: { title: '收入统计', icon: 'TrendCharts' },
          },
          {
            path: 'reports',
            name: 'Reports',
            component: () => import('@/views/finance/Reports.vue'),
            meta: { title: '财务报表', icon: 'Document' },
          },
        ],
      },
      // 后厨管理模块
      {
        path: 'kitchen',
        name: 'Kitchen',
        redirect: '/kitchen/screen',
        meta: { title: '后厨管理', icon: 'Food', roles: ['STORE_MANAGER', 'KITCHEN_MANAGER'] },
        children: [
          {
            path: 'screen',
            name: 'KitchenScreen',
            component: () => import('@/views/kitchen/KitchenScreen.vue'),
            meta: { title: '厨房大屏', icon: 'Monitor' },
          },
          {
            path: 'orders',
            name: 'KitchenOrders',
            component: () => import('@/views/kitchen/Orders.vue'),
            meta: { title: '订单管理', icon: 'Document' },
          },
        ],
      },
      // 专注制作页（独立路由，不在菜单中显示）
      {
        path: 'kitchen/order/:id/work',
        name: 'OrderWork',
        component: () => import('@/views/kitchen/OrderWork.vue'),
        meta: { title: '专注制作', requiresAuth: true, roles: ['STORE_MANAGER', 'KITCHEN_MANAGER'] },
      },
      // 供应链管理模块
      {
        path: 'supply',
        name: 'Supply',
        redirect: '/supply/inventory',
        meta: { title: '供应链管理', icon: 'Box', roles: ['STORE_MANAGER', 'KITCHEN_MANAGER'] },
        children: [
          {
            path: 'inventory',
            name: 'Inventory',
            component: () => import('@/views/supply/Inventory.vue'),
            meta: { title: '库存管理', icon: 'Box' },
          },
          {
            path: 'bom',
            name: 'BOM',
            component: () => import('@/views/supply/BOM.vue'),
            meta: { title: 'BOM配方', icon: 'Document' },
          },
          {
            path: 'ingredients',
            name: 'Ingredients',
            component: () => import('@/views/supply/Ingredients.vue'),
            meta: { title: '原材料管理', icon: 'Box' },
          },
        ],
      },
      // 会员管理模块
      {
        path: 'member',
        name: 'Member',
        redirect: '/member/list',
        meta: { title: '会员管理', icon: 'User', roles: ['STORE_MANAGER', 'BOSS'] },
        children: [
          {
            path: 'list',
            name: 'MemberList',
            component: () => import('@/views/member/List.vue'),
            meta: { title: '会员列表', icon: 'User' },
          },
          {
            path: 'coupons',
            name: 'Coupons',
            component: () => import('@/views/member/Coupons.vue'),
            meta: { title: '优惠券管理', icon: 'Ticket' },
          },
        ],
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

// 路由守卫
router.beforeEach((to, from) => {
  const userStore = useUserStore()
  
  // 检查是否需要登录
  if (to.meta.requiresAuth !== false) {
    if (!userStore.isLoggedIn()) {
      return '/login'
    }
    
    const userRole = userStore.getUserRole()
    
    // 后厨主管访问根路径时，重定向到厨房大屏
    if (to.path === '/' && userRole === 'KITCHEN_MANAGER') {
      return '/kitchen/screen'
    }
    
    // 后厨主管不能访问仪表盘，重定向到厨房大屏
    if (userRole === 'KITCHEN_MANAGER' && to.path === '/dashboard') {
      return '/kitchen/screen'
    }
    
    // 检查权限
    if (to.meta.roles && to.meta.roles.length > 0) {
      if (!to.meta.roles.includes(userRole)) {
        ElMessage.warning('权限不足，无法访问该页面')
        // 后厨主管重定向到厨房大屏，其他角色重定向到仪表盘
        return userRole === 'KITCHEN_MANAGER' ? '/kitchen/screen' : (from.path || '/dashboard')
      }
    }
  }
  
  // 如果已登录，访问登录页则跳转到首页
  if (to.path === '/login' && userStore.isLoggedIn()) {
    const userRole = userStore.getUserRole()
    // 后厨主管跳转到厨房大屏，其他角色跳转到仪表盘
    return userRole === 'KITCHEN_MANAGER' ? '/kitchen/screen' : '/dashboard'
  }
})

export default router
