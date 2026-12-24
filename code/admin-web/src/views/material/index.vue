<template>
  <div class="tutorial-page">
    <el-card shadow="never" class="page-card">
      <div class="toolbar">
        <div class="filters">
          <el-input
            v-model="query.keyword"
            class="filter-input"
            placeholder="教程标题"
            clearable
            @keyup.enter="handleSearch"
          />
          <el-select v-model="query.status" class="filter-select" placeholder="全部状态" clearable>
            <el-option label="已上线" :value="1" />
            <el-option label="已下线" :value="3" />
          </el-select>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </div>
        <span class="summary">审核通过的教程自动进入本列表</span>
      </div>

      <el-table v-loading="loading" :data="rows" stripe>
        <el-table-column label="封面" width="112">
          <template #default="{ row }">
            <div class="cover-wrap" @click="openPreview(row)">
              <el-image class="cover" :src="row.coverUrl" fit="cover" />
              <el-icon class="play-icon"><VideoPlay /></el-icon>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="教程标题" min-width="200" show-overflow-tooltip />
        <el-table-column prop="authorName" label="作者" width="130" show-overflow-tooltip />
        <el-table-column prop="dishName" label="菜品" width="150" show-overflow-tooltip />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="light">
              {{ row.status === 1 ? '已上线' : '已下线' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="发布时间" width="180">
          <template #default="{ row }">{{ formatTime(row.publishedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openPreview(row)">预览</el-button>
            <el-button
              link
              :type="row.status === 1 ? 'warning' : 'success'"
              @click="row.status === 1 ? openOffline(row) : bringOnline(row)"
            >
              {{ row.status === 1 ? '下线' : '上线' }}
            </el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </el-card>

    <el-dialog v-model="previewVisible" title="教程预览" width="720px" destroy-on-close>
      <video v-if="previewItem" class="preview-video" :src="previewItem.videoUrl" controls autoplay />
      <div v-if="previewItem" class="preview-info">
        <div class="info-row"><span class="label">标题</span><span>{{ previewItem.title }}</span></div>
        <div class="info-row"><span class="label">作者</span><span>{{ previewItem.authorName || '—' }}</span></div>
        <div class="info-row"><span class="label">菜品</span><span>{{ previewItem.dishName }}</span></div>
        <div class="info-row">
          <span class="label">状态</span>
          <el-tag :type="previewItem.status === 1 ? 'success' : 'info'" effect="light">
            {{ previewItem.status === 1 ? '已上线' : '已下线' }}
          </el-tag>
        </div>
        <div v-if="previewItem.offlineReason" class="info-row">
          <span class="label">下线原因</span><span>{{ previewItem.offlineReason }}</span>
        </div>
      </div>
    </el-dialog>

    <el-dialog v-model="offlineVisible" title="下线教程" width="460px" destroy-on-close>
      <el-form label-width="90px">
        <el-form-item label="教程">
          <span>{{ offlineTarget?.title }}</span>
        </el-form-item>
        <el-form-item label="下线原因" required>
          <el-input
            v-model="offlineReason"
            type="textarea"
            :rows="3"
            maxlength="255"
            show-word-limit
            placeholder="请填写下线原因"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="offlineVisible = false">取消</el-button>
        <el-button type="warning" :loading="offlineSubmitting" @click="submitOffline">确认下线</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { VideoPlay } from '@element-plus/icons-vue'
import {
  deleteTutorial,
  fetchTutorials,
  updateTutorialStatus,
  type TutorialItem,
  type TutorialQuery
} from '@/api/tutorial'

interface QueryState {
  page: number
  pageSize: number
  keyword: string
  status?: number
}

const loading = ref(false)
const rows = ref<TutorialItem[]>([])
const total = ref(0)
const query = reactive<QueryState>({ page: 1, pageSize: 20, keyword: '', status: undefined })

const previewVisible = ref(false)
const previewItem = ref<TutorialItem | null>(null)

const offlineVisible = ref(false)
const offlineSubmitting = ref(false)
const offlineTarget = ref<TutorialItem | null>(null)
const offlineReason = ref('')

async function loadData() {
  loading.value = true
  try {
    const params: TutorialQuery = { page: query.page, pageSize: query.pageSize }
    if (query.keyword.trim()) {
      params.keyword = query.keyword.trim()
    }
    if (query.status) {
      params.status = query.status
    }
    const result = await fetchTutorials(params)
    rows.value = result.records
    total.value = result.total
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  query.page = 1
  loadData()
}

function handleReset() {
  query.keyword = ''
  query.status = undefined
  query.page = 1
  loadData()
}

function handlePageChange() {
  loadData()
}

function handleSizeChange() {
  query.page = 1
  loadData()
}

async function bringOnline(row: TutorialItem) {
  try {
    await ElMessageBox.confirm(`确认重新上线教程「${row.title}」吗？`, '操作确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await updateTutorialStatus(row.id, 1)
    ElMessage.success('已上线')
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

function openOffline(row: TutorialItem) {
  offlineTarget.value = row
  offlineReason.value = ''
  offlineVisible.value = true
}

async function submitOffline() {
  if (!offlineTarget.value) {
    return
  }
  if (!offlineReason.value.trim()) {
    ElMessage.warning('请填写下线原因')
    return
  }
  offlineSubmitting.value = true
  try {
    await updateTutorialStatus(offlineTarget.value.id, 3, offlineReason.value.trim())
    ElMessage.success('已下线')
    offlineVisible.value = false
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    offlineSubmitting.value = false
  }
}

async function handleDelete(row: TutorialItem) {
  try {
    await ElMessageBox.confirm(`确认删除教程「${row.title}」吗？删除后将从所有入口移除。`, '删除确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await deleteTutorial(row.id)
    ElMessage.success('已删除')
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

function openPreview(row: TutorialItem) {
  previewItem.value = row
  previewVisible.value = true
}

function formatTime(value: string | null) {
  return value ? value.replace('T', ' ').slice(0, 19) : '—'
}

onMounted(loadData)
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.filters {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.filter-input {
  width: 220px;
}

.filter-select {
  width: 140px;
}

.summary {
  font-size: 13px;
  color: #8a9099;
}

.cover-wrap {
  position: relative;
  width: 80px;
  height: 54px;
  border-radius: 6px;
  overflow: hidden;
  cursor: pointer;
}

.cover {
  width: 100%;
  height: 100%;
  display: block;
}

.play-icon {
  position: absolute;
  inset: 0;
  margin: auto;
  font-size: 24px;
  color: #fff;
  filter: drop-shadow(0 0 4px rgba(0, 0, 0, 0.6));
}

.preview-video {
  width: 100%;
  max-height: 420px;
  background: #000;
  border-radius: 8px;
}

.preview-info {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-row {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
}

.info-row .label {
  width: 70px;
  color: #8a9099;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>