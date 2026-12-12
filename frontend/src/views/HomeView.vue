<template>
  <div class="home-page">
    <a-row :gutter="[20, 20]" align="stretch">
      <a-col :xs="24" :lg="15">
        <a-card class="diet-card hero-card" :bordered="false">
          <div class="hero-content">
            <a-tag color="green" :bordered="false" class="hero-pill">
              <template #icon><ThunderboltOutlined /></template>
              多 Agent 协同 · 智能饮食推荐引擎
            </a-tag>

            <h1 class="hero-heading">
              清爽一点，<br />
              用更轻松的方式决定<span class="hero-accent">今天吃什么</span>
            </h1>

            <p class="hero-subtitle">
              维护你的个人常吃餐食库，也可以直接从公共餐食库体验。系统将基于用餐时间、心情、场景、健康目标、菜系、口味和便利程度进行多轮澄清与精准重排推荐。
            </p>

            <a-space size="middle" wrap style="margin-top: 26px">
              <a-button type="primary" size="large" shape="round" @click="router.push('/diet/chat')">
                <template #icon><MessageOutlined /></template>
                开始聊天推荐
              </a-button>
              <a-button size="large" shape="round" @click="router.push('/diet/meals/personal')">
                <template #icon><HeartOutlined /></template>
                管理个人餐食
              </a-button>
              <a-button size="large" shape="round" @click="router.push('/admin/traces')">
                <template #icon><BranchesOutlined /></template>
                查看 Trace 链路
              </a-button>
            </a-space>

            <div class="hero-quick-prompts">
              <span class="quick-label">试试这样问：</span>
              <a-space :size="[8, 8]" wrap>
                <a-tag
                  v-for="prompt in samplePrompts"
                  :key="prompt"
                  class="prompt-chip"
                  @click="askPrompt(prompt)"
                >
                  {{ prompt }}
                </a-tag>
              </a-space>
            </div>
          </div>
        </a-card>
      </a-col>

      <a-col :xs="24" :lg="9">
        <div class="kpi-stack">
          <a-card class="diet-card kpi-card" :bordered="false">
            <div class="kpi-inner">
              <div class="kpi-icon kpi-green">
                <HeartOutlined />
              </div>
              <div class="kpi-body">
                <a-skeleton :loading="loading" active :paragraph="{ rows: 1 }" :title="false">
                  <a-statistic
                    title="个人餐食库"
                    :value="stats.personalCount"
                    suffix="道"
                    :value-style="{ fontWeight: 700, color: '#163026', fontSize: '28px' }"
                  />
                </a-skeleton>
                <div class="kpi-desc">私有常吃清单，支持标签化检索与个性化推荐</div>
              </div>
            </div>
          </a-card>

          <a-card class="diet-card kpi-card" :bordered="false">
            <div class="kpi-inner">
              <div class="kpi-icon kpi-blue">
                <AppstoreOutlined />
              </div>
              <div class="kpi-body">
                <a-skeleton :loading="loading" active :paragraph="{ rows: 1 }" :title="false">
                  <a-statistic
                    title="公共餐食库"
                    :value="stats.publicCount"
                    suffix="道"
                    :value-style="{ fontWeight: 700, color: '#163026', fontSize: '28px' }"
                  />
                </a-skeleton>
                <div class="kpi-desc">系统预置精选餐食，无需录入即可快速体验</div>
              </div>
            </div>
          </a-card>

          <a-card class="diet-card kpi-card" :bordered="false">
            <div class="kpi-inner">
              <div class="kpi-icon kpi-amber">
                <UserOutlined />
              </div>
              <div class="kpi-body">
                <a-statistic
                  title="当前活跃用户"
                  :value="`#${appState.userId}`"
                  :value-style="{ fontWeight: 700, color: '#159969', fontSize: '28px' }"
                />
                <div class="kpi-desc">所有 API 请求自动携带 X-User-Id 请求头</div>
              </div>
            </div>
          </a-card>
        </div>
      </a-col>
    </a-row>

    <a-row :gutter="[20, 20]" style="margin-top: 22px">
      <a-col v-for="feature in features" :key="feature.path" :xs="24" :md="8">
        <a-card
          class="diet-card diet-card-hoverable feature-card"
          :bordered="false"
          hoverable
          @click="router.push(feature.path)"
        >
          <div class="feature-header">
            <div class="feature-icon" :style="{ background: feature.bg, color: feature.color }">
              <component :is="feature.icon" />
            </div>
            <RightOutlined class="feature-arrow" />
          </div>
          <h3 class="feature-title">{{ feature.title }}</h3>
          <p class="feature-desc">{{ feature.desc }}</p>
          <div class="feature-footer">
            <a-tag :color="feature.tagColor" :bordered="false">{{ feature.tag }}</a-tag>
          </div>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import {
  ThunderboltOutlined,
  MessageOutlined,
  HeartOutlined,
  BranchesOutlined,
  AppstoreOutlined,
  UserOutlined,
  BarChartOutlined,
  RightOutlined,
} from '@ant-design/icons-vue';
import { dietApi } from '@/api/dietApi';
import { appState } from '@/stores/appState';

const router = useRouter();
const loading = ref(true);
const stats = reactive({
  personalCount: 0,
  publicCount: 0,
});

const samplePrompts = [
  '晚饭想吃清淡低脂的',
  '早餐想吃方便快捷一点',
  '今天有点累，想吃热乎的家常菜',
  '帮我规划今天的一日三餐',
];

const features = [
  {
    title: '智能对话推荐',
    desc: '自然语言表达饮食诉求，自动槽位抽取与缺失澄清追问，返回带匹配分数的餐食卡片与实时反馈入口。',
    path: '/diet/chat',
    icon: MessageOutlined,
    bg: '#e6f7ef',
    color: '#159969',
    tag: '多轮对话 · 实时推荐',
    tagColor: 'green',
  },
  {
    title: '个人餐食库管理',
    desc: '通过多选标签快速维护常吃餐食，支持按用餐时间与关键词筛选，聊天推荐时可自由切换个人库或公共库。',
    path: '/diet/meals/personal',
    icon: HeartOutlined,
    bg: '#fff2e8',
    color: '#ea580c',
    tag: '7 维标签 · 个人定制',
    tagColor: 'orange',
  },
  {
    title: 'Trace 与评测后台',
    desc: '可视化查看每轮多 Agent 推理时间轴与 Token 耗时，支持人工标注标准答案并一键生成规则 + LLM 综合评估报告。',
    path: '/admin/evaluations',
    icon: BarChartOutlined,
    bg: '#eef2ff',
    color: '#4f46e5',
    tag: '可观测性 · 批量评估',
    tagColor: 'geekblue',
  },
];

async function loadStats() {
  loading.value = true;
  try {
    const [personal, publicMeals] = await Promise.all([
      dietApi.listPersonalMeals(),
      dietApi.listPublicMeals(),
    ]);
    stats.personalCount = personal.length;
    stats.publicCount = publicMeals.length;
  } catch (error) {
    message.error(error instanceof Error ? error.message : '首页统计加载失败');
  } finally {
    loading.value = false;
  }
}

function askPrompt(prompt: string) {
  appState.pendingChatPrompt = prompt;
  router.push('/diet/chat');
}

onMounted(loadStats);
watch(() => appState.userVersion, loadStats);
</script>

<style scoped>
.hero-card {
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(circle at 92% 14%, rgba(16, 185, 129, 0.16), transparent 44%),
    linear-gradient(135deg, #ffffff 0%, #f1faf5 100%) !important;
}

.hero-content {
  padding: 16px 12px;
}

.hero-pill {
  border-radius: 999px;
  padding: 4px 12px;
  font-size: 12.5px;
  font-weight: 500;
  margin-bottom: 18px;
}

.hero-heading {
  margin: 0 0 16px;
  font-size: clamp(28px, 3.8vw, 44px);
  font-weight: 800;
  line-height: 1.18;
  letter-spacing: -0.03em;
  color: #122b21;
}

.hero-accent {
  background: linear-gradient(120deg, #159969 0%, #27bd88 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.hero-subtitle {
  margin: 0;
  max-width: 600px;
  color: #556c62;
  font-size: 15px;
  line-height: 1.78;
}

.hero-quick-prompts {
  margin-top: 26px;
  padding-top: 18px;
  border-top: 1px dashed #d8ebe1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.quick-label {
  font-size: 12.5px;
  color: #6b8076;
  font-weight: 500;
}

.prompt-chip {
  cursor: pointer;
  border-radius: 999px;
  padding: 3px 11px;
  background: #ffffff;
  border-color: #d6e9df;
  color: #214a3a;
  transition: all 0.18s ease;
}

.prompt-chip:hover {
  border-color: #159969;
  color: #159969;
  background: #effaf4;
}

.kpi-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
}

.kpi-card {
  flex: 1;
  display: flex;
  align-items: center;
}

.kpi-card :deep(.ant-card-body) {
  width: 100%;
  padding: 18px 22px;
}

.kpi-inner {
  display: flex;
  align-items: center;
  gap: 16px;
}

.kpi-icon {
  width: 50px;
  height: 50px;
  border-radius: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  flex-shrink: 0;
}

.kpi-green {
  background: #e6f7ef;
  color: #159969;
}

.kpi-blue {
  background: #edf4ff;
  color: #2563eb;
}

.kpi-amber {
  background: #fef3c7;
  color: #d97706;
}

.kpi-body {
  min-width: 0;
  flex: 1;
}

.kpi-desc {
  font-size: 12px;
  color: #6f847b;
  margin-top: 2px;
}

.feature-card {
  height: 100%;
}

.feature-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.feature-icon {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}

.feature-arrow {
  color: #93a79e;
  transition: transform 0.2s ease, color 0.2s ease;
}

.feature-card:hover .feature-arrow {
  transform: translateX(4px);
  color: #159969;
}

.feature-title {
  margin: 0 0 8px;
  font-size: 17px;
  font-weight: 700;
  color: #163026;
}

.feature-desc {
  margin: 0 0 14px;
  font-size: 13.5px;
  line-height: 1.65;
  color: #5d746a;
}

.feature-footer {
  margin-top: auto;
}
</style>
