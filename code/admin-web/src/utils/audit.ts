/** 操作日志模块与动作字典 */

export const MODULE_OPTIONS = [
  { value: 'auth', label: '登录' },
  { value: 'account', label: '后台账号' },
  { value: 'user', label: '用户' },
  { value: 'shop', label: '店铺' },
  { value: 'shop_dish', label: '店铺菜品' },
  { value: 'dish', label: '点单菜品' },
  { value: 'tutorial', label: '教程' },
  { value: 'review', label: '视频审核' },
  { value: 'tag', label: '标签' }
]

export const ACTION_OPTIONS = [
  { value: 'login', label: '登录' },
  { value: 'create', label: '新增' },
  { value: 'update', label: '编辑' },
  { value: 'status', label: '上下架/启停' },
  { value: 'review', label: '标记处理' },
  { value: 'tags', label: '设置标签' },
  { value: 'delete', label: '删除' },
  { value: 'ban', label: '封禁' },
  { value: 'unban', label: '解封' },
  { value: 'reset_password', label: '重置密码' },
  { value: 'approve', label: '审核通过' },
  { value: 'reject', label: '审核驳回' },
  { value: 'offline', label: '下架' }
]

export function moduleText(value: string) {
  return MODULE_OPTIONS.find((item) => item.value === value)?.label ?? value
}

export function actionText(value: string) {
  return ACTION_OPTIONS.find((item) => item.value === value)?.label ?? value
}