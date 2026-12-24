<template>
  <el-upload
    class="image-uploader"
    :show-file-list="false"
    :http-request="handleRequest"
    :before-upload="beforeUpload"
    accept="image/jpeg,image/png,image/webp"
  >
    <div v-if="modelValue" class="preview">
      <img :src="modelValue" alt="封面" />
      <div class="mask">点击更换</div>
    </div>
    <div v-else v-loading="uploading" class="placeholder">
      <el-icon><Plus /></el-icon>
      <span>上传图片</span>
      <span class="hint">JPG / PNG / WebP，≤10MB</span>
    </div>
  </el-upload>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage, type UploadRawFile, type UploadRequestOptions } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { uploadImage } from '@/api/file'

const props = defineProps<{
  modelValue: string
  scene: 'shop_cover' | 'dish_cover' | 'tutorial_cover'
}>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
}>()

const uploading = ref(false)

function beforeUpload(file: UploadRawFile) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowed.includes(file.type)) {
    ElMessage.error('仅支持 JPG、PNG、WebP 格式图片')
    return false
  }
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.error('图片不能超过 10MB')
    return false
  }
  return true
}

async function handleRequest(options: UploadRequestOptions) {
  uploading.value = true
  try {
    const result = await uploadImage(options.file, props.scene)
    emit('update:modelValue', result.url)
    ElMessage.success('图片上传成功')
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    uploading.value = false
  }
}
</script>

<style scoped>
.image-uploader :deep(.el-upload) {
  display: block;
}

.preview {
  position: relative;
  width: 120px;
  height: 120px;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
}

.preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.preview .mask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 12px;
  background: rgba(0, 0, 0, 0.45);
  opacity: 0;
  transition: opacity 0.2s;
}

.preview:hover .mask {
  opacity: 1;
}

.placeholder {
  width: 120px;
  height: 120px;
  border: 1px dashed #d5d9e0;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #8a9099;
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.2s;
}

.placeholder:hover {
  border-color: var(--today-eat-primary, #ff375f);
}

.placeholder .el-icon {
  font-size: 22px;
}

.placeholder .hint {
  color: #b4bac3;
  font-size: 11px;
}
</style>