<template>
  <div class="user-page">
    <el-card shadow="never" class="page-card">
      <div class="toolbar">
        <div class="filters">
          <el-input
            v-model="query.keyword"
            class="filter-input"
            placeholder="昵称 / open_id"
            clearable
            @keyup.enter="handleSearch"
          />
          <el-select v-model="query.status" class="filter-select" placeholder="全部状态" clearable>
            <el-option label="正常" :value="1" />
            <el-option label="已封禁" :value="2" />
            <el-option label="已注销" :value="3" />
          </el-select>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" stripe>
        <el-table-column label="用户" min-width="180">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar :size="30" :src="row.avatarUrl || undefined">{{ row.nickname.slice(0, 1) }}</el-avatar>
              <span>{{ row.nickname }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="openId" label="open_id" min-width="190" show-overflow-tooltip>
          <template #default="{ row }">{{ row.openId || '—' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" effect="light">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="封禁原因" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.banReason || '—' }}</template>
        </el-table-column>
        <el-table-column label="首次授权" width="180">
          <template #default="{ row }">{{ formatTime(row.firstAuthorizedAt) }}</template>
        </el-table-column>
        <el-table-column label="最近登录" width="180">
          <template #default="{ row }">{{ formatTime(row.lastLoginAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 1" link type="danger" @click="openBan(row)">封禁</el-button>
            <el-button v-else-if="row.status === 2" link type="success" @click="handleUnban(row)">解封</el-button>
            <span v-else class="muted">—</span>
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

    <el-dialog v-model="banVisible" title="封禁账号" width="460px" destroy-on-close>
      <el-form ref="banFormRef" :model="banForm" :rules="banRules" label-width="90px">
        <el-form-item label="用户">
          <span>{{ banTarget?.nickname }}</span>
        </el-form-item>
        <el-form-item label="封禁原因" prop="reason">
          <el-input
            v-model="banForm.reason"
            type="textarea"
            :rows="3"
            maxlength="255"
            show-word-limit
            placeholder="请填写封禁原因，便于后续追溯"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="banVisible = false">取消</el-button>
        <el-button type="danger" :loading="banSubmitting" @click="submitBan">确认封禁</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { banAppUser, fetchAppUsers, unbanAppUser, type AppUserItem, type AppUserQuery } from '@/api/user'

interface QueryState {
  page: number
  pageSize: number
  keyword: string
  status?: number
}

const loading = ref(false)
const rows = ref<AppUserItem[]>([])
const total = ref(0)
const query = reactive<QueryState>({
  page: 1,
  pageSize: 20,
  keyword: '',
  status: undefined
})

const banVisible = ref(false)
const banSubmitting = ref(false)
const banFormRef = ref<FormInstance>()
const banTarget = ref<AppUserItem | null>(null)
const banForm = reactive({ reason: '' })
const banRules: FormRules = {
  reason: [
    { required: true, message: '请填写封禁原因', trigger: 'blur' },
    { max: 255, message: '封禁原因不能超过 255 个字符', trigger: 'blur' }
  ]
}

async function loadData() {
  loading.value = true
  try {
    const params: AppUserQuery = { page: query.page, pageSize: query.pageSize }
    if (query.keyword.trim()) {
      params.keyword = query.keyword.trim()
    }
    if (query.status) {
      params.status = query.status
    }
    const result = await fetchAppUsers(params)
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

function openBan(row: AppUserItem) {
  banTarget.value = row
  banForm.reason = ''
  banVisible.value = true
  nextTick(() => banFormRef.value?.clearValidate())
}

async function submitBan() {
  if (!banFormRef.value || !banTarget.value) {
    return
  }
  const valid = await banFormRef.value.validate().catch(() => false)
  if (!valid) {
    return
  }
  banSubmitting.value = true
  try {
    await banAppUser(banTarget.value.id, banForm.reason.trim())
    ElMessage.success('已封禁该账号')
    banVisible.value = false
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    banSubmitting.value = false
  }
}

async function handleUnban(row: AppUserItem) {
  try {
    await ElMessageBox.confirm(`确认解封用户「${row.nickname}」吗？`, '操作确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await unbanAppUser(row.id)
    ElMessage.success('已解封')
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

function statusText(status: number) {
  if (status === 1) {
    return '正常'
  }
  if (status === 2) {
    return '已封禁'
  }
  return '已注销'
}

function statusTagType(status: number) {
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
  flex-wrap: wrap;
}

.filter-input {
  width: 220px;
}

.filter-select {
  width: 140px;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.muted {
  color: #c3c8d0;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>