<template>
  <div class="admin-user-page">
    <el-card shadow="never" class="page-card">
      <div class="toolbar">
        <div class="filters">
          <el-input
            v-model="query.keyword"
            class="filter-input"
            placeholder="账号 / 显示名称"
            clearable
            @keyup.enter="handleSearch"
          />
          <el-select v-model="query.status" class="filter-select" placeholder="全部状态" clearable>
            <el-option label="启用" :value="1" />
            <el-option label="停用" :value="2" />
          </el-select>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </div>
        <el-button type="primary" :icon="Plus" @click="openCreate">新增账号</el-button>
      </div>

      <el-table v-loading="loading" :data="rows" stripe>
        <el-table-column prop="username" label="账号" min-width="150">
          <template #default="{ row }">
            <span>{{ row.username }}</span>
            <el-tag v-if="row.id === auth.userId" class="self-tag" size="small" type="success" effect="plain">
              当前登录
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="displayName" label="显示名称" min-width="140" />
        <el-table-column label="角色" width="110">
          <template #default="{ row }">
            <el-tag :type="row.role === 1 ? 'danger' : 'info'" effect="light">
              {{ row.role === 1 ? '超管' : '运营' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="light">
              {{ row.status === 1 ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="最近登录" width="180">
          <template #default="{ row }">{{ formatTime(row.lastLoginAt) }}</template>
        </el-table-column>
        <el-table-column label="创建时间" width="180">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="230" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="primary" @click="openResetPassword(row)">重置密码</el-button>
            <el-button
              link
              :type="row.status === 1 ? 'danger' : 'success'"
              :disabled="row.id === auth.userId"
              @click="toggleStatus(row)"
            >
              {{ row.status === 1 ? '停用' : '启用' }}
            </el-button>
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

    <el-dialog
      v-model="formVisible"
      :title="editingId ? '编辑账号' : '新增账号'"
      width="480px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="90px">
        <el-form-item label="账号" prop="username">
          <el-input v-model="form.username" :disabled="Boolean(editingId)" maxlength="50" placeholder="3-50 位字母、数字或下划线" />
        </el-form-item>
        <el-form-item v-if="!editingId" label="初始密码" prop="password">
          <el-input v-model="form.password" type="password" show-password maxlength="32" placeholder="8-32 位，需包含字母和数字" />
        </el-form-item>
        <el-form-item label="显示名称" prop="displayName">
          <el-input v-model="form.displayName" maxlength="50" placeholder="用于界面展示" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-radio-group v-model="form.role" :disabled="editingId === auth.userId">
            <el-radio :value="2">运营</el-radio>
            <el-radio :value="1">超管</el-radio>
          </el-radio-group>
          <div v-if="editingId === auth.userId" class="form-hint">不能修改自己的角色</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="passwordVisible" title="重置密码" width="420px" destroy-on-close>
      <el-form ref="passwordFormRef" :model="passwordForm" :rules="passwordRules" label-width="90px">
        <el-form-item label="账号">
          <span>{{ passwordTarget?.username }}</span>
        </el-form-item>
        <el-form-item label="新密码" prop="password">
          <el-input v-model="passwordForm.password" type="password" show-password maxlength="32" placeholder="8-32 位，需包含字母和数字" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="passwordVisible = false">取消</el-button>
        <el-button type="primary" :loading="passwordSubmitting" @click="submitPassword">确认重置</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  createAdminUser,
  fetchAdminUsers,
  resetAdminUserPassword,
  updateAdminUser,
  updateAdminUserStatus,
  type AdminUserItem,
  type AdminUserQuery
} from '@/api/adminUser'
import { useAuthStore } from '@/stores/auth'

interface QueryState {
  page: number
  pageSize: number
  keyword: string
  status?: number
}

interface AdminUserForm {
  username: string
  password: string
  displayName: string
  role: number
}

const auth = useAuthStore()

const loading = ref(false)
const rows = ref<AdminUserItem[]>([])
const total = ref(0)
const query = reactive<QueryState>({
  page: 1,
  pageSize: 20,
  keyword: '',
  status: undefined
})

const formVisible = ref(false)
const editingId = ref<number | null>(null)
const formRef = ref<FormInstance>()
const submitting = ref(false)
const form = reactive<AdminUserForm>({
  username: '',
  password: '',
  displayName: '',
  role: 2
})

const passwordVisible = ref(false)
const passwordFormRef = ref<FormInstance>()
const passwordSubmitting = ref(false)
const passwordTarget = ref<AdminUserItem | null>(null)
const passwordForm = reactive({ password: '' })

const formRules: FormRules = {
  username: [
    { required: true, message: '请输入账号', trigger: 'blur' },
    { pattern: /^[A-Za-z0-9_]{3,50}$/, message: '账号需为 3-50 位字母、数字或下划线', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入初始密码', trigger: 'blur' },
    { pattern: /^(?=.*[A-Za-z])(?=.*\d).{8,32}$/, message: '密码需为 8-32 位且同时包含字母和数字', trigger: 'blur' }
  ],
  displayName: [{ required: true, message: '请输入显示名称', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }]
}

const passwordRules: FormRules = {
  password: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { pattern: /^(?=.*[A-Za-z])(?=.*\d).{8,32}$/, message: '密码需为 8-32 位且同时包含字母和数字', trigger: 'blur' }
  ]
}

async function loadData() {
  loading.value = true
  try {
    const params: AdminUserQuery = { page: query.page, pageSize: query.pageSize }
    if (query.keyword.trim()) {
      params.keyword = query.keyword.trim()
    }
    if (query.status) {
      params.status = query.status
    }
    const result = await fetchAdminUsers(params)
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

function openCreate() {
  editingId.value = null
  form.username = ''
  form.password = ''
  form.displayName = ''
  form.role = 2
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

function openEdit(row: AdminUserItem) {
  editingId.value = row.id
  form.username = row.username
  form.password = ''
  form.displayName = row.displayName
  form.role = row.role
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

async function submitForm() {
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) {
    return
  }
  submitting.value = true
  try {
    if (editingId.value) {
      await updateAdminUser(editingId.value, { displayName: form.displayName.trim(), role: form.role })
      ElMessage.success('保存成功')
    } else {
      await createAdminUser({
        username: form.username.trim(),
        password: form.password,
        displayName: form.displayName.trim(),
        role: form.role
      })
      ElMessage.success('账号创建成功')
    }
    formVisible.value = false
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    submitting.value = false
  }
}

async function toggleStatus(row: AdminUserItem) {
  const nextStatus = row.status === 1 ? 2 : 1
  const actionText = nextStatus === 2 ? '停用' : '启用'
  try {
    await ElMessageBox.confirm(`确认${actionText}账号「${row.username}」吗？`, '操作确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await updateAdminUserStatus(row.id, nextStatus)
    ElMessage.success(`已${actionText}`)
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

function openResetPassword(row: AdminUserItem) {
  passwordTarget.value = row
  passwordForm.password = ''
  passwordVisible.value = true
  nextTick(() => passwordFormRef.value?.clearValidate())
}

async function submitPassword() {
  if (!passwordFormRef.value || !passwordTarget.value) {
    return
  }
  const valid = await passwordFormRef.value.validate().catch(() => false)
  if (!valid) {
    return
  }
  passwordSubmitting.value = true
  try {
    await resetAdminUserPassword(passwordTarget.value.id, passwordForm.password)
    ElMessage.success('密码已重置')
    passwordVisible.value = false
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    passwordSubmitting.value = false
  }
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

.self-tag {
  margin-left: 8px;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.form-hint {
  width: 100%;
  font-size: 12px;
  color: #a3a9b3;
  line-height: 1.6;
}
</style>