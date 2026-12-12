<template>
  <a-config-provider :locale="zhCN" :theme="themeConfig">
    <a-app>
      <a-layout class="diet-layout">
        <a-layout-header class="diet-header">
          <div class="diet-header-inner">
            <router-link to="/diet" class="diet-brand">
              <div class="diet-brand-badge">
                <CoffeeOutlined />
              </div>
              <div>
                <div class="diet-brand-title">饮食推荐助手</div>
                <div class="diet-brand-sub">多 Agent 智能膳食规划与推荐</div>
              </div>
            </router-link>

            <div class="desktop-nav-wrap" style="flex: 1; display: flex; justify-content: center; min-width: 0">
              <a-menu
                mode="horizontal"
                class="diet-nav-menu"
                :selected-keys="[activeMenuKey]"
                @click="handleMenuClick"
              >
                <a-menu-item v-for="item in navItems" :key="item.path">
                  <template #icon>
                    <component :is="item.icon" />
                  </template>
                  {{ item.label }}
                </a-menu-item>
              </a-menu>
            </div>

            <a-space size="middle" align="center" style="flex-shrink: 0">
              <a-tooltip title="请求头 X-User-Id，用于区分个人餐食库、会话与 Trace">
                <div class="user-switcher">
                  <UserOutlined class="user-switcher-icon" />
                  <span class="user-switcher-label">用户 ID</span>
                  <a-input-number
                    v-model:value="userIdDraft"
                    :min="1"
                    :max="999999"
                    size="small"
                    :bordered="false"
                    style="width: 68px"
                    @change="handleUserChange"
                  />
                </div>
              </a-tooltip>

              <a-button
                class="mobile-menu-btn"
                type="text"
                shape="circle"
                @click="mobileNavOpen = true"
              >
                <template #icon><MenuOutlined /></template>
              </a-button>
            </a-space>
          </div>
        </a-layout-header>

        <a-layout-content class="diet-content">
          <router-view />
        </a-layout-content>

        <a-drawer
          v-model:open="mobileNavOpen"
          title="导航菜单"
          placement="right"
          :width="260"
        >
          <a-menu
            mode="inline"
            :selected-keys="[activeMenuKey]"
            style="border-inline-end: none"
            @click="handleMobileMenuClick"
          >
            <a-menu-item v-for="item in navItems" :key="item.path">
              <template #icon>
                <component :is="item.icon" />
              </template>
              {{ item.label }}
            </a-menu-item>
          </a-menu>
        </a-drawer>
      </a-layout>
    </a-app>
  </a-config-provider>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { message, theme as antdTheme } from 'ant-design-vue';
import zhCN from 'ant-design-vue/es/locale/zh_CN';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import {
  HomeOutlined,
  MessageOutlined,
  HeartOutlined,
  AppstoreOutlined,
  BranchesOutlined,
  BarChartOutlined,
  UserOutlined,
  MenuOutlined,
  CoffeeOutlined,
} from '@ant-design/icons-vue';
import { appState, switchUserId } from '@/stores/appState';

dayjs.locale('zh-cn');

const route = useRoute();
const router = useRouter();

const mobileNavOpen = ref(false);
const userIdDraft = ref<number>(appState.userId);

const themeConfig = {
  algorithm: antdTheme.defaultAlgorithm,
  token: {
    colorPrimary: '#159969',
    colorSuccess: '#10b981',
    colorWarning: '#f59e0b',
    colorError: '#ef4444',
    colorInfo: '#159969',
    colorTextBase: '#163026',
    borderRadius: 12,
    borderRadiusLG: 16,
    fontFamily:
      "'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, sans-serif",
  },
  components: {
    Button: {
      controlHeight: 36,
      borderRadius: 10,
    },
    Card: {
      borderRadiusLG: 18,
    },
    Table: {
      headerBg: '#f4faf6',
      headerColor: '#3f5a4f',
      rowHoverBg: '#f6fcf9',
    },
  },
};

const navItems = [
  { path: '/diet', label: '首页', icon: HomeOutlined },
  { path: '/diet/chat', label: '聊天推荐', icon: MessageOutlined },
  { path: '/diet/meals/personal', label: '个人餐食', icon: HeartOutlined },
  { path: '/diet/meals/public', label: '公共餐食', icon: AppstoreOutlined },
  { path: '/admin/traces', label: 'Trace 调试', icon: BranchesOutlined },
  { path: '/admin/evaluations', label: '评估报告', icon: BarChartOutlined },
];

const activeMenuKey = computed(() => route.path || '/diet');

watch(
  () => appState.userId,
  (val) => {
    userIdDraft.value = val;
  }
);

function handleMenuClick({ key }: { key: string | number }) {
  router.push(String(key));
}

function handleMobileMenuClick({ key }: { key: string | number }) {
  mobileNavOpen.value = false;
  router.push(String(key));
}

let userTimer: number | undefined;
function handleUserChange(val: number | string | null) {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 1) return;
  window.clearTimeout(userTimer);
  userTimer = window.setTimeout(() => {
    if (Math.floor(num) !== appState.userId) {
      switchUserId(Math.floor(num));
      message.success(`已切换至用户 #${appState.userId}`);
    }
  }, 350);
}
</script>

<style scoped>
.user-switcher {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px 4px 12px;
  border-radius: 999px;
  border: 1px solid #d5e8df;
  background: #f5fbf8;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.user-switcher:hover {
  border-color: #159969;
  box-shadow: 0 2px 10px rgba(21, 153, 105, 0.1);
}

.user-switcher-icon {
  color: #159969;
  font-size: 14px;
}

.user-switcher-label {
  font-size: 12.5px;
  color: #556c62;
  white-space: nowrap;
}
</style>
