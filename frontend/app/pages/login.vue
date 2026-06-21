<template>
  <div class="login-page">
    <div class="login-glow"></div>

    <div class="login-card">
      <!-- Logo -->
      <div class="login-brand">
        <div class="brand-icon">
          <img v-if="showBrand" :src="brandLogo" alt="火宝短剧" @error="showBrand = false" />
          <span v-else class="brand-fallback">火</span>
        </div>
        <div class="brand-text">
          <span class="brand-name">火宝短剧</span>
          <span class="brand-sub">Huobao Shorts</span>
        </div>
      </div>

      <h1 class="login-title">登录账户</h1>
      <p class="login-desc">输入账号信息开始创作</p>

      <form @submit.prevent="handleLogin" class="login-form">
        <label class="field">
          <span class="field-label">用户名</span>
          <div class="input-wrapper">
            <svg class="input-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
            </svg>
            <input
              v-model="form.username"
              class="input"
              :class="{ 'input-error': errorMsg }"
              type="text"
              placeholder="请输入用户名"
              autocomplete="username"
              autofocus
              required
            />
          </div>
        </label>

        <label class="field">
          <span class="field-label">密码</span>
          <div class="input-wrapper">
            <svg class="input-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            <input
              v-model="form.password"
              class="input"
              :class="{ 'input-error': errorMsg }"
              :type="showPassword ? 'text' : 'password'"
              placeholder="请输入密码"
              autocomplete="current-password"
              required
            />
            <button type="button" class="toggle-pw" @click="showPassword = !showPassword">
              <svg v-if="showPassword" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                <line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
              <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
              </svg>
            </button>
          </div>
        </label>

        <p v-if="errorMsg" class="error-msg">{{ errorMsg }}</p>

        <button type="submit" class="btn btn-primary btn-login" :disabled="loading">
          <span v-if="loading" class="loading-spinner"></span>
          <span v-else>登 录</span>
        </button>
      </form>

      <p class="login-hint">
        默认账号：<code>admin</code> / <code>123</code>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import brandLogo from '~/assets/huobao-logo.png'

const { login, isLoggedIn } = useAuth()
const showBrand = ref(true)
const showPassword = ref(false)
const loading = ref(false)
const errorMsg = ref('')
const form = ref({ username: '', password: '' })

// Already logged in → redirect
if (isLoggedIn.value) {
  await navigateTo('/')
}

async function handleLogin() {
  errorMsg.value = ''
  loading.value = true
  try {
    await login(form.value.username.trim(), form.value.password)
    await navigateTo('/')
  } catch (e) {
    errorMsg.value = e.data?.message || e.message || '登录失败，请检查用户名和密码'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-base);
  position: relative;
  overflow: hidden;
}

.login-glow {
  position: absolute;
  top: -200px;
  left: 50%;
  transform: translateX(-50%);
  width: 600px;
  height: 600px;
  background: radial-gradient(circle, rgba(231, 76, 60, 0.08) 0%, transparent 70%);
  pointer-events: none;
}

.login-card {
  width: 380px;
  padding: 40px 36px 36px;
  background: var(--bg-1);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-elevated);
  animation: scaleIn 0.25s var(--ease-out);
  position: relative;
  z-index: 1;
}

@keyframes scaleIn {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 28px;
}

.brand-icon {
  width: 38px;
  height: 38px;
  background: var(--accent-bg);
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(231, 76, 60, 0.12);
  overflow: hidden;
}

.brand-icon img {
  width: 26px;
  height: 26px;
  object-fit: contain;
}

.brand-fallback {
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 700;
  color: var(--accent-text);
}

.brand-text { display: flex; flex-direction: column; line-height: 1; }
.brand-name {
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 700;
  color: var(--text-0);
  letter-spacing: -0.01em;
}
.brand-sub {
  font-size: 10px;
  color: var(--text-3);
  margin-top: 2px;
  letter-spacing: 0.04em;
}

.login-title {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
  color: var(--text-0);
  margin-bottom: 6px;
  letter-spacing: -0.01em;
}

.login-desc {
  font-size: 13px;
  color: var(--text-3);
  margin-bottom: 28px;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.field { display: flex; flex-direction: column; gap: 6px; }
.field-label { font-size: 12px; font-weight: 600; color: var(--text-1); }

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: 12px;
  color: var(--text-3);
  pointer-events: none;
  z-index: 1;
}

.input-wrapper .input {
  padding-left: 36px;
  padding-right: 36px;
  width: 100%;
}

.input-wrapper .input:focus { outline: none; }

.input {
  width: 100%;
  padding: 10px 12px;
  background: var(--bg-base);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-size: 13px;
  color: var(--text-0);
  transition: border-color 0.18s, box-shadow 0.18s;
}

.input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px rgba(231, 76, 60, 0.1);
}

.input::placeholder { color: var(--text-3); }
.input.input-error { border-color: var(--error); }

.toggle-pw {
  position: absolute;
  right: 10px;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-3);
  padding: 4px;
  display: flex;
  align-items: center;
  transition: color 0.15s;
}
.toggle-pw:hover { color: var(--text-1); }

.error-msg {
  font-size: 12px;
  color: var(--error);
  margin-top: -6px;
  animation: shake 0.3s var(--ease-out);
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}

.btn-login {
  width: 100%;
  padding: 11px;
  font-size: 14px;
  font-weight: 600;
  margin-top: 4px;
  border-radius: var(--radius);
  transition: all 0.18s var(--ease-out);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
}

.btn-login:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.login-hint {
  margin-top: 24px;
  text-align: center;
  font-size: 11px;
  color: var(--text-3);
  line-height: 1.6;
}

.login-hint code {
  font-family: monospace;
  background: var(--bg-2);
  padding: 1px 5px;
  border-radius: 3px;
  color: var(--accent-text);
  font-size: 12px;
}
</style>
