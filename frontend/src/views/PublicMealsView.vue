<template>
  <div class="public-meals-page">
    <div class="page-hero-bar">
      <div>
        <h2 class="page-hero-title">公共餐食库</h2>
        <p class="page-hero-desc">系统预置的标准化餐食库（只读），可在聊天页切换至「公共库」直接体验推荐。</p>
      </div>
      <a-space>
        <a-button @click="loadPublic(true)" :loading="loading">
          <template #icon><ReloadOutlined /></template>
          刷新
        </a-button>
        <a-button type="primary" @click="goChatWithPublic">
          <template #icon><MessageOutlined /></template>
          用公共库聊天推荐
        </a-button>
      </a-space>
    </div>

    <a-card class="diet-card" :bordered="false">
      <div class="filter-toolbar">
        <a-input-search
          v-model:value="keyword"
          placeholder="搜索公共餐食名称或标签..."
          allow-clear
          style="max-width: 300px"
        />
        <a-select
          v-model:value="mealTimeFilter"
          placeholder="用餐时间"
          allow-clear
          style="width: 150px"
          :options="mealTimeOptions"
        />
        <a-select
          v-model:value="tasteFilter"
          placeholder="口味偏好"
          allow-clear
          style="width: 150px"
          :options="tasteOptions"
        />
        <span class="count-pill">展示 {{ filteredMeals.length }} / {{ meals.length }} 道</span>
      </div>

      <a-spin :spinning="loading">
        <a-row v-if="filteredMeals.length" :gutter="[16, 16]">
          <a-col v-for="meal in filteredMeals" :key="meal.id" :xs="24" :md="12" :xl="8">
            <MealCard :meal="meal" />
          </a-col>
        </a-row>
        <a-empty v-else description="暂无匹配的公共餐食" style="padding: 56px 0" />
      </a-spin>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import { MessageOutlined, ReloadOutlined } from '@ant-design/icons-vue';
import { dietApi } from '@/api/dietApi';
import { appState, ensureSlotOptions, resetChatSession } from '@/stores/appState';
import { SLOT_META, type MealResponse } from '@/types/diet';
import MealCard from '@/components/MealCard.vue';

const router = useRouter();
const loading = ref(false);
const meals = ref<MealResponse[]>([]);
const keyword = ref('');
const mealTimeFilter = ref<string | undefined>(undefined);
const tasteFilter = ref<string | undefined>(undefined);

const mealTimeOptions = computed(() =>
  (appState.slotOptions?.mealTime || []).map((v) => ({ label: v, value: v }))
);
const tasteOptions = computed(() =>
  (appState.slotOptions?.taste || []).map((v) => ({ label: v, value: v }))
);

const filteredMeals = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  return meals.value.filter((meal) => {
    if (mealTimeFilter.value && !(meal.mealTime || []).includes(mealTimeFilter.value)) {
      return false;
    }
    if (tasteFilter.value && !(meal.taste || []).includes(tasteFilter.value)) {
      return false;
    }
    if (!kw) return true;
    if (meal.name.toLowerCase().includes(kw)) return true;
    return SLOT_META.some((meta) =>
      (meal[meta.key] || []).some((tag) => tag.toLowerCase().includes(kw))
    );
  });
});

async function loadPublic(showNotice = false) {
  loading.value = true;
  try {
    const [, list] = await Promise.all([
      ensureSlotOptions().catch(() => null),
      dietApi.listPublicMeals(),
    ]);
    meals.value = list;
    if (showNotice) {
      message.success('公共餐食已刷新');
    }
  } catch (error) {
    message.error(error instanceof Error ? error.message : '公共餐食加载失败');
  } finally {
    loading.value = false;
  }
}

function goChatWithPublic() {
  if (appState.chat.sourceMode !== 'PUBLIC') {
    appState.chat.sourceMode = 'PUBLIC';
    resetChatSession('已切换至公共餐食库模式。告诉我你的需求，我从公共餐食库为你推荐！');
  }
  router.push('/diet/chat');
}

onMounted(() => loadPublic());
</script>

<style scoped>
.filter-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
}

.count-pill {
  margin-left: auto;
  font-size: 13px;
  color: #5d746a;
  background: #eff7f3;
  padding: 4px 12px;
  border-radius: 999px;
}
</style>
