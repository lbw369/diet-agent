<template>
  <div class="evaluations-page">
    <div class="page-hero-bar">
      <div>
        <h2 class="page-hero-title">批量评估报告</h2>
        <p class="page-hero-desc">基于已落库的请求 Trace 生成规则评分、可选 LLM Judge 与用户反馈归因指标。</p>
      </div>
    </div>

    <!-- Query Card -->
    <a-card class="diet-card" :bordered="false" style="margin-bottom: 18px">
      <a-form layout="inline" class="eval-filter-form" @submit.prevent="runEvaluation">
        <a-form-item label="评估时间范围">
          <a-range-picker
            v-model:value="form.range"
            show-time
            format="YYYY-MM-DD HH:mm"
            :presets="rangePresets"
            :allow-clear="false"
          />
        </a-form-item>

        <a-form-item label="样本上限">
          <a-input-number v-model:value="form.limit" :min="1" :max="500" style="width: 96px" />
        </a-form-item>

        <a-form-item label="启用 LLM Judge">
          <a-switch v-model:checked="form.includeLlmJudge" checked-children="开启" un-checked-children="关闭" />
        </a-form-item>

        <a-form-item>
          <a-button type="primary" html-type="submit" :loading="loading">
            <template #icon><PlayCircleOutlined /></template>
            {{ loading ? '评估生成中...' : '生成评估报告' }}
          </a-button>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- Report Content -->
    <a-spin :spinning="loading" tip="正在计算规则指标与综合评分...">
      <template v-if="report">
        <!-- KPI Row -->
        <a-row :gutter="[18, 18]" style="margin-bottom: 18px">
          <a-col :xs="24" :sm="8">
            <a-card class="diet-card" :bordered="false">
              <a-statistic
                title="纳入评估 Trace 总数"
                :value="report.totalTraces"
                suffix="条"
                :value-style="{ fontWeight: 700, color: '#163026' }"
              />
              <div class="kpi-foot">{{ formatTime(report.startAt) }} ~ {{ formatTime(report.endAt) }}</div>
            </a-card>
          </a-col>
          <a-col :xs="24" :sm="8">
            <a-card class="diet-card" :bordered="false">
              <a-statistic
                title="已人工标注样本"
                :value="report.labeledTraces"
                :suffix="`/ ${report.totalTraces}`"
                :value-style="{ fontWeight: 700, color: '#2563eb' }"
              />
              <div class="kpi-foot">标注覆盖率 {{ labeledRatio }}%</div>
            </a-card>
          </a-col>
          <a-col :xs="24" :sm="8">
            <a-card class="diet-card" :bordered="false">
              <a-statistic
                title="综合平均分"
                :value="report.avgScore != null ? Number(report.avgScore).toFixed(2) : '-'"
                :value-style="{ fontWeight: 700, color: scoreColor(report.avgScore) }"
              />
              <div class="kpi-foot">综合规则、LLM Judge 与用户反馈</div>
            </a-card>
          </a-col>
        </a-row>

        <!-- Metric Averages -->
        <a-card class="diet-card" :bordered="false" title="分项指标均值" style="margin-bottom: 18px">
          <a-row v-if="metricEntries.length" :gutter="[16, 16]">
            <a-col v-for="item in metricEntries" :key="item.key" :xs="24" :sm="12" :md="8" :lg="6">
              <div class="metric-box">
                <div class="metric-head">
                  <span class="metric-name">{{ item.key }}</span>
                  <strong :style="{ color: scoreColor(item.value) }">{{ item.value.toFixed(2) }}</strong>
                </div>
                <a-progress
                  :percent="toPercent(item.value)"
                  size="small"
                  :show-info="false"
                  :stroke-color="scoreColor(item.value)"
                />
              </div>
            </a-col>
          </a-row>
          <a-empty v-else description="暂无分项指标数据" />
        </a-card>

        <!-- Trace Result Table -->
        <a-card class="diet-card" :bordered="false" title="Trace 评估明细">
          <a-table
            :data-source="report.traceResults || []"
            :columns="columns"
            row-key="traceId"
            :pagination="{ pageSize: 10, showSizeChanger: true }"
            :scroll="{ x: 900 }"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'traceId'">
                <a-typography-text copyable style="font-family: monospace; font-size: 12.5px">
                  {{ record.traceId }}
                </a-typography-text>
              </template>
              <template v-else-if="column.key === 'sessionId'">
                <span style="font-family: monospace; font-size: 12.5px">
                  {{ record.sessionId || '-' }}
                </span>
              </template>
              <template v-else-if="isScoreColumn(column.key)">
                <a-tag
                  v-if="getScoreValue(record, column.key) !== null"
                  :color="scoreTagColor(getScoreValue(record, column.key)!)"
                  :bordered="false"
                >
                  {{ getScoreValue(record, column.key)!.toFixed(2) }}
                </a-tag>
                <span v-else style="color: #93a39b">-</span>
              </template>
            </template>

            <template #expandedRowRender="{ record }">
              <div class="expand-box">
                <div v-if="record.metrics && Object.keys(record.metrics).length" style="margin-bottom: 12px">
                  <div class="expand-title">分项指标</div>
                  <a-space :size="[8, 8]" wrap>
                    <a-tag
                      v-for="(val, key) in record.metrics"
                      :key="String(key)"
                      :color="scoreTagColor(Number(val))"
                      :bordered="false"
                    >
                      {{ key }}：{{ Number(val).toFixed(2) }}
                    </a-tag>
                  </a-space>
                </div>
                <div class="expand-title">详细 JSON</div>
                <pre class="json-viewer">{{ JSON.stringify({ metrics: record.metrics, detail: record.detail }, null, 2) }}</pre>
              </div>
            </template>
          </a-table>
        </a-card>
      </template>

      <a-card v-else class="diet-card" :bordered="false">
        <a-empty
          description="选择时间范围后点击「生成评估报告」即可查看多维度评分与明细"
          style="padding: 64px 0"
        />
      </a-card>
    </a-spin>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import dayjs, { type Dayjs } from 'dayjs';
import { message } from 'ant-design-vue';
import { PlayCircleOutlined } from '@ant-design/icons-vue';
import { dietApi } from '@/api/dietApi';
import type { EvaluationReport } from '@/types/diet';

const loading = ref(false);
const report = ref<EvaluationReport | null>(null);

const rangePresets = [
  { label: '最近 1 小时', value: [dayjs().subtract(1, 'hour'), dayjs()] as [Dayjs, Dayjs] },
  { label: '最近 24 小时', value: [dayjs().subtract(24, 'hour'), dayjs()] as [Dayjs, Dayjs] },
  { label: '最近 7 天', value: [dayjs().subtract(7, 'day'), dayjs()] as [Dayjs, Dayjs] },
];

const form = reactive<{
  range: [Dayjs, Dayjs];
  limit: number;
  includeLlmJudge: boolean;
}>({
  range: [dayjs().subtract(24, 'hour'), dayjs()],
  limit: 50,
  includeLlmJudge: false,
});

const columns = [
  { title: 'Trace ID', dataIndex: 'traceId', key: 'traceId', width: 230 },
  { title: '会话 ID', dataIndex: 'sessionId', key: 'sessionId', width: 190 },
  { title: '综合分', dataIndex: 'score', key: 'score', width: 110, align: 'center' as const },
  { title: '规则分', dataIndex: 'ruleScore', key: 'ruleScore', width: 110, align: 'center' as const },
  { title: 'LLM 分', dataIndex: 'llmJudgeScore', key: 'llmJudgeScore', width: 110, align: 'center' as const },
  { title: '反馈分', dataIndex: 'userFeedbackScore', key: 'userFeedbackScore', width: 110, align: 'center' as const },
];

const metricEntries = computed(() =>
  Object.entries(report.value?.metricAverages || {}).map(([key, value]) => ({
    key,
    value: Number(value),
  }))
);

const labeledRatio = computed(() => {
  if (!report.value || !report.value.totalTraces) return 0;
  return Math.round((report.value.labeledTraces / report.value.totalTraces) * 100);
});

function formatTime(val?: string): string {
  if (!val) return '-';
  const d = dayjs(val);
  return d.isValid() ? d.format('MM-DD HH:mm') : val;
}

function toPercent(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return score <= 1 ? Math.round(score * 100) : Math.min(100, Math.round(score));
}

function scoreColor(score?: number | null): string {
  if (score === null || score === undefined) return '#5d746a';
  const normalized = score <= 1 ? score : score / 100;
  if (normalized >= 0.8) return '#159969';
  if (normalized >= 0.6) return '#d97706';
  return '#dc2626';
}

function scoreTagColor(score: number): string {
  const normalized = score <= 1 ? score : score / 100;
  if (normalized >= 0.8) return 'green';
  if (normalized >= 0.6) return 'orange';
  return 'red';
}

type ScoreFieldKey = 'score' | 'ruleScore' | 'llmJudgeScore' | 'userFeedbackScore';

function isScoreColumn(key: unknown): key is ScoreFieldKey {
  return (
    key === 'score' ||
    key === 'ruleScore' ||
    key === 'llmJudgeScore' ||
    key === 'userFeedbackScore'
  );
}

function getScoreValue(record: Record<string, unknown>, key: unknown): number | null {
  if (!isScoreColumn(key)) return null;
  const val = record[key];
  if (val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

async function runEvaluation() {
  loading.value = true;
  try {
    const [start, end] = form.range;
    report.value = await dietApi.evaluate({
      startAt: start.format('YYYY-MM-DDTHH:mm:ss'),
      endAt: end.format('YYYY-MM-DDTHH:mm:ss'),
      limit: form.limit,
      includeLlmJudge: form.includeLlmJudge,
    });
    message.success('评估报告已生成');
  } catch (error) {
    message.error(error instanceof Error ? error.message : '生成评估报告失败');
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.eval-filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 6px;
  align-items: center;
}

.kpi-foot {
  margin-top: 6px;
  font-size: 12px;
  color: #748a80;
}

.metric-box {
  padding: 14px 16px;
  border-radius: 14px;
  border: 1px solid #e4efe9;
  background: #fbfefd;
}

.metric-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  font-size: 13px;
}

.metric-name {
  color: #365246;
  font-weight: 500;
}

.expand-box {
  padding: 4px 6px;
}

.expand-title {
  font-size: 12.5px;
  font-weight: 600;
  color: #4a6358;
  margin-bottom: 6px;
}
</style>
