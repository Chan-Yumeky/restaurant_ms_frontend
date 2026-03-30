import request from '@/utils/request'

// 认证相关
export const authApi = {
  // 登录
  login(username, password) {
    const formData = new URLSearchParams()
    formData.append('username', username)
    formData.append('password', password)
    return request({
      url: '/operation/auth/login',
      method: 'post',
      data: formData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })
  },
}

// 桌位管理
export const tableApi = {
  // 查询所有桌位
  getTableList() {
    return request({
      url: '/operation/table/list',
      method: 'get',
    })
  },
  
  // 根据ID查询桌位
  getTableById(id) {
    return request({
      url: `/operation/table/${id}`,
      method: 'get',
    })
  },
  
  // 根据场地ID查询桌位列表
  getTablesByVenueId(venueId) {
    return request({
      url: `/operation/table/venue/${venueId}`,
      method: 'get',
    })
  },
  
  // 根据状态查询桌位列表
  getTablesByStatus(status) {
    return request({
      url: `/operation/table/status/${status}`,
      method: 'get',
    })
  },
  
  // 更新单个桌位状态
  updateTableStatus(data) {
    return request({
      url: '/operation/table/status',
      method: 'post',
      data,
    })
  },
  
  // 批量更新桌位状态
  batchUpdateTableStatus(data) {
    return request({
      url: '/operation/table/status/batch',
      method: 'post',
      data,
    })
  },
}

// 场地管理
export const venueApi = {
  // 查询所有场地
  getVenueList() {
    return request({
      url: '/operation/venue/list',
      method: 'get',
    })
  },
  
  // 根据ID查询场地
  getVenueById(id) {
    return request({
      url: `/operation/venue/${id}`,
      method: 'get',
    })
  },
}

// 订单管理
export const orderApi = {
  // 创建订单
  createOrder(data) {
    return request({
      url: '/operation/order/create',
      method: 'post',
      data,
    })
  },
  
  // 查询订单列表
  getOrderList(params) {
    return request({
      url: '/operation/order/list',
      method: 'get',
      params,
    })
  },
  
  // 查询订单详情
  getOrderDetail(orderId) {
    return request({
      url: `/operation/order/${orderId}`,
      method: 'get',
    })
  },
  
  // 订单支付（文档更新为 JSON 请求体：paymentMethod + 可选 couponId）
  // 向后兼容：第二个参数如果是字符串，按 paymentMethod 处理
  payOrder(orderId, payload = { paymentMethod: 'WECHAT' }) {
    const body = typeof payload === 'string'
      ? { paymentMethod: payload }
      : { paymentMethod: 'WECHAT', ...payload }

    return request({
      url: `/operation/order/${orderId}/pay`,
      method: 'post',
      data: body,
    })
  },

  // 支付试算（不落库）
  previewOrderPayment(orderId, payload = {}) {
    return request({
      url: `/operation/order/${orderId}/payment/preview`,
      method: 'post',
      data: payload,
    })
  },
  
  // 取消订单
  cancelOrder(orderId, reason) {
    return request({
      url: `/operation/order/${orderId}/cancel`,
      method: 'post',
      params: { reason },
    })
  },
}

// 菜单管理
export const menuApi = {
  // 查询菜单列表
  getMenuList(params) {
    return request({
      url: '/operation/menu/list',
      method: 'get',
      params,
    })
  },

  // 管理端查询菜品列表（包含下架）
  getManageMenuList(params) {
    return request({
      url: '/operation/menu/manage/list',
      method: 'get',
      params,
    })
  },

  // 管理端按ID查询菜品
  getMenuById(id) {
    return request({
      url: `/operation/menu/${id}`,
      method: 'get',
    })
  },

  // 管理端新增菜品
  createMenu(data) {
    return request({
      url: '/operation/menu/create',
      method: 'post',
      data,
    })
  },

  // 管理端更新菜品
  updateMenu(id, data) {
    return request({
      url: `/operation/menu/${id}`,
      method: 'put',
      data,
    })
  },

  // 管理端菜品上下架
  updateMenuStatus(id, status) {
    return request({
      url: `/operation/menu/${id}/status`,
      method: 'post',
      params: { status },
    })
  },

  // 管理端删除菜品
  deleteMenu(id) {
    return request({
      url: `/operation/menu/${id}`,
      method: 'delete',
    })
  },

  // 查询菜品分类列表（启用）
  getCategoryList() {
    return request({
      url: '/operation/menu/category/list',
      method: 'get',
    })
  },

  // 管理端查询全部分类（包含禁用）
  getManageCategoryList() {
    return request({
      url: '/operation/menu/category/manage/list',
      method: 'get',
    })
  },

  // 管理端新增分类
  createCategory(data) {
    return request({
      url: '/operation/menu/category/create',
      method: 'post',
      data,
    })
  },

  // 管理端更新分类
  updateCategory(id, data) {
    return request({
      url: `/operation/menu/category/${id}`,
      method: 'put',
      data,
    })
  },

  // 管理端分类启停
  updateCategoryStatus(id, status) {
    return request({
      url: `/operation/menu/category/${id}/status`,
      method: 'post',
      params: { status },
    })
  },

  // 管理端删除分类
  deleteCategory(id) {
    return request({
      url: `/operation/menu/category/${id}`,
      method: 'delete',
    })
  },
}

// 仪表盘（使用实际存在的接口组合数据）
export const dashboardApi = {
  // 获取仪表盘数据（通过组合多个接口）
  async getDashboardData(userRole = null) {
    try {
      // 获取所有桌位数据
      const tablesResponse = await tableApi.getTableList()
      const tables = tablesResponse.data || []
      
      // 获取空闲桌位
      const freeTablesResponse = await tableApi.getTablesByStatus('FREE')
      const freeTables = freeTablesResponse.data || []
      
      // 获取今日订单数据
      const today = new Date().toISOString().split('T')[0] // YYYY-MM-DD
      let todayOrders = 0
      let todayRevenue = 0
      
      // 检查是否有订单查询权限（后厨主管有专门的后厨订单接口，不需要运营订单接口）
      const hasOrderPermission = userRole && ['FLOOR_MANAGER', 'STORE_MANAGER', 'BOSS', 'FINANCE_MANAGER'].includes(userRole)
      
      if (hasOrderPermission) {
        try {
          const ordersResponse = await orderApi.getOrderList({
            startDate: today,
            endDate: today,
          })
          const todayOrdersList = ordersResponse.data || []
          todayOrders = todayOrdersList.length
          // 计算今日收入（已支付的订单）
          todayRevenue = todayOrdersList
            .filter(order => order.status === 'PAID' || order.status === 'COMPLETED')
            .reduce((sum, order) => sum + (order.totalAmount || 0), 0)
        } catch (error) {
          // 403 错误不显示警告，因为可能是权限问题
          if (error.response?.status !== 403) {
            console.warn('获取今日订单数据失败:', error)
          }
          // 如果获取失败，使用默认值
        }
      }
      
      // 计算统计数据
      return {
        code: 200,
        data: {
          totalTables: tables.length,
          freeTables: freeTables.length,
          reservedTables: tables.filter(t => t.status === 'RESERVED').length,
          occupiedTables: tables.filter(t => t.status === 'OCCUPIED').length,
          lockedTables: tables.filter(t => t.status === 'LOCKED_BY_BANQUET').length,
          todayOrders,
          todayRevenue,
        },
      }
    } catch (error) {
      // 如果获取失败，返回默认值
      return {
        code: 200,
        data: {
          totalTables: 0,
          freeTables: 0,
          reservedTables: 0,
          occupiedTables: 0,
          lockedTables: 0,
          todayOrders: 0,
          todayRevenue: 0,
        },
      }
    }
  },
}
