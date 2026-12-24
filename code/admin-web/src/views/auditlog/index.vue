<template>
  <div class="auditlog-page">
    <el-card shadow="never" class="page-card">
      <div class="toolbar">
        <el-select v-model="query.adminId" class="filter-admin" placeholder="全部操作人" clearable filterable>
          <el-option v-for="admin in admins" :key="admin.id" :label="admin.displayName" :value="admin.id" />
        </el-select>
        <el-select v-model="query.module" class="filter-select" placeholder="全部模块" clearable>
          <el-option v-for="item in MODULE_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
        <el-select v-model="query.action" class="filter-select" placeholder="全部动作" clearable>
          <el-option v-for="item in ACTION_OPTIONS" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
        <el-date-picker
          v-model="query.range"
          class="filter-range"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          :default-time="defaultTime"
        />
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>

      <el-table v-loading="loading" :data="rows" stripe>
        <el-table-column label="操作时间" width="170">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column prop="adminName" label="操作人" width="120" show-overflow-tooltip />
        <el-table-column label="模块" width="110">
          <template #default="{ row }">{{ moduleText(row.module) }}</template>
        </el-table-column>
        <el-table-column label="动作" width="120">
          <template #default="{ row }">{{ actionText(row.action) }}</template>
        </el-table-column>
        <el-table-column label="操作对象" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.targetType ? `${row.targetType}${row.targetId ? ' #' + row.targetId : ''}` : '—' }}
          </template>
        </el-table-column>
        <el-table-column label="结果" width="90">
          <template #default="{ row }">
            <el-tag :type="row.result === 1 ? 'success' : 'danger'" effect="light">
              {{ row.result === 1 ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="ip" label="IP" width="140" show-overflow-tooltip />
        <el-table-column label="详情" width="90" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </el-card>

    <el-dialog v-model="detailVisible" title="操作详情" width="520px" destroy-on-close>
      <div v-if="detailItem" class="detail-meta">
        <div class="meta-row"><span class="label">操作人</span><span>{{ detailItem.adminName }}</span></div>
        <div class="meta-row">
          <span class="label">操作</span>
          <span>{{ moduleText(detailItem.module) }} · {{ actionText(detailItem.action) }}</span>
        </div>
        <div class="meta-row"><span class="label">时间</span><span>{{ formatTime(detailItem.createdAt) }}</span></div>
        <div class="meta-row"><span class="label">IP</span><span>{{ detailItem.ip || '—' }}</span></div>
      </div>
      <pre class="detail-json">{{ detailText }}</pre>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { fetchAdminUsers, type AdminUserItem } from '@/api/adminUser'
import { fetchOperationLogs, type OperationLogItem, type OperationLogQuery } from '@/api/auditlog'
import { ACTION_OPTIONS, MODULE_OPTIONS, actionText, moduleText } from '@/utils/audit'

interface QueryState {
  page: number
  pageSize: number
  adminId?: number
  module?: string
  action?: string
  range: [string, string] | null
}

const loading = ref(false)
const rows = ref<OperationLogItem[]>([])
const total = ref(0)
const admins = ref<AdminUserItem[]>([])
const query = reactive<QueryState>({
  page: 1,
  pageSize: 20,
  adminId: undefined,
  module: undefined,
  action: undefined,
  range: null
})

const defaultTime: [Date, Date] = [new Date(2000, 0, 1, 0, 0, 0), new Date(2000, 0, 1, 23, 59, 59)]

const detailVisible = ref(false)
const detailItem = ref<OperationLogItem | null>(null)

const detailText = computed(() => {
  const detail = detailItem.value?.detail
  if (detail == null) {
    return '无附加信息'
  }
  if (typeof detail === 'string') {
    return detail
  }
  return JSON.stringify(detail, null, 2)
})

async function loadAdmins() {
  try {
    const result = await fetchAdminUsers({ page: 1, pageSize: 100 })
    admins.value = result.records
  } catch {
    admins.value = []
  }
}

async function loadData() {
  loading.value = true
  try {
    const params: OperationLogQuery = { page: query.page, pageSize: query.pageSize }
    if (query.adminId) {
      params.adminId = query.adminId
    }
    if (query.module) {
      params.module = query.module
    }
    if (query.action) {
      params.action = query.action
    }
    if (query.range && query.range.length === 2) {
      params.from = query.range[0]
      params.to = query.range[1]
    }
    const result = await fetchOperationLogs(params)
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
  query.adminId = undefined
  query.module = undefined
  query.action = undefined
  query.range = null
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

function openDetail(row: OperationLogItem) {
  detailItem.value = row
  detailVisible.value = true
}

function formatTime(value: string | null) {
  return value ? value.replace('T', ' ').slice(0, 19) : '—'
}

onMounted(() => {
  loadAdmins()
  loadData()
})
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.filter-admin {
  width: 160px;
}

.filter-select {
  width: 140px;
}

.filter-range {
  width: 360px;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.detail-meta {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.meta-row {
  display: flex;
  gap: 10px;
  font-size: 14px;
}

.meta-row .label {
  width: 60px;
  color: #8a9099;
}

.detail-json {
  margin: 0;
  padding: 12px;
  max-height: 280px;
  overflow: auto;
  background: #f7f8fa;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>