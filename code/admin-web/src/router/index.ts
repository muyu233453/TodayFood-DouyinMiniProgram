import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import MainLayout from '@/layouts/MainLayout.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/',
    component: MainLayout,
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '工作台' }
      },
      {
        path: 'user',
        name: 'user',
        component: () => import('@/views/user/index.vue'),
        meta: { title: '用户管理' }
      },
      {
        path: 'store',
        name: 'store',
        component: () => import('@/views/store/index.vue'),
        meta: { title: '店铺管理' }
      },
      {
        path: 'material',
        name: 'material',
        component: () => import('@/views/material/index.vue'),
        meta: { title: '教程菜品库管理' }
      },
      {
        path: 'review',
        name: 'review',
        component: () => import('@/views/review/index.vue'),
        meta: { title: '视频审核' }
      },
      {
        path: 'adminuser',
        name: 'adminuser',
        component: () => import('@/views/adminuser/index.vue'),
        meta: { title: '后台账号', requiresSuperAdmin: true }
      },
      {
        path: 'auditlog',
        name: 'auditlog',
        component: () => import('@/views/auditlog/index.vue'),
        meta: { title: '操作日志', requiresSuperAdmin: true }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.path !== '/login' && !auth.isLoggedIn) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (to.path === '/login' && auth.isLoggedIn) {
    return '/dashboard'
  }
  if (to.meta.requiresSuperAdmin && !auth.isSuperAdmin) {
    return '/dashboard'
  }
  return true
})

router.afterEach((to) => {
  const title = to.meta.title as string | undefined
  document.title = title ? `${title} - 今天吃什么管理后台` : '今天吃什么管理后台'
})

export default router