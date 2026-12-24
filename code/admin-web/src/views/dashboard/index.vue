<template>
  <div class="dashboard">
    <el-card shadow="never" class="welcome">
      <div class="welcome-text">
        <h2>欢迎回来，{{ auth.displayName || '管理员' }}</h2>
        <p>{{ auth.isSuperAdmin ? '超级管理员' : '运营账号' }} · 今天吃什么管理后台数据概览</p>
      </div>
      <el-tag type="success" effect="light">实时数据</el-tag>
    </el-card>

    <div v-loading="loading" class="stats">
      <el-card
        v-for="item in cards"
        :key="item.label"
        shadow="never"
        class="stat-card"
        @click="go(item.path)"
      >
        <div class="stat-label">{{ item.label }}</div>
        <div class="stat-value">{{ item.value }}</div>
        <div class="stat-hint">{{ item.hint }}</div>
      </el-card>
    </div>

    <div class="panels">
      <el-card shadow="never" class="panel">
        <template #header>
          <div class="panel-header">
            <span class="panel-title">待审核教程</span>
            <el-button link type="primary" @click="go('/review')">去审核</el-button>
          </div>
        </template>
        <el-empty
          v-if="!overview.pendingTutorials.length"
          description="暂无待审核教程"
          :image-size="64"
        />
        <div v-else class="list">
          <div v-for="item in overview.pendingTutorials" :key="item.id" class="list-item">
            <span class="list-title">{{ item.title }}</span>
            <span class="list-meta">{{ item.authorName }} · {{ formatTime(item.createdAt) }}</span>
          </div>
        </div>
      </el-card>

      <el-card v-if="auth.isSuperAdmin" shadow="never" class="panel">
        <template #header>
          <div class="panel-header">
            <span class="panel-title">最近操作</span>
            <el-button link type="primary" @click="go('/auditlog')">查看日志</el-button>
          </div>
        </template>
        <el-empty v-if="!overview.recentLogs.length" description="暂无操作记录" :image-size="64" />
        <div v-else class="list">
          <div v-for="log in overview.recentLogs" :key="log.id" class="list-item">
            <span class="list-title">{{ log.adminName }} {{ moduleText(log.module) }} · {{ actionText(log.action) }}</span>
            <span class="list-meta">{{ formatTime(log.createdAt) }}</span>
          </div>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { fetchDashboardOverview, type DashboardOverview } from '@/api/dashboard'
import { actionText, moduleText } from '@/utils/audit'

const router = useRouter()
const auth = useAuthStore()
const loading = ref(false)

const overview = ref<DashboardOverview>({
  userCount: 0,
  shopCount: 0,
  dishCount: 0,
  tutorialCount: 0,
  pendingReviewCount: 0,
  recentLogs: [],
  pendingTutorials: []
})

const cards = computed(() => [
  { label: '注册用户', value: overview.value.userCount, hint: '不含已注销账号', path: '/user' },
  { label: '在架店铺', value: overview.value.shopCount, hint: '当前可展示店铺', path: '/store' },
  { label: '上架菜品', value: overview.value.dishCount, hint: '点单菜品库', path: '/dish' },
  { label: '已上线教程', value: overview.value.tutorialCount, hint: '审核通过教程', path: '/material' },
  { label: '待审核教程', value: overview.value.pendingReviewCount, hint: '等待运营审核', path: '/review' }
])

async function loadOverview() {
  loading.value = true
  try {
    overview.value = await fetchDashboardOverview()
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    loading.value = false
  }
}

function go(path: string) {
  router.push(path)
}

function formatTime(value: string | null) {
  return value ? value.replace('T', ' ').slice(0, 16) : '—'
}

onMounted(loadOverview)
</script>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.welcome {
  border-radius: 12px;
}

.welcome :deep(.el-card__body) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.welcome-text h2 {
  margin: 0 0 8px;
  font-size: 20px;
}

.welcome-text p {
  margin: 0;
  font-size: 13px;
  color: #6b7280;
}

.stats {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 16px;
}

.stat-card {
  border-radius: 12px;
  cursor: pointer;
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.stat-card:hover {
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
  transform: translateY(-2px);
}

.stat-label {
  font-size: 13px;
  color: #8a8f99;
}

.stat-value {
  margin: 10px 0 6px;
  font-size: 26px;
  font-weight: 700;
}

.stat-hint {
  font-size: 12px;
  color: #a3a9b3;
}

.panels {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.panel {
  border-radius: 12px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.panel-title {
  font-size: 15px;
  font-weight: 600;
}

.list {
  display: flex;
  flex-direction: column;
}

.list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid #f1f2f4;
}

.list-item:last-child {
  border-bottom: none;
}

.list-title {
  font-size: 14px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list-meta {
  flex-shrink: 0;
  font-size: 12px;
  color: #a3a9b3;
}

@media (max-width: 1200px) {
  .stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .panels {
    grid-template-columns: 1fr;
  }
}
</style>