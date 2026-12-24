<template>
  <div class="login-page">
    <div class="login-panel">
      <section class="intro">
        <div class="intro-logo">吃</div>
        <h1>今天吃什么</h1>
        <p class="intro-sub">抖音小程序配套运营后台</p>
        <ul class="intro-list">
          <li>店铺、菜品、教程素材统一维护</li>
          <li>内容审核与用户管理</li>
          <li>操作留痕，便于追溯</li>
        </ul>
      </section>

      <section class="form-wrap">
        <h2>账号登录</h2>
        <p class="tip">请使用后台账号登录</p>
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          @submit.prevent="handleSubmit"
        >
          <el-form-item label="账号" prop="username">
            <el-input
              v-model="form.username"
              size="large"
              placeholder="请输入账号"
              :prefix-icon="User"
            />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              size="large"
              type="password"
              show-password
              placeholder="请输入密码"
              :prefix-icon="Lock"
              @keyup.enter="handleSubmit"
            />
          </el-form-item>
          <el-button type="primary" size="large" class="submit" :loading="loading" @click="handleSubmit">
            登录
          </el-button>
        </el-form>
        <p class="note">开发环境已内置测试账号，请使用管理员提供的账号登录</p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import { Lock, User } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const formRef = ref<FormInstance>()
const loading = ref(false)
const form = reactive({
  username: '',
  password: ''
})

const rules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

async function handleSubmit() {
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) {
    return
  }
  loading.value = true
  try {
    await auth.login(form.username, form.password)
    const redirect = (route.query.redirect as string | undefined) ?? '/dashboard'
    router.push(redirect)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  padding: 24px;
  background: linear-gradient(135deg, #ffe4e9 0%, #fff4ef 55%, #f5f6f8 100%);
}

.login-panel {
  display: flex;
  width: 860px;
  max-width: 100%;
  min-height: 460px;
  border-radius: 18px;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 24px 60px rgba(31, 35, 41, 0.12);
}

.intro {
  flex: 1;
  padding: 48px 40px;
  color: #fff;
  background: var(--today-eat-gradient);
}

.intro-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.18);
  font-size: 24px;
  font-weight: 700;
}

.intro h1 {
  margin: 26px 0 8px;
  font-size: 28px;
}

.intro-sub {
  margin: 0 0 32px;
  font-size: 14px;
  opacity: 0.85;
}

.intro-list {
  margin: 0;
  padding-left: 18px;
  font-size: 14px;
  line-height: 2;
  opacity: 0.92;
}

.form-wrap {
  width: 380px;
  max-width: 100%;
  padding: 48px 40px;
}

.form-wrap h2 {
  margin: 0 0 6px;
  font-size: 22px;
}

.tip {
  margin: 0 0 24px;
  font-size: 13px;
  color: #8a8f99;
}

.submit {
  width: 100%;
  margin-top: 8px;
}

.note {
  margin-top: 18px;
  font-size: 12px;
  color: #a3a9b3;
  text-align: center;
}

@media (max-width: 720px) {
  .intro {
    display: none;
  }
}
</style>