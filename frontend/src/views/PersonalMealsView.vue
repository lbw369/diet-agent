<template>
  <div class="personal-meals-page">
    <div class="page-hero-bar">
      <div>
        <h2 class="page-hero-title">个人餐食库</h2>
        <p class="page-hero-desc">维护你的常吃餐食与多维标签，聊天推荐切换「个人库」时将优先从此检索。</p>
      </div>
      <a-space>
        <a-button @click="loadAll(true)" :loading="loading">
          <template #icon><ReloadOutlined /></template>
          刷新
        </a-button>
        <a-button type="primary" @click="openCreateDrawer">
          <template #icon><PlusOutlined /></template>
          新增餐食
        </a-button>
      </a-space>
    </div>

    <a-card class="diet-card" :bordered="false">
      <div class="filter-toolbar">
        <a-input-search
          v-model:value="keyword"
          placeholder="按餐食名称或标签搜索..."
          allow-clear
          style="max-width: 300px"
        />
        <a-select
          v-model:value="mealTimeFilter"
          placeholder="按用餐时间筛选"
          allow-clear
          style="width: 160px"
          :options="mealTimeFilterOptions"
        />
        <a-select
          v-model:value="tasteFilter"
          placeholder="按口味筛选"
          allow-clear
          style="width: 150px"
          :options="tasteFilterOptions"
        />
        <span class="count-pill">展示 {{ filteredMeals.length }} / {{ meals.length }} 道</span>
      </div>

      <a-spin :spinning="loading">
        <a-row v-if="filteredMeals.length" :gutter="[16, 16]">
          <a-col v-for="meal in filteredMeals" :key="meal.id" :xs="24" :md="12" :xl="8">
            <MealCard
              :meal="meal"
              editable
              :active="drawerOpen && editingId === meal.id"
              @edit="openEditDrawer"
              @delete="handleDelete"
            />
          </a-col>
        </a-row>
        <a-empty
          v-else
          :description="meals.length ? '没有匹配筛选条件的餐食' : '个人餐食库还是空的，点击右上角「新增餐食」添加第一道常吃菜吧'"
          style="padding: 56px 0"
        >
          <a-button v-if="!meals.length" type="primary" @click="openCreateDrawer">
            <template #icon><PlusOutlined /></template>
            立即新增餐食
          </a-button>
        </a-empty>
      </a-spin>
    </a-card>

    <!-- Slide-over Editor Drawer -->
    <a-drawer
      v-model:open="drawerOpen"
      :title="editingId ? `编辑餐食 #${editingId}` : '新增个人餐食'"
      placement="right"
      :width="520"
      :mask-closable="false"
    >
      <template #extra>
        <a-tag :color="editingId ? 'orange' : 'green'" :bordered="false">
          {{ editingId ? '编辑模式' : '新建模式' }}
        </a-tag>
      </template>

      <a-form
        ref="formRef"
        :model="formState"
        :rules="rules"
        layout="vertical"
        @finish="handleSubmit"
      >
        <a-form-item label="餐食名称" name="name">
          <a-input
            v-model:value="formState.name"
            placeholder="例如：番茄鸡蛋面、香煎鸡胸肉沙拉"
            allow-clear
          />
        </a-form-item>

        <a-divider style="margin: 12px 0 18px">
          <span style="font-size: 12px; color: #788e84">7 维槽位标签（支持多选与关键词检索）</span>
        </a-divider>

        <a-row :gutter="12">
          <a-col
            v-for="meta in SLOT_META"
            :key="meta.key"
            :xs="24"
            :sm="meta.key === 'mealTime' ? 24 : 12"
          >
            <a-form-item :label="meta.label" :name="meta.key">
              <a-select
                v-model:value="formState[meta.key]"
                mode="multiple"
                allow-clear
                show-search
                :max-tag-count="3"
                :placeholder="meta.placeholder"
                :options="getSlotSelectOptions(meta.key)"
              />
            </a-form-item>
          </a-col>
        </a-row>

        <div class="drawer-footer-bar">
          <a-space>
            <a-button @click="drawerOpen = false">取消</a-button>
            <a-button @click="resetForm">清空</a-button>
            <a-button type="primary" html-type="submit" :loading="saving">
              <template #icon><SaveOutlined /></template>
              {{ editingId ? '保存修改' : '创建餐食' }}
            </a-button>
          </a-space>
        </div>
      </a-form>
    </a-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { message, type FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';
import { PlusOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons-vue';
import { dietApi } from '@/api/dietApi';
import { appState, ensureSlotOptions } from '@/stores/appState';
import { SLOT_META, type MealRequest, type MealResponse, type SlotKey } from '@/types/diet';
import MealCard from '@/components/MealCard.vue';

const loading = ref(false);
const saving = ref(false);
const drawerOpen = ref(false);
const meals = ref<MealResponse[]>([]);
const keyword = ref('');
const mealTimeFilter = ref<string | undefined>(undefined);
const tasteFilter = ref<string | undefined>(undefined);
const editingId = ref<number | null>(null);
const formRef = ref<FormInstance>();

const formState = reactive<MealRequest>({
  name: '',
  mealTime: [],
  mood: [],
  scene: [],
  healthGoal: [],
  cuisine: [],
  taste: [],
  convenience: [],
});

const rules: Record<string, Rule[]> = {
  name: [{ required: true, whitespace: true, message: '请填写餐食名称', trigger: 'blur' }],
  mealTime: [
    {
      required: true,
      type: 'array',
      min: 1,
      message: '请至少选择一个用餐时间标签',
      trigger: 'change',
    },
  ],
};

function getSlotSelectOptions(key: SlotKey) {
  const list = appState.slotOptions?.[key] || [];
  return list.map((item) => ({ label: item, value: item }));
}

const mealTimeFilterOptions = computed(() => getSlotSelectOptions('mealTime'));
const tasteFilterOptions = computed(() => getSlotSelectOptions('taste'));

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

function resetForm() {
  editingId.value = null;
  formState.name = '';
  for (const meta of SLOT_META) {
    formState[meta.key] = [];
  }
  formRef.value?.clearValidate();
}

function openCreateDrawer() {
  resetForm();
  drawerOpen.value = true;
}

function openEditDrawer(meal: MealResponse) {
  editingId.value = meal.id;
  formState.name = meal.name || '';
  for (const meta of SLOT_META) {
    formState[meta.key] = [...(meal[meta.key] || [])];
  }
  formRef.value?.clearValidate();
  drawerOpen.value = true;
}

async function loadAll(showNotice = false) {
  loading.value = true;
  try {
    const [, personalMeals] = await Promise.all([
      ensureSlotOptions(),
      dietApi.listPersonalMeals(),
    ]);
    meals.value = personalMeals;
    if (showNotice) {
      message.success('餐食列表已刷新');
    }
  } catch (error) {
    message.error(error instanceof Error ? error.message : '加载个人餐食失败');
  } finally {
    loading.value = false;
  }
}

async function handleSubmit() {
  saving.value = true;
  const payload: MealRequest = {
    name: formState.name.trim(),
    mealTime: [...formState.mealTime],
    mood: [...formState.mood],
    scene: [...formState.scene],
    healthGoal: [...formState.healthGoal],
    cuisine: [...formState.cuisine],
    taste: [...formState.taste],
    convenience: [...formState.convenience],
  };

  try {
    if (editingId.value) {
      await dietApi.updatePersonalMeal(editingId.value, payload);
      message.success('餐食已更新');
    } else {
      await dietApi.createPersonalMeal(payload);
      message.success('餐食已创建');
    }
    drawerOpen.value = false;
    resetForm();
    await loadAll();
  } catch (error) {
    message.error(error instanceof Error ? error.message : '保存失败');
  } finally {
    saving.value = false;
  }
}

async function handleDelete(meal: MealResponse) {
  try {
    await dietApi.deletePersonalMeal(meal.id);
    if (editingId.value === meal.id) {
      drawerOpen.value = false;
      resetForm();
    }
    message.success(`已删除「${meal.name}」`);
    await loadAll();
  } catch (error) {
    message.error(error instanceof Error ? error.message : '删除失败');
  }
}

onMounted(() => loadAll());
watch(() => appState.userVersion, () => {
  drawerOpen.value = false;
  resetForm();
  loadAll();
});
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

.drawer-footer-bar {
  display: flex;
  justify-content: flex-end;
  padding-top: 16px;
  margin-top: 8px;
  border-top: 1px solid #edf4f0;
}
</style>
