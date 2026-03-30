/**
 * 权限工具函数
 */

// 角色定义
export const ROLES = {
  BOSS: 'BOSS',
  STORE_MANAGER: 'STORE_MANAGER',
  FLOOR_MANAGER: 'FLOOR_MANAGER',
  FINANCE_MANAGER: 'FINANCE_MANAGER',
  KITCHEN_MANAGER: 'KITCHEN_MANAGER',
}

// 角色名称映射
export const ROLE_NAMES = {
  [ROLES.BOSS]: '老板',
  [ROLES.STORE_MANAGER]: '店长',
  [ROLES.FLOOR_MANAGER]: '楼面经理',
  [ROLES.FINANCE_MANAGER]: '财务主管',
  [ROLES.KITCHEN_MANAGER]: '后厨主管',
}

/**
 * 检查用户是否有指定角色
 * @param {string} userRole - 用户角色
 * @param {string[]} requiredRoles - 需要的角色列表
 * @returns {boolean}
 */
export function hasRole(userRole, requiredRoles) {
  if (!requiredRoles || requiredRoles.length === 0) return true
  return requiredRoles.includes(userRole)
}

/**
 * 根据角色过滤菜单
 * @param {Array} menus - 菜单列表
 * @param {string} userRole - 用户角色
 * @returns {Array}
 */
export function filterMenusByRole(menus, userRole) {
  return menus.filter(menu => {
    if (menu.roles && menu.roles.length > 0) {
      return hasRole(userRole, menu.roles)
    }
    return true
  })
}

/**
 * 获取角色显示名称
 * @param {string} role - 角色代码
 * @returns {string}
 */
export function getRoleName(role) {
  return ROLE_NAMES[role] || role
}
