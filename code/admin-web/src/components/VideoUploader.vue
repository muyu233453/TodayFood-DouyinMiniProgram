<template>
  <div class="video-uploader">
    <video v-if="modelValue && !uploading" class="preview" :src="modelValue" controls preload="metadata" />
    <div v-if="uploading" class="uploading">
      <el-progress :percentage="percent" :stroke-width="6" />
      <span class="hint">视频上传中，请勿关闭页面</span>
    </div>
    <el-upload
      class="upload-action"
      :show-file-list="false"
      :auto-upload="false"
      :disabled="uploading"
      accept="video/mp4,video/webm"
      :on-change="handleChange"
    >
      <el-button :icon="Upload" :loading="uploading">{{ modelValue ? '更换视频' : '上传视频' }}</el-button>
      <span class="hint">仅支持 MP4 / WebM，≤2GB</span>
    </el-upload>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage, type UploadFile } from 'element-plus'
import { Upload } from '@element-plus/icons-vue'
import { uploadVideo } from '@/api/file'

defineProps<{ modelValue: string }>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
}>()

const uploading = ref(false)
const percent = ref(0)

async function handleChange(file: UploadFile) {
  const raw = file.raw
  if (!raw) {
    return
  }
  if (!['video/mp4', 'video/webm'].includes(raw.type)) {
    ElMessage.error('仅支持 MP4、WebM 格式视频')
    return
  }
  if (raw.size > 2 * 1024 * 1024 * 1024) {
    ElMessage.error('视频不能超过 2GB')
    return
  }
  uploading.value = true
  percent.value = 0
  try {
    const result = await uploadVideo(raw, (value) => {
      percent.value = value
    })
    emit('update:modelValue', result.url)
    ElMessage.success('视频上传成功')
  } catch {
    // 错误提示已由请求拦截器统一处理
  } finally {
    uploading.value = false
  }
}
</script>

<style scoped>
.video-uploader {
  width: 100%;
}

.preview {
  width: 100%;
  max-height: 220px;
  border-radius: 8px;
  background: #000;
  display: block;
  margin-bottom: 10px;
}

.uploading {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
}

.upload-action {
  display: flex;
  align-items: center;
  gap: 10px;
}

.hint {
  font-size: 12px;
  color: #a3a9b3;
  margin-left: 10px;
}
</style>