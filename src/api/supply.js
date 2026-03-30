import request from '@/utils/request'

// BOM配方管理
export const bomApi = {
  // 查询所有BOM配方
  getBomList() {
    return request({
      url: '/supply/bom/list',
      method: 'get',
    })
  },
  
  // 根据菜品ID查询BOM配方
  getBomByMenuItemId(menuItemId) {
    return request({
      url: `/supply/bom/menu-item/${menuItemId}`,
      method: 'get',
    })
  },
  
  // 根据原材料ID查询BOM配方
  getBomByIngredientId(ingredientId) {
    return request({
      url: `/supply/bom/ingredient/${ingredientId}`,
      method: 'get',
    })
  },
  
  // 创建BOM配方
  createBom(data) {
    return request({
      url: '/supply/bom/create',
      method: 'post',
      data,
    })
  },
  
  // 更新BOM配方
  updateBom(id, data) {
    return request({
      url: `/supply/bom/${id}`,
      method: 'put',
      data,
    })
  },
  
  // 删除BOM配方
  deleteBom(id) {
    return request({
      url: `/supply/bom/${id}`,
      method: 'delete',
    })
  },
}

// 原材料管理
export const ingredientApi = {
  // 查询所有原材料
  getIngredientList() {
    return request({
      url: '/supply/ingredient/list',
      method: 'get',
    })
  },
  
  // 根据ID查询原材料
  getIngredientById(id) {
    return request({
      url: `/supply/ingredient/${id}`,
      method: 'get',
    })
  },
  
  // 创建原材料
  createIngredient(data) {
    return request({
      url: '/supply/ingredient/create',
      method: 'post',
      data,
    })
  },
  
  // 更新原材料
  updateIngredient(id, data) {
    return request({
      url: `/supply/ingredient/${id}`,
      method: 'put',
      data,
    })
  },
  
  // 删除原材料
  deleteIngredient(id) {
    return request({
      url: `/supply/ingredient/${id}`,
      method: 'delete',
    })
  },
  
  // 调整库存
  adjustStock(id, quantity, type, reason) {
    return request({
      url: `/supply/ingredient/${id}/adjust-stock`,
      method: 'post',
      params: { quantity, type, reason },
    })
  },
}

// 库存查询（无需权限）
export const inventoryApi = {
  // BOM自动扣减
  deductInventory(data) {
    return request({
      url: '/supply/inventory/deduct',
      method: 'post',
      data,
    })
  },
  
  // 查看全部原材料库存
  getInventoryList() {
    return request({
      url: '/supply/inventory/list',
      method: 'get',
    })
  },
  
  // 查看低库存原材料
  getLowStockList() {
    return request({
      url: '/supply/inventory/low-stock',
      method: 'get',
    })
  },
}
