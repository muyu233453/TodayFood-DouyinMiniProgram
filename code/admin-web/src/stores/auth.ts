import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { loginApi } from '@/api/auth'
import { TOKEN_KEY } from '@/utils/request'

const NAME_KEY = 'today_eat_admin_name'
const ROLE_KEY = 'today_eat_admin_role'
const ID_KEY = 'today_eat_admin_id'

export const useAuthStore = defineStore('auth', () => {
  const userId = ref(Number(localStorage.getItem(ID_KEY) ?? 0))
  const token = ref(localStorage.getItem(TOKEN_KEY) ?? '')
  const displayName = ref(localStorage.getItem(NAME_KEY) ?? '')
  const role = ref(Number(localStorage.getItem(ROLE_KEY) ?? 0))

  const isLoggedIn = computed(() => Boolean(token.value))
  const isSuperAdmin = computed(() => role.value === 1)

  async function login(username: string, password: string) {
    const result = await loginApi({ username, password })
    userId.value = result.id
    token.value = result.token
    displayName.value = result.displayName
    role.value = result.role
    localStorage.setItem(ID_KEY, String(result.id))
    localStorage.setItem(TOKEN_KEY, result.token)
    localStorage.setItem(NAME_KEY, result.displayName)
    localStorage.setItem(ROLE_KEY, String(result.role))
  }

  function logout() {
    userId.value = 0
    token.value = ''
    displayName.value = ''
    role.value = 0
    localStorage.removeItem(ID_KEY)
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(NAME_KEY)
    localStorage.removeItem(ROLE_KEY)
  }

  return { userId, token, displayName, role, isLoggedIn, isSuperAdmin, login, logout }
})