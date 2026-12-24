<template>
  <div class="review-page">
    <el-card shadow="never" class="page-card">
      <div class="toolbar">
        <div class="filters">
          <el-select v-model="query.status" class="filter-select" @change="handleStatusChange">
            <el-option label="待审核" :value="0" />
            <el-option label="已通过" :value="1" />
            <el-option label="已驳回" :value="2" />
            <el-option label="已下架" :value="3" />
          </el-select>
          <el-button type="primary" @click="loadData">刷新</el-button>
        </div>
        <span class="summary">共 {{ total }} 条</span>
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
        <el-table-column prop="dishName" label="菜品" width="140" show-overflow-tooltip />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" effect="light">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="提交时间" width="180">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="审核时间" width="180">
          <template #default="{ row }">{{ formatTime(row.reviewedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="210" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openPreview(row)">预览</el-button>
            <template v-if="row.status === 0">
              <el-button link type="success" @click="handleApprove(row)">通过</el-button>
              <el-button link type="danger" @click="openReason(row, 'reject')">驳回</el-button>
            </template>
            <el-button v-else-if="row.status === 1" link type="warning" @click="openReason(row, 'offline')">下架</el-button>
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

    <el-dialog v-model="previewVisible" title="教程审核预览" width="720px" destroy-on-close>
      <template v-if="previewItem">
        <video class="preview-video" :src="previewItem.videoUrl" controls autoplay />
        <div class="preview-info">
          <div class="info-row"><span class="label">标题</span><span>{{ previewItem.title }}</span></div>
          <div class="info-row"><span class="label">作者</span><span>{{ previewItem.authorName || '—' }}</span></div>
          <div class="info-row"><span class="label">菜品</span><span>{{ previewItem.dishName }}</span></div>
          <div class="info-row">
            <span class="label">状态</span>
            <el-tag :type="statusTagType(previewItem.status)" effect="light">{{ statusText(previewItem.status) }}</el-tag>
          </div>
          <div class="info-row"><span class="label">提交时间</span><span>{{ formatTime(previewItem.createdAt) }}</span></div>
          <div v-if="previewItem.rejectReason" class="info-row">
            <span class="label">驳回原因</span><span>{{ previewItem.rejectReason }}</span>
          </div>
          <div v-if="previewItem.offlineReason" class="info-row">
            <span class="label">下架原因</span><span>{{ previewItem.offlineReason }}</span>
          </div>
        </div>
      </template>
      <template #footer>
        <template v-if="previewItem?.status === 0">
          <el-button type="danger" @click="openReason(previewItem, 'reject')">驳回</el-button>
          <el-button type="success" @click="handleApprove(previewItem)">审核通过</el-button>
        </template>
        <el-button v-else-if="previewItem?.status === 1" type="warning" @click="openReason(previewItem, 'offline')">
          下架
        </el-button>
        <el-button v-else @click="previewVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="reasonVisible" :title="reasonMode === 'reject' ? '驳回教程' : '下架教程'" width="460px" destroy-on-close>
      <el-form label-width="90px">
        <el-form-item label="教程">
          <span>{{ reasonTarget?.title }}</span>
        </el-form-item>
        <el-form-item :label="reasonMode === 'reject' ? '驳回原因' : '下架原因'" required>
          <el-input
            v-model="reasonText"
            type="textarea"
            :rows="3"
            maxlength="255"
            show-word-limit
            :placeholder="reasonMode === 'reject' ? '请填写驳回原因，作者可见' : '请填写下架原因'"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reasonVisible = false">取消</el-button>
        <el-button :type="reasonMode === 'reject' ? 'danger' : 'warning'" :loading="reasonSubmitting" @click="submitReason">
          确认{{ reasonMode === 'reject' ? '驳回' : '下架' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { VideoPlay } from '@element-plus/icons-vue'
import { approveReview, fetchReviews, offlineReview, rejectReview } from '@/api/review'
import type { TutorialItem } from '@/api/tutorial'

const loading = ref(false)
const rows = ref<TutorialItem[]>([])
const total = ref(0)
const query = reactive<{ page: number; pageSize: number; status: number }>({
  page: 1,
  pageSize: 20,
  status: 0
})

const previewVisible = ref(false)
const previewItem = ref<TutorialItem | null>(null)

const reasonVisible = ref(false)
const reasonSubmitting = ref(false)
const reasonMode = ref<'reject' | 'offline'>('reject')
const reasonTarget = ref<TutorialItem | null>(null)
const reasonText = ref('')

async function loadData() {
  loading.value = true
  try {
    const result = await fetchReviews({
      page: query.page,
      pageSize: query.pageSize,
      status: query.status
    })
    rows.value = result.records
    total.value = result.total
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    loading.value = false
  }
}

function handleStatusChange() {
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

function openPreview(row: TutorialItem) {
  previewItem.value = row
  previewVisible.value = true
}

async function handleApprove(row: TutorialItem | null) {
  if (!row) {
    return
  }
  try {
    await ElMessageBox.confirm(`确认通过教程「${row.title}」吗？通过后将进入教程列表与制作菜品池。`, '审核确认', {
      type: 'warning'
    })
  } catch {
    return
  }
  try {
    await approveReview(row.id)
    ElMessage.success('审核通过')
    previewVisible.value = false
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

function openReason(row: TutorialItem | null, mode: 'reject' | 'offline') {
  if (!row) {
    return
  }
  reasonTarget.value = row
  reasonMode.value = mode
  reasonText.value = ''
  reasonVisible.value = true
}

async function submitReason() {
  if (!reasonTarget.value) {
    return
  }
  if (!reasonText.value.trim()) {
    ElMessage.warning(`请填写${reasonMode.value === 'reject' ? '驳回' : '下架'}原因`)
    return
  }
  reasonSubmitting.value = true
  try {
    if (reasonMode.value === 'reject') {
      await rejectReview(reasonTarget.value.id, reasonText.value.trim())
      ElMessage.success('已驳回')
    } else {
      await offlineReview(reasonTarget.value.id, reasonText.value.trim())
      ElMessage.success('已下架')
    }
    reasonVisible.value = false
    previewVisible.value = false
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    reasonSubmitting.value = false
  }
}

function statusText(status: number) {
  if (status === 0) {
    return '待审核'
  }
  if (status === 1) {
    return '已通过'
  }
  if (status === 2) {
    return '已驳回'
  }
  return '已下架'
}

function statusTagType(status: number) {
  if (status === 0) {
    return 'warning'
  }
  if (status === 1) {
    return 'success'
  }
  if (status === 2) {
    return 'danger'
  }
  return 'info'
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
}

.filter-select {
  width: 150px;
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
  width: 80px;
  color: #8a9099;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>