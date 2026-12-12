<template>
  <a-card
    class="meal-item-card"
    :class="{ 'is-editing': active }"
    :body-style="{ padding: compact ? '14px 16px' : '18px 20px' }"
    :bordered="true"
  >
    <div class="meal-card-header">
      <div class="meal-title-wrap">
        <div class="meal-name-row">
          <span class="meal-title">{{ meal.name }}</span>
          <a-tag
            v-if="meal.sourceType"
            :color="meal.sourceType === 'PERSONAL' ? 'green' : 'geekblue'"
            class="source-tag"
          >
            {{ meal.sourceType === 'PERSONAL' ? '个人库' : meal.sourceType === 'PUBLIC' ? '公共库' : meal.sourceType }}
          </a-tag>
        </div>
        <div v-if="matchPercent > 0" class="match-bar-row">
          <span class="match-label">综合匹配度</span>
          <a-progress
            :percent="matchPercent"
            size="small"
            :stroke-color="matchColor"
            :show-info="false"
            style="width: 110px; margin: 0"
          />
          <span class="match-value" :style="{ color: matchColor }">{{ matchPercent }}%</span>
        </div>
      </div>

      <div v-if="editable" class="meal-actions-top">
        <a-tooltip title="编辑餐食">
          <a-button size="small" type="text" @click="$emit('edit', meal)">
            <template #icon><EditOutlined /></template>
          </a-button>
        </a-tooltip>
        <a-popconfirm
          :title="`确定删除「${meal.name}」吗？`"
          ok-text="删除"
          cancel-text="取消"
          ok-type="danger"
          @confirm="$emit('delete', meal)"
        >
          <a-tooltip title="删除餐食">
            <a-button size="small" type="text" danger>
              <template #icon><DeleteOutlined /></template>
            </a-button>
          </a-tooltip>
        </a-popconfirm>
      </div>
    </div>

    <div v-if="tagEntries.length" class="meal-tags-wrap">
      <a-tag
        v-for="entry in tagEntries"
        :key="entry.key"
        :color="entry.color"
        :bordered="false"
        class="slot-tag"
      >
        <span class="slot-tag-label">{{ entry.label }}</span>
        <span class="slot-tag-sep">·</span>
        <span>{{ entry.value }}</span>
      </a-tag>
    </div>
    <div v-else class="meal-tags-empty">暂未配置标签</div>

    <div v-if="feedback" class="meal-feedback-bar">
      <a-space size="small" wrap>
        <a-button
          size="small"
          shape="round"
          :type="selectedFeedback === 'LIKE' ? 'primary' : 'default'"
          :loading="submittingAction === 'LIKE'"
          @click="handleFeedback('LIKE')"
        >
          <template #icon><LikeOutlined /></template>
          喜欢
        </a-button>
        <a-button
          size="small"
          shape="round"
          :type="selectedFeedback === 'ADOPT' ? 'primary' : 'default'"
          :loading="submittingAction === 'ADOPT'"
          @click="handleFeedback('ADOPT')"
        >
          <template #icon><CheckCircleOutlined /></template>
          采纳
        </a-button>
        <a-button
          size="small"
          shape="round"
          :danger="selectedFeedback === 'DISLIKE'"
          :type="selectedFeedback === 'DISLIKE' ? 'primary' : 'default'"
          :loading="submittingAction === 'DISLIKE'"
          @click="handleFeedback('DISLIKE')"
        >
          <template #icon><DislikeOutlined /></template>
          不合适
        </a-button>
      </a-space>
    </div>
  </a-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  EditOutlined,
  DeleteOutlined,
  LikeOutlined,
  CheckCircleOutlined,
  DislikeOutlined,
} from '@ant-design/icons-vue';
import { SLOT_META, type MealResponse } from '@/types/diet';

const props = defineProps<{
  meal: MealResponse;
  editable?: boolean;
  feedback?: boolean;
  compact?: boolean;
  active?: boolean;
  selectedFeedback?: 'LIKE' | 'ADOPT' | 'DISLIKE';
}>();

const emit = defineEmits<{
  (e: 'edit', meal: MealResponse): void;
  (e: 'delete', meal: MealResponse): void;
  (e: 'feedback', payload: { meal: MealResponse; action: 'LIKE' | 'ADOPT' | 'DISLIKE' }): void;
}>();

const submittingAction = ref<string | null>(null);

const matchPercent = computed(() => {
  if (!props.meal.matchScore || props.meal.matchScore <= 0) return 0;
  return Math.min(100, Math.round(props.meal.matchScore * 100));
});

const matchColor = computed(() => {
  if (matchPercent.value >= 80) return '#159969';
  if (matchPercent.value >= 60) return '#fa8c16';
  return '#597ef7';
});

const tagEntries = computed(() => {
  const result: { key: string; label: string; value: string; color: string }[] = [];
  for (const meta of SLOT_META) {
    const values = props.meal[meta.key] || [];
    for (const value of values) {
      result.push({
        key: `${meta.key}-${value}`,
        label: meta.label,
        value,
        color: meta.color,
      });
    }
  }
  return result;
});

function handleFeedback(action: 'LIKE' | 'ADOPT' | 'DISLIKE') {
  submittingAction.value = action;
  emit('feedback', { meal: props.meal, action });
  window.setTimeout(() => {
    submittingAction.value = null;
  }, 450);
}
</script>

<style scoped>
.meal-item-card {
  border-radius: 16px !important;
  border-color: #e2efe8 !important;
  background: #ffffff !important;
  transition: all 0.2s ease;
  height: 100%;
}

.meal-item-card:hover {
  border-color: rgba(21, 153, 105, 0.42) !important;
  box-shadow: 0 8px 24px rgba(21, 94, 67, 0.08);
}

.meal-item-card.is-editing {
  border-color: #159969 !important;
  box-shadow: 0 0 0 3px rgba(21, 153, 105, 0.14);
}

.meal-card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.meal-title-wrap {
  min-width: 0;
  flex: 1;
}

.meal-name-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.meal-title {
  font-size: 16px;
  font-weight: 600;
  color: #163026;
  line-height: 1.35;
}

.source-tag {
  border-radius: 999px;
  font-size: 11px;
  line-height: 18px;
  margin-inline-end: 0;
}

.match-bar-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}

.match-label {
  font-size: 12px;
  color: #6b8076;
}

.match-value {
  font-size: 12px;
  font-weight: 600;
}

.meal-actions-top {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.meal-tags-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.slot-tag {
  border-radius: 999px;
  margin-inline-end: 0;
  font-size: 12px;
  padding-inline: 9px;
}

.slot-tag-label {
  opacity: 0.78;
}

.slot-tag-sep {
  margin: 0 3px;
  opacity: 0.5;
}

.meal-tags-empty {
  font-size: 12.5px;
  color: #93a39b;
}

.meal-feedback-bar {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed #e6f0eb;
}
</style>
