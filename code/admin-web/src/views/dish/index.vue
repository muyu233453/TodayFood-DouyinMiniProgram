<template>
  <div class="dish-page">
    <el-card shadow="never" class="page-card">
      <div class="toolbar">
        <div class="filters">
          <el-input
            v-model="query.keyword"
            class="filter-input"
            placeholder="菜品名称"
            clearable
            @keyup.enter="handleSearch"
          />
          <el-select v-model="query.status" class="filter-select" placeholder="全部状态" clearable>
            <el-option label="上架" :value="1" />
            <el-option label="下架" :value="2" />
          </el-select>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </div>
        <span class="summary">菜品由用户端上报自动归入，管理端仅做查看与维护</span>
      </div>

      <el-table v-loading="loading" :data="rows" stripe>
        <el-table-column label="封面" width="92">
          <template #default="{ row }">
            <el-image
              class="cover"
              :src="row.coverUrl"
              :preview-src-list="[row.coverUrl]"
              preview-teleported
              fit="cover"
            />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="菜品名称" min-width="160" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="light">
              {{ row.status === 1 ? '上架' : '下架' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="关联店铺" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ row.shopNames?.length ? row.shopNames.join('、') : '—' }}</template>
        </el-table-column>
        <el-table-column label="创建时间" width="180">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="190" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link :type="row.status === 1 ? 'warning' : 'success'" @click="toggleStatus(row)">
              {{ row.status === 1 ? '下架' : '上架' }}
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

    <el-dialog v-model="formVisible" title="编辑菜品" width="540px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="90px">
        <el-form-item label="菜品名称" prop="name">
          <el-input v-model="form.name" maxlength="60" placeholder="请输入菜品名称" />
        </el-form-item>
        <el-form-item label="封面" prop="coverUrl">
          <ImageUploader v-model="form.coverUrl" scene="dish_cover" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">上架</el-radio>
            <el-radio :value="2">下架</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import ImageUploader from '@/components/ImageUploader.vue'
import {
  deleteDish,
  fetchDishes,
  updateDish,
  updateDishStatus,
  type DishItem,
  type DishQuery
} from '@/api/dish'

interface QueryState {
  page: number
  pageSize: number
  keyword: string
  status?: number
}

interface DishForm {
  name: string
  coverUrl: string
  status: number
}

const loading = ref(false)
const rows = ref<DishItem[]>([])
const total = ref(0)
const query = reactive<QueryState>({ page: 1, pageSize: 20, keyword: '', status: undefined })

const formVisible = ref(false)
const editingId = ref<number | null>(null)
const formRef = ref<FormInstance>()
const submitting = ref(false)
const form = reactive<DishForm>({ name: '', coverUrl: '', status: 1 })

const formRules: FormRules = {
  name: [
    { required: true, message: '请输入菜品名称', trigger: 'blur' },
    { max: 60, message: '菜品名称不能超过 60 个字符', trigger: 'blur' }
  ],
  coverUrl: [{ required: true, message: '请上传菜品封面', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

async function loadData() {
  loading.value = true
  try {
    const params: DishQuery = { page: query.page, pageSize: query.pageSize }
    if (query.keyword.trim()) {
      params.keyword = query.keyword.trim()
    }
    if (query.status) {
      params.status = query.status
    }
    const result = await fetchDishes(params)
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

function openEdit(row: DishItem) {
  editingId.value = row.id
  form.name = row.name
  form.coverUrl = row.coverUrl
  form.status = row.status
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
    if (!editingId.value) {
      return
    }
    await updateDish(editingId.value, {
      name: form.name.trim(),
      coverUrl: form.coverUrl,
      status: form.status
    })
    ElMessage.success('保存成功')
    formVisible.value = false
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    submitting.value = false
  }
}

async function toggleStatus(row: DishItem) {
  const nextStatus = row.status === 1 ? 2 : 1
  const actionText = nextStatus === 1 ? '上架' : '下架'
  try {
    await updateDishStatus(row.id, nextStatus)
    ElMessage.success(`已${actionText}`)
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

async function handleDelete(row: DishItem) {
  const tip = row.shopCount > 0
    ? `该菜品已被 ${row.shopCount} 家店铺关联，删除后这些关联将失效，确认删除吗？`
    : `确认删除菜品「${row.name}」吗？`
  try {
    await ElMessageBox.confirm(tip, '删除确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await deleteDish(row.id)
    ElMessage.success('已删除')
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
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

.summary {
  font-size: 13px;
  color: #8a9099;
}

.cover {
  width: 56px;
  height: 56px;
  border-radius: 6px;
  display: block;
}

.full-width {
  width: 100%;
}

.form-tip {
  font-size: 12px;
  color: #a3a9b3;
  line-height: 1.5;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>