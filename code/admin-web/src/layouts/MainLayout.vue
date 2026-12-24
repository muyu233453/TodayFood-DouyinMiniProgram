<template>
  <el-container class="layout">
    <el-aside width="220px" class="aside">
      <div class="brand">
        <span class="brand-logo">吃</span>
        <div class="brand-text">
          <strong>今天吃什么</strong>
          <span>管理后台</span>
        </div>
      </div>
      <el-menu
        :default-active="activeMenu"
        router
        class="menu"
        background-color="transparent"
        text-color="#c9ced6"
        active-text-color="#ffffff"
      >
        <el-menu-item v-for="item in topMenuItems" :key="item.path" :index="item.path">
          <el-icon><component :is="item.icon" /></el-icon>
          <span>{{ item.title }}</span>
        </el-menu-item>

        <el-sub-menu v-for="group in menuGroups" :key="group.index" :index="group.index">
          <template #title>
            <el-icon><component :is="group.icon" /></el-icon>
            <span>{{ group.title }}</span>
          </template>
          <el-menu-item v-for="child in group.children" :key="child.path" :index="child.path">
            <el-icon><component :is="child.icon" /></el-icon>
            <span>{{ child.title }}</span>
          </el-menu-item>
        </el-sub-menu>

        <el-menu-item v-for="item in bottomMenuItems" :key="item.path" :index="item.path">
          <el-icon><component :is="item.icon" /></el-icon>
          <span>{{ item.title }}</span>
        </el-menu-item>
      </el-menu>
      <div class="aside-footer">v0.1.0 · 基础工程</div>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-title">{{ pageTitle }}</div>
        <el-dropdown @command="handleCommand">
          <span class="user">
            <el-avatar :size="28" class="avatar">{{ avatarText }}</el-avatar>
            <span class="user-name">{{ auth.displayName || '管理员' }}</span>
            <el-icon><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </el-header>

      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowDown,
  Finished,
  ForkSpoon,
  Food,
  Odometer,
  Shop,
  Tickets,
  User,
  UserFilled,
  VideoCamera
} from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

interface TopMenuItem {
  path: string
  title: string
  icon: Component
}

/** 顶部一级菜单：后台账号仅超管可见 */
const topMenuItems = computed<TopMenuItem[]>(() => {
  const items: TopMenuItem[] = [{ path: '/dashboard', title: '工作台', icon: Odometer }]
  if (auth.isSuperAdmin) {
    items.push({ path: '/adminuser', title: '后台账号', icon: UserFilled })
  }
  items.push({ path: '/user', title: '用户管理', icon: User })
  return items
})

/** 业务分组菜单 */
const menuGroups = [
  {
    index: 'order',
    title: '点单管理',
    icon: ForkSpoon,
    children: [
      { path: '/store', title: '店铺管理', icon: Shop }
    ]
  },
  {
    index: 'tutorial',
    title: '教程管理',
    icon: VideoCamera,
    children: [
      { path: '/material', title: '教程菜品库管理', icon: Food },
      { path: '/review', title: '视频审核', icon: Finished }
    ]
  }
]

/** 底部一级菜单：操作日志仅超管可见 */
const bottomMenuItems = computed(() =>
  auth.isSuperAdmin ? [{ path: '/auditlog', title: '操作日志', icon: Tickets }] : []
)

const activeMenu = computed(() => route.path)
const pageTitle = computed(() => (route.meta.title as string | undefined) ?? '今天吃什么')
const avatarText = computed(() => (auth.displayName || '管').slice(0, 1))

function handleCommand(command: string) {
  if (command === 'logout') {
    auth.logout()
    router.push('/login')
  }
}
</script>

<style scoped>
.layout {
  height: 100%;
}

.aside {
  display: flex;
  flex-direction: column;
  background: #1f2329;
  overflow: hidden;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px 18px;
  color: #fff;
}

.brand-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--today-eat-gradient);
  font-size: 18px;
  font-weight: 700;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}

.brand-text strong {
  font-size: 15px;
}

.brand-text span {
  font-size: 12px;
  color: #8a8f99;
}

.menu {
  flex: 1;
  border-right: none;
  padding: 4px 10px;
}

.menu :deep(.el-menu-item) {
  height: 44px;
  margin-bottom: 4px;
  border-radius: 8px;
}

.menu :deep(.el-sub-menu__title) {
  height: 44px;
  margin-bottom: 4px;
  border-radius: 8px;
}

.menu :deep(.el-sub-menu .el-menu-item) {
  min-width: auto;
  padding-left: 48px !important;
}

.menu :deep(.el-menu-item:hover),
.menu :deep(.el-sub-menu__title:hover) {
  background: rgba(255, 255, 255, 0.08);
}

.menu :deep(.el-menu-item.is-active) {
  background: var(--today-eat-gradient);
  font-weight: 600;
}

.aside-footer {
  padding: 14px 18px;
  font-size: 12px;
  color: #5c6370;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-bottom: 1px solid #eceef1;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
}

.user {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  outline: none;
}

.avatar {
  background: var(--today-eat-gradient);
  font-size: 13px;
}

.user-name {
  font-size: 14px;
  color: #3f4650;
}

.main {
  padding: 20px;
  overflow: auto;
}
</style>