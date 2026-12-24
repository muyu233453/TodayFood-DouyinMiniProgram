<template>
  <div class="shop-page">
    <el-card shadow="never" class="page-card">
      <div class="toolbar">
        <div class="filters">
          <el-input
            v-model="query.keyword"
            class="filter-input"
            placeholder="店铺名称"
            clearable
            @keyup.enter="handleSearch"
          />
          <el-input
            v-model="query.city"
            class="filter-city"
            placeholder="城市"
            clearable
            @keyup.enter="handleSearch"
          />
          <el-select v-model="query.status" class="filter-select" placeholder="全部状态" clearable>
            <el-option label="上架" :value="1" />
            <el-option label="下架" :value="2" />
          </el-select>
          <el-select v-model="query.reviewStatus" class="filter-select" placeholder="全部处理状态" clearable>
            <el-option label="未处理" :value="0" />
            <el-option label="已处理" :value="1" />
          </el-select>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </div>
        <span class="summary">店铺由用户端定位上报进入汇总池</span>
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
        <el-table-column prop="name" label="店铺名称" min-width="160" />
        <el-table-column label="城市" width="100">
          <template #default="{ row }">{{ row.city || '—' }}</template>
        </el-table-column>
        <el-table-column prop="address" label="地址" min-width="180" show-overflow-tooltip />
        <el-table-column prop="categoryName" label="分类" width="100" />
        <el-table-column prop="regionName" label="区域" width="110" />
        <el-table-column label="团购链接" min-width="140">
          <template #default="{ row }">
            <el-link v-if="row.grouponShopUrl" :href="row.grouponShopUrl" target="_blank" type="primary">
              查看团购
            </el-link>
            <span v-else>—</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="light">
              {{ row.status === 1 ? '上架' : '下架' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="处理状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.reviewStatus === 1 ? 'success' : 'warning'" effect="light">
              {{ row.reviewStatus === 1 ? '已处理' : '未处理' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="330" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="toggleReview(row)">
              {{ row.reviewStatus === 1 ? '标记未处理' : '标记已处理' }}
            </el-button>
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="primary" @click="openDishDrawer(row)">管理菜品</el-button>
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

    <el-dialog v-model="formVisible" title="编辑店铺" width="560px" destroy-on-close>
      <el-alert
        class="form-alert"
        type="info"
        :closable="false"
        title="店铺信息来自用户端上报；分类与区域暂未开放，保存后维持默认归入"
      />
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="110px">
        <el-form-item label="店铺名称" prop="name">
          <el-input v-model="form.name" maxlength="80" placeholder="请输入店铺名称" />
        </el-form-item>
        <el-form-item label="封面" prop="coverUrl">
          <ImageUploader v-model="form.coverUrl" scene="shop_cover" />
        </el-form-item>
        <el-form-item label="城市">
          <span>{{ formCity || '—' }}</span>
        </el-form-item>
        <el-form-item label="详细地址" prop="address">
          <el-input v-model="form.address" maxlength="255" placeholder="请输入详细地址" />
        </el-form-item>
        <el-form-item label="经度" prop="longitude">
          <el-input-number
            v-model="form.longitude"
            class="coordinate-input"
            :precision="7"
            :step="0.0000001"
            :min="-180"
            :max="180"
            controls-position="right"
            placeholder="如 120.1234567"
          />
        </el-form-item>
        <el-form-item label="纬度" prop="latitude">
          <el-input-number
            v-model="form.latitude"
            class="coordinate-input"
            :precision="7"
            :step="0.0000001"
            :min="-90"
            :max="90"
            controls-position="right"
            placeholder="如 30.1234567"
          />
        </el-form-item>
        <el-form-item label="团购店铺链接" prop="grouponShopUrl">
          <el-input v-model="form.grouponShopUrl" maxlength="1024" placeholder="选填，抖音团购店铺页链接" />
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

    <el-drawer v-model="drawerVisible" :title="drawerTitle" size="62%">
      <div class="drawer-toolbar">
        <span class="drawer-hint">按店铺维护可点菜品与团购链接，链接需以 http(s):// 开头</span>
        <el-button type="primary" :icon="Plus" @click="openAddDish">添加菜品</el-button>
      </div>

      <el-table v-loading="shopDishLoading" :data="shopDishes" stripe>
        <el-table-column label="封面" width="72">
          <template #default="{ row }">
            <el-image v-if="row.dishCoverUrl" class="mini-cover" :src="row.dishCoverUrl" fit="cover" />
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>
        <el-table-column prop="dishName" label="菜品" min-width="140" />
        <el-table-column label="团购链接" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            <el-link :href="row.grouponUrl" target="_blank" type="primary">{{ row.grouponUrl }}</el-link>
          </template>
        </el-table-column>
        <el-table-column label="标签" min-width="160">
          <template #default="{ row }">
            <template v-if="row.tags && row.tags.length">
              <el-tag v-for="tag in row.tags" :key="tag.id" class="dish-tag" effect="plain">{{ tag.name }}</el-tag>
            </template>
            <span v-else class="muted">未打标</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="light">
              {{ row.status === 1 ? '上架' : '下架' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openTagDialog(row)">打标签</el-button>
            <el-button link type="primary" @click="openEditShopDish(row)">编辑</el-button>
            <el-button link :type="row.status === 1 ? 'warning' : 'success'" @click="toggleShopDish(row)">
              {{ row.status === 1 ? '下架' : '上架' }}
            </el-button>
            <el-button link type="danger" @click="removeShopDish(row)">移除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="shopDishQuery.page"
          v-model:page-size="shopDishQuery.pageSize"
          :total="shopDishTotal"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @current-change="loadShopDishes"
          @size-change="handleShopDishSizeChange"
        />
      </div>
    </el-drawer>

    <el-dialog v-model="addVisible" title="添加店铺菜品" width="500px" destroy-on-close>
      <el-form ref="addFormRef" :model="addForm" :rules="addFormRules" label-width="90px">
        <el-form-item label="菜品" prop="dishId">
          <el-select
            v-model="addForm.dishId"
            class="full-width"
            filterable
            placeholder="请选择点单菜品库中的菜品"
          >
            <el-option v-for="dish in dishOptions" :key="dish.id" :label="dish.name" :value="dish.id" />
          </el-select>
          <div v-if="!dishOptions.length" class="form-hint">暂无可选菜品，请先在“点单菜品库管理”中新增</div>
        </el-form-item>
        <el-form-item label="团购链接" prop="grouponUrl">
          <el-input v-model="addForm.grouponUrl" maxlength="1024" placeholder="该菜品在本店的抖音团购链接" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" :loading="addSubmitting" @click="submitAddDish">添加</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editShopDishVisible" title="编辑店铺菜品" width="500px" destroy-on-close>
      <el-form ref="editShopDishFormRef" :model="editShopDishForm" :rules="editShopDishRules" label-width="90px">
        <el-form-item label="菜品">
          <span>{{ editingShopDish?.dishName }}</span>
        </el-form-item>
        <el-form-item label="团购链接" prop="grouponUrl">
          <el-input v-model="editShopDishForm.grouponUrl" maxlength="1024" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="editShopDishForm.status">
            <el-radio :value="1">上架</el-radio>
            <el-radio :value="2">下架</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editShopDishVisible = false">取消</el-button>
        <el-button type="primary" :loading="editShopDishSubmitting" @click="submitEditShopDish">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="tagVisible" title="设置菜品标签" width="520px" destroy-on-close>
      <el-form label-width="90px">
        <el-form-item label="菜品">
          <span>{{ tagTarget?.dishName }}</span>
        </el-form-item>
        <el-form-item label="标签">
          <el-select v-model="selectedTagIds" class="full-width" multiple filterable placeholder="请选择标签">
            <el-option v-for="tag in tagOptions" :key="tag.id" :label="tag.name" :value="tag.id" />
          </el-select>
          <div class="form-hint">标签按“该店铺的这道菜”生效，不影响其他店铺同名菜</div>
        </el-form-item>
        <el-form-item label="新建标签">
          <div class="new-tag-row">
            <el-input
              v-model="newTagName"
              maxlength="30"
              placeholder="如 不辣、微辣、清淡"
              @keyup.enter="handleCreateTag"
            />
            <el-button :loading="tagCreating" @click="handleCreateTag">新建</el-button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="tagVisible = false">取消</el-button>
        <el-button type="primary" :loading="tagSubmitting" @click="submitTags">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormItemRule,
  type FormRules
} from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import ImageUploader from '@/components/ImageUploader.vue'
import { fetchDishes, type DishItem } from '@/api/dish'
import {
  addShopDish,
  deleteShop,
  deleteShopDish,
  fetchShopDishes,
  fetchShops,
  updateShop,
  updateShopDish,
  updateShopDishTags,
  updateShopReviewStatus,
  updateShopStatus,
  type ShopDishItem,
  type ShopItem,
  type ShopQuery
} from '@/api/shop'
import { createTag, fetchTags, type TagItem } from '@/api/tag'

interface QueryState {
  page: number
  pageSize: number
  keyword: string
  city: string
  status?: number
  reviewStatus?: number
}

interface ShopForm {
  name: string
  coverUrl: string
  address: string
  longitude: number | null
  latitude: number | null
  grouponShopUrl: string
  status: number
}

const loading = ref(false)
const rows = ref<ShopItem[]>([])
const total = ref(0)
const query = reactive<QueryState>({
  page: 1,
  pageSize: 20,
  keyword: '',
  city: '',
  status: undefined,
  reviewStatus: undefined
})

const formVisible = ref(false)
const editingId = ref<number | null>(null)
const formCity = ref('')
const formRef = ref<FormInstance>()
const submitting = ref(false)
const form = reactive<ShopForm>({
  name: '',
  coverUrl: '',
  address: '',
  longitude: null,
  latitude: null,
  grouponShopUrl: '',
  status: 1
})

const drawerVisible = ref(false)
const currentShop = ref<ShopItem | null>(null)
const shopDishes = ref<ShopDishItem[]>([])
const shopDishTotal = ref(0)
const shopDishLoading = ref(false)
const shopDishQuery = reactive({ page: 1, pageSize: 10 })

const addVisible = ref(false)
const addFormRef = ref<FormInstance>()
const addSubmitting = ref(false)
const dishOptions = ref<DishItem[]>([])
const addForm = reactive<{ dishId: number | null; grouponUrl: string }>({ dishId: null, grouponUrl: '' })

const editShopDishVisible = ref(false)
const editShopDishFormRef = ref<FormInstance>()
const editShopDishSubmitting = ref(false)
const editingShopDish = ref<ShopDishItem | null>(null)
const editShopDishForm = reactive({ grouponUrl: '', status: 1 })

const tagVisible = ref(false)
const tagSubmitting = ref(false)
const tagCreating = ref(false)
const tagTarget = ref<ShopDishItem | null>(null)
const tagOptions = ref<TagItem[]>([])
const selectedTagIds = ref<number[]>([])
const newTagName = ref('')

const drawerTitle = computed(() => (currentShop.value ? `店铺菜品 - ${currentShop.value.name}` : '店铺菜品'))

const coordinateRule = (label: string): FormItemRule => ({
  trigger: 'change',
  validator: (_rule, value, callback) => {
    if (value === null || value === undefined || value === '') {
      callback(new Error(`请输入${label}`))
      return
    }
    callback()
  }
})

const formRules: FormRules = {
  name: [
    { required: true, message: '请输入店铺名称', trigger: 'blur' },
    { max: 80, message: '店铺名称不能超过 80 个字符', trigger: 'blur' }
  ],
  coverUrl: [{ required: true, message: '请上传店铺封面', trigger: 'change' }],
  address: [
    { required: true, message: '请输入详细地址', trigger: 'blur' },
    { max: 255, message: '详细地址不能超过 255 个字符', trigger: 'blur' }
  ],
  longitude: [coordinateRule('经度')],
  latitude: [coordinateRule('纬度')],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

const addFormRules: FormRules = {
  dishId: [{ required: true, message: '请选择菜品', trigger: 'change' }],
  grouponUrl: [
    { required: true, message: '请填写团购链接', trigger: 'blur' },
    { pattern: /^https?:\/\/.+/, message: '团购链接需以 http(s):// 开头', trigger: 'blur' }
  ]
}

const editShopDishRules: FormRules = {
  grouponUrl: [
    { required: true, message: '请填写团购链接', trigger: 'blur' },
    { pattern: /^https?:\/\/.+/, message: '团购链接需以 http(s):// 开头', trigger: 'blur' }
  ],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

async function loadData() {
  loading.value = true
  try {
    const params: ShopQuery = { page: query.page, pageSize: query.pageSize }
    if (query.keyword.trim()) {
      params.keyword = query.keyword.trim()
    }
    if (query.city.trim()) {
      params.city = query.city.trim()
    }
    if (query.status) {
      params.status = query.status
    }
    if (query.reviewStatus !== undefined && query.reviewStatus !== null) {
      params.reviewStatus = query.reviewStatus
    }
    const result = await fetchShops(params)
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
  query.city = ''
  query.status = undefined
  query.reviewStatus = undefined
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

function openEdit(row: ShopItem) {
  editingId.value = row.id
  formCity.value = row.city ?? ''
  form.name = row.name
  form.coverUrl = row.coverUrl
  form.address = row.address
  form.longitude = Number(row.longitude)
  form.latitude = Number(row.latitude)
  form.grouponShopUrl = row.grouponShopUrl ?? ''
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
    const payload = {
      name: form.name.trim(),
      coverUrl: form.coverUrl,
      address: form.address.trim(),
      longitude: form.longitude as number,
      latitude: form.latitude as number,
      grouponShopUrl: form.grouponShopUrl.trim(),
      status: form.status
    }
    if (editingId.value) {
      await updateShop(editingId.value, payload)
      ElMessage.success('保存成功')
    }
    formVisible.value = false
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    submitting.value = false
  }
}

async function toggleStatus(row: ShopItem) {
  const nextStatus = row.status === 1 ? 2 : 1
  const actionText = nextStatus === 1 ? '上架' : '下架'
  try {
    await updateShopStatus(row.id, nextStatus)
    ElMessage.success(`已${actionText}`)
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

async function toggleReview(row: ShopItem) {
  const next = row.reviewStatus === 1 ? 0 : 1
  try {
    await updateShopReviewStatus(row.id, next)
    ElMessage.success(next === 1 ? '已标记为已处理' : '已标记为未处理')
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

async function openTagDialog(row: ShopDishItem) {
  tagTarget.value = row
  selectedTagIds.value = row.tags.map((tag) => tag.id)
  newTagName.value = ''
  tagVisible.value = true
  try {
    tagOptions.value = await fetchTags()
  } catch {
    tagOptions.value = []
  }
}

async function handleCreateTag() {
  const name = newTagName.value.trim()
  if (!name) {
    ElMessage.warning('请输入标签名称')
    return
  }
  tagCreating.value = true
  try {
    const tag = await createTag(name)
    if (!tagOptions.value.some((item) => item.id === tag.id)) {
      tagOptions.value = [...tagOptions.value, tag]
    }
    if (!selectedTagIds.value.includes(tag.id)) {
      selectedTagIds.value = [...selectedTagIds.value, tag.id]
    }
    newTagName.value = ''
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    tagCreating.value = false
  }
}

async function submitTags() {
  if (!tagTarget.value) {
    return
  }
  tagSubmitting.value = true
  try {
    await updateShopDishTags(tagTarget.value.id, selectedTagIds.value)
    ElMessage.success('标签已保存，将对所有用户生效')
    tagVisible.value = false
    await loadShopDishes()
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    tagSubmitting.value = false
  }
}

async function handleDelete(row: ShopItem) {
  const tip = row.dishCount > 0
    ? `该店铺已关联 ${row.dishCount} 道菜品，删除后店铺将不可见，确认删除吗？`
    : `确认删除店铺「${row.name}」吗？`
  try {
    await ElMessageBox.confirm(tip, '删除确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await deleteShop(row.id)
    ElMessage.success('已删除')
    await loadData()
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

async function openDishDrawer(row: ShopItem) {
  currentShop.value = row
  shopDishQuery.page = 1
  drawerVisible.value = true
  await loadShopDishes()
}

async function loadShopDishes() {
  if (!currentShop.value) {
    return
  }
  shopDishLoading.value = true
  try {
    const result = await fetchShopDishes(currentShop.value.id, shopDishQuery.page, shopDishQuery.pageSize)
    shopDishes.value = result.records
    shopDishTotal.value = result.total
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    shopDishLoading.value = false
  }
}

function handleShopDishSizeChange() {
  shopDishQuery.page = 1
  loadShopDishes()
}

async function refreshShopDishViews() {
  await loadShopDishes()
  await loadData()
}

async function openAddDish() {
  addForm.dishId = null
  addForm.grouponUrl = ''
  addVisible.value = true
  nextTick(() => addFormRef.value?.clearValidate())
  try {
    const result = await fetchDishes({ page: 1, pageSize: 100, status: 1 })
    dishOptions.value = result.records
  } catch {
    dishOptions.value = []
  }
}

async function submitAddDish() {
  if (!addFormRef.value || !currentShop.value || !addForm.dishId) {
    return
  }
  const valid = await addFormRef.value.validate().catch(() => false)
  if (!valid) {
    return
  }
  addSubmitting.value = true
  try {
    await addShopDish(currentShop.value.id, addForm.dishId, addForm.grouponUrl.trim())
    ElMessage.success('已添加')
    addVisible.value = false
    await refreshShopDishViews()
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    addSubmitting.value = false
  }
}

function openEditShopDish(row: ShopDishItem) {
  editingShopDish.value = row
  editShopDishForm.grouponUrl = row.grouponUrl
  editShopDishForm.status = row.status
  editShopDishVisible.value = true
  nextTick(() => editShopDishFormRef.value?.clearValidate())
}

async function submitEditShopDish() {
  if (!editShopDishFormRef.value || !editingShopDish.value) {
    return
  }
  const valid = await editShopDishFormRef.value.validate().catch(() => false)
  if (!valid) {
    return
  }
  editShopDishSubmitting.value = true
  try {
    await updateShopDish(editingShopDish.value.id, {
      grouponUrl: editShopDishForm.grouponUrl.trim(),
      status: editShopDishForm.status
    })
    ElMessage.success('保存成功')
    editShopDishVisible.value = false
    await refreshShopDishViews()
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    editShopDishSubmitting.value = false
  }
}

async function toggleShopDish(row: ShopDishItem) {
  try {
    await updateShopDish(row.id, { status: row.status === 1 ? 2 : 1 })
    ElMessage.success(row.status === 1 ? '已下架' : '已上架')
    await refreshShopDishViews()
  } catch {
    // 错误提示已由请求拦截器统一处理
  }
}

async function removeShopDish(row: ShopDishItem) {
  try {
    await ElMessageBox.confirm(`确认从本店移除菜品「${row.dishName}」吗？`, '移除确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await deleteShopDish(row.id)
    ElMessage.success('已移除')
    await refreshShopDishViews()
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
  width: 200px;
}

.filter-city {
  width: 120px;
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

.mini-cover {
  width: 40px;
  height: 40px;
  border-radius: 4px;
  display: block;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.form-alert {
  margin-bottom: 16px;
}

.coordinate-input {
  width: 100%;
}

.full-width {
  width: 100%;
}

.form-hint {
  width: 100%;
  margin-top: 4px;
  font-size: 12px;
  color: #a3a9b3;
}

.drawer-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.drawer-hint {
  font-size: 12px;
  color: #8a9099;
}

.muted {
  color: #c3c8d0;
}

.dish-tag {
  margin-right: 4px;
  margin-bottom: 2px;
}

.new-tag-row {
  display: flex;
  gap: 8px;
  width: 100%;
}
</style>