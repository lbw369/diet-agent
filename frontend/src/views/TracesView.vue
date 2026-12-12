<template>
  <div class="traces-page">
    <div class="page-hero-bar">
      <div>
        <h2 class="page-hero-title">Trace 链路调试</h2>
        <p class="page-hero-desc">按时间范围或会话 ID 检索完整请求链路，查看多 Agent 调用事件、耗时与人工标注。</p>
      </div>
    </div>

    <!-- Filter Card -->
    <a-card class="diet-card" :bordered="false" style="margin-bottom: 18px">
      <a-form layout="inline" class="trace-filter-form" @submit.prevent="searchTraces">
        <a-form-item label="时间范围">
          <a-range-picker
            v-model:value="filters.range"
            show-time
            format="YYYY-MM-DD HH:mm"
            :presets="rangePresets"
            :allow-clear="false"
          />
        </a-form-item>

        <a-form-item label="会话 ID">
          <a-input
            v-model:value="filters.sessionId"
            placeholder="填写后按会话精确查询"
            allow-clear
            style="width: 210px"
          />
        </a-form-item>

        <a-form-item label="条数上限">
          <a-input-number v-model:value="filters.limit" :min="1" :max="500" style="width: 90px" />
        </a-form-item>

        <a-form-item label="仅未标注">
          <a-switch v-model:checked="filters.onlyUnlabeled" />
        </a-form-item>

        <a-form-item>
          <a-button type="primary" html-type="submit" :loading="loading">
            <template #icon><SearchOutlined /></template>
            查询 Trace
          </a-button>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- Table Card -->
    <a-card class="diet-card" :bordered="false">
      <a-table
        :data-source="rows"
        :columns="columns"
        :loading="loading"
        row-key="traceId"
        :pagination="{ pageSize: 12, showSizeChanger: true, showTotal: (t: number) => `共 ${t} 条 Trace` }"
        :scroll="{ x: 960 }"
      >
        <template #emptyText>
          <a-empty description="暂无 Trace 记录，请点击「查询 Trace」或先在聊天页发起对话" />
        </template>

        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'traceId'">
            <a-typography-text copyable style="font-family: monospace; font-size: 12.5px">
              {{ record.traceId }}
            </a-typography-text>
          </template>

          <template v-else-if="column.key === 'sessionId'">
            <a-tooltip :title="record.sessionId">
              <span style="font-family: monospace; font-size: 12.5px">
                {{ shortText(record.sessionId, 16) }}
              </span>
            </a-tooltip>
          </template>

          <template v-else-if="column.key === 'status'">
            <a-tag :color="record.status === 'SUCCESS' ? 'green' : record.status === 'FAILED' ? 'red' : 'default'" :bordered="false">
              {{ record.status || '-' }}
            </a-tag>
          </template>

          <template v-else-if="column.key === 'durationMs'">
            <a-tag v-if="record.durationMs != null" :color="record.durationMs > 5000 ? 'orange' : 'cyan'" :bordered="false">
              {{ record.durationMs }} ms
            </a-tag>
            <span v-else>-</span>
          </template>

          <template v-else-if="column.key === 'createdAt'">
            {{ formatTime(record.createdAt) }}
          </template>

          <template v-else-if="column.key === 'expectedIntent'">
            <a-tag
              v-if="record.expectedIntent"
              :color="intentColor(record.expectedIntent)"
              :bordered="false"
            >
              {{ record.expectedIntent }}
            </a-tag>
            <span v-else style="color: #93a39b">未标注</span>
          </template>

          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" @click="openTraceDrawer(record.traceId)">
              <template #icon><EyeOutlined /></template>
              详情与标注
            </a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- Trace Detail & Label Drawer -->
    <a-drawer
      v-model:open="drawerOpen"
      title="Trace 详情与人工标注"
      placement="right"
      :width="760"
      destroy-on-close
    >
      <a-spin :spinning="detailLoading">
        <template v-if="selectedTrace">
          <a-descriptions bordered size="small" :column="2" style="margin-bottom: 18px">
            <a-descriptions-item label="Trace ID" :span="2">
              <a-typography-text copyable style="font-family: monospace">
                {{ selectedTrace.traceId }}
              </a-typography-text>
            </a-descriptions-item>
            <a-descriptions-item label="会话 ID">
              <a-typography-text copyable style="font-family: monospace">
                {{ selectedTrace.sessionId || '-' }}
              </a-typography-text>
            </a-descriptions-item>
            <a-descriptions-item label="状态">
              <a-tag :color="selectedTrace.status === 'SUCCESS' ? 'green' : 'red'" :bordered="false">
                {{ selectedTrace.status || 'UNKNOWN' }}
              </a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="事件数量">
              {{ selectedTrace.eventCount ?? parsedEvents.length }}
            </a-descriptions-item>
            <a-descriptions-item label="总耗时">
              {{ selectedTrace.durationMs != null ? `${selectedTrace.durationMs} ms` : '-' }}
            </a-descriptions-item>
            <a-descriptions-item v-if="selectedTrace.errorMessage" label="错误信息" :span="2">
              <a-typography-text type="danger">{{ selectedTrace.errorMessage }}</a-typography-text>
            </a-descriptions-item>
          </a-descriptions>

          <a-tabs v-model:activeKey="activeDetailTab">
            <!-- Tab 1: Visual Timeline -->
            <a-tab-pane key="timeline" tab="事件时间轴">
              <a-timeline v-if="parsedEvents.length" style="margin-top: 10px">
                <a-timeline-item
                  v-for="(ev, idx) in parsedEvents"
                  :key="idx"
                  :color="ev.errorMessage ? 'red' : ev.eventType === 'AGENT_CALL' ? 'green' : 'blue'"
                >
                  <div class="timeline-card">
                    <div class="timeline-head">
                      <a-space size="small" wrap>
                        <a-tag color="default" :bordered="false">#{{ ev.stepOrder ?? idx + 1 }}</a-tag>
                        <strong>{{ ev.eventType || 'EVENT' }}</strong>
                        <a-tag v-if="ev.phase" color="blue" :bordered="false">{{ ev.phase }}</a-tag>
                        <a-tag v-if="ev.agentName" color="green" :bordered="false">{{ ev.agentName }}</a-tag>
                        <a-tag v-if="ev.modelName" color="purple" :bordered="false">{{ ev.modelName }}</a-tag>
                      </a-space>
                      <a-space size="small">
                        <a-tag v-if="ev.totalTokens" color="gold" :bordered="false">
                          {{ ev.totalTokens }} tokens
                        </a-tag>
                        <a-tag v-if="ev.latencyMs != null" color="cyan" :bordered="false">
                          {{ ev.latencyMs }} ms
                        </a-tag>
                      </a-space>
                    </div>

                    <a-alert
                      v-if="ev.errorMessage"
                      type="error"
                      :message="ev.errorMessage"
                      show-icon
                      style="margin-top: 8px"
                    />

                    <a-collapse
                      v-if="ev.inputPayload || ev.outputPayload"
                      ghost
                      size="small"
                      style="margin-top: 6px"
                    >
                      <a-collapse-panel v-if="ev.inputPayload" key="in" header="输入 Payload">
                        <pre class="json-viewer">{{ formatJson(ev.inputPayload) }}</pre>
                      </a-collapse-panel>
                      <a-collapse-panel v-if="ev.outputPayload" key="out" header="输出 Payload">
                        <pre class="json-viewer">{{ formatJson(ev.outputPayload) }}</pre>
                      </a-collapse-panel>
                    </a-collapse>
                  </div>
                </a-timeline-item>
              </a-timeline>
              <a-empty v-else description="未能解析出事件列表，可切换到「原始 JSON」查看" />
            </a-tab-pane>

            <!-- Tab 2: Raw JSON -->
            <a-tab-pane key="raw" tab="原始 JSON">
              <div style="margin-bottom: 10px; text-align: right">
                <a-button size="small" @click="copyRawJson">
                  <template #icon><CopyOutlined /></template>
                  复制完整 JSON
                </a-button>
              </div>
              <pre class="json-viewer">{{ formatJson(selectedTrace.traceJson) }}</pre>
            </a-tab-pane>

            <!-- Tab 3: Labeling Form -->
            <a-tab-pane key="label" tab="人工标注">
              <a-form layout="vertical" :model="labelForm" @finish="saveLabel" style="margin-top: 6px">
                <a-row :gutter="14">
                  <a-col :xs="24" :sm="12">
                    <a-form-item label="预期意图 (expectedIntent)">
                      <a-select
                        v-model:value="labelForm.expectedIntent"
                        allow-clear
                        placeholder="不标注"
                        :options="INTENT_OPTIONS"
                      />
                    </a-form-item>
                  </a-col>
                  <a-col :xs="24" :sm="12">
                    <a-form-item label="预期澄清动作 (expectedClarifyAction)">
                      <a-select
                        v-model:value="labelForm.expectedClarifyAction"
                        allow-clear
                        placeholder="不标注"
                        :options="[
                          { label: 'ASK（需要追问）', value: 'ASK' },
                          { label: 'READY（直接推荐）', value: 'READY' },
                        ]"
                      />
                    </a-form-item>
                  </a-col>
                </a-row>

                <a-form-item>
                  <template #label>
                    <div style="display: flex; align-items: center; gap: 10px">
                      <span>预期槽位 JSON (expectedSlots)</span>
                      <a-button type="link" size="small" style="padding: 0; height: auto" @click="prettifyExpectedSlots">
                        格式化 JSON
                      </a-button>
                    </div>
                  </template>
                  <a-textarea
                    v-model:value="labelForm.expectedSlotsText"
                    :rows="5"
                    placeholder='例如：{"mealTime":["晚餐"],"taste":["清淡"]}'
                    style="font-family: monospace"
                  />
                </a-form-item>

                <a-form-item label="标注备注 (labelNote)">
                  <a-textarea
                    v-model:value="labelForm.labelNote"
                    :rows="3"
                    placeholder="填写标注说明或问题记录"
                  />
                </a-form-item>

                <a-form-item>
                  <a-button type="primary" html-type="submit" :loading="savingLabel">
                    <template #icon><SaveOutlined /></template>
                    保存标注
                  </a-button>
                </a-form-item>
              </a-form>
            </a-tab-pane>
          </a-tabs>
        </template>
      </a-spin>
    </a-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import dayjs, { type Dayjs } from 'dayjs';
import { message } from 'ant-design-vue';
import {
  SearchOutlined,
  EyeOutlined,
  CopyOutlined,
  SaveOutlined,
} from '@ant-design/icons-vue';
import { dietApi } from '@/api/dietApi';
import { appState } from '@/stores/appState';
import {
  INTENT_OPTIONS,
  type IntentType,
  type RequestTraceRow,
  type TraceEvent,
} from '@/types/diet';

const loading = ref(false);
const detailLoading = ref(false);
const savingLabel = ref(false);
const drawerOpen = ref(false);
const activeDetailTab = ref('timeline');

const rows = ref<RequestTraceRow[]>([]);
const selectedTrace = ref<RequestTraceRow | null>(null);

const rangePresets = [
  { label: '最近 1 小时', value: [dayjs().subtract(1, 'hour'), dayjs()] as [Dayjs, Dayjs] },
  { label: '最近 24 小时', value: [dayjs().subtract(24, 'hour'), dayjs()] as [Dayjs, Dayjs] },
  { label: '最近 7 天', value: [dayjs().subtract(7, 'day'), dayjs()] as [Dayjs, Dayjs] },
];

const filters = reactive<{
  range: [Dayjs, Dayjs];
  sessionId: string;
  limit: number;
  onlyUnlabeled: boolean;
}>({
  range: [dayjs().subtract(24, 'hour'), dayjs()],
  sessionId: '',
  limit: 50,
  onlyUnlabeled: false,
});

const labelForm = reactive<{
  expectedIntent: IntentType | undefined;
  expectedClarifyAction: 'ASK' | 'READY' | undefined;
  expectedSlotsText: string;
  labelNote: string;
}>({
  expectedIntent: undefined,
  expectedClarifyAction: undefined,
  expectedSlotsText: '',
  labelNote: '',
});

const columns = [
  { title: 'Trace ID', dataIndex: 'traceId', key: 'traceId', width: 220 },
  { title: '会话 ID', dataIndex: 'sessionId', key: 'sessionId', width: 170 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '事件数', dataIndex: 'eventCount', key: 'eventCount', width: 85, align: 'center' as const },
  { title: '耗时', dataIndex: 'durationMs', key: 'durationMs', width: 110 },
  { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 175 },
  { title: '预期意图标注', dataIndex: 'expectedIntent', key: 'expectedIntent', width: 185 },
  { title: '操作', key: 'action', fixed: 'right' as const, width: 120 },
];

const parsedEvents = computed<TraceEvent[]>(() => {
  const raw = selectedTrace.value?.traceJson;
  if (!raw) return [];
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(parsed?.events) ? parsed.events : [];
  } catch {
    return [];
  }
});

function shortText(text?: string, maxLen = 16): string {
  if (!text) return '-';
  return text.length > maxLen ? `${text.slice(0, maxLen)}...` : text;
}

function formatTime(value?: string | null): string {
  if (!value) return '-';
  const d = dayjs(value);
  return d.isValid() ? d.format('YYYY-MM-DD HH:mm:ss') : value;
}

function formatJson(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    return JSON.stringify(parsed, null, 2);
  } catch {
    return String(value);
  }
}

function intentColor(intent: string): string {
  return INTENT_OPTIONS.find((item) => item.value === intent)?.color || 'blue';
}

function syncLabelForm(trace: RequestTraceRow) {
  labelForm.expectedIntent = (trace.expectedIntent || undefined) as IntentType | undefined;
  labelForm.expectedClarifyAction = (trace.expectedClarifyAction || undefined) as
    | 'ASK'
    | 'READY'
    | undefined;
  labelForm.expectedSlotsText = formatJson(trace.expectedSlots);
  labelForm.labelNote = trace.labelNote || '';
}

async function searchTraces() {
  loading.value = true;
  try {
    const sid = filters.sessionId.trim();
    if (sid) {
      rows.value = await dietApi.listSessionTraces(sid, filters.limit);
    } else {
      const [start, end] = filters.range;
      rows.value = await dietApi.listTraces({
        startAt: start.format('YYYY-MM-DDTHH:mm:ss'),
        endAt: end.format('YYYY-MM-DDTHH:mm:ss'),
        onlyUnlabeled: filters.onlyUnlabeled,
        limit: filters.limit,
      });
    }
  } catch (error) {
    message.error(error instanceof Error ? error.message : 'Trace 查询失败');
  } finally {
    loading.value = false;
  }
}

async function openTraceDrawer(traceId: string) {
  drawerOpen.value = true;
  detailLoading.value = true;
  activeDetailTab.value = 'timeline';
  try {
    const detail = await dietApi.getTrace(traceId);
    selectedTrace.value = detail;
    if (detail) {
      syncLabelForm(detail);
    }
  } catch (error) {
    message.error(error instanceof Error ? error.message : '获取 Trace 详情失败');
  } finally {
    detailLoading.value = false;
  }
}

function prettifyExpectedSlots() {
  const txt = labelForm.expectedSlotsText.trim();
  if (!txt) return;
  try {
    labelForm.expectedSlotsText = JSON.stringify(JSON.parse(txt), null, 2);
  } catch {
    message.warning('当前内容不是合法 JSON，无法格式化');
  }
}

async function copyRawJson() {
  if (!selectedTrace.value?.traceJson) return;
  try {
    await navigator.clipboard.writeText(formatJson(selectedTrace.value.traceJson));
    message.success('已复制完整 JSON');
  } catch {
    message.error('复制失败，请手动选择复制');
  }
}

async function saveLabel() {
  if (!selectedTrace.value) return;
  const slotsText = labelForm.expectedSlotsText.trim();
  let expectedSlots: Record<string, unknown> | null = null;
  if (slotsText) {
    try {
      expectedSlots = JSON.parse(slotsText);
    } catch {
      message.error('预期槽位必须是合法的 JSON 对象');
      return;
    }
  }

  savingLabel.value = true;
  try {
    const traceId = selectedTrace.value.traceId;
    await dietApi.labelTrace(traceId, {
      expectedIntent: labelForm.expectedIntent || null,
      expectedSlots,
      expectedClarifyAction: labelForm.expectedClarifyAction || null,
      labelNote: labelForm.labelNote.trim(),
    });
    const refreshed = await dietApi.getTrace(traceId);
    selectedTrace.value = refreshed;
    const idx = rows.value.findIndex((r) => r.traceId === traceId);
    if (idx >= 0 && refreshed) {
      rows.value[idx] = refreshed;
    }
    message.success('Trace 标注已保存');
  } catch (error) {
    message.error(error instanceof Error ? error.message : '保存标注失败');
  } finally {
    savingLabel.value = false;
  }
}

onMounted(async () => {
  await searchTraces();
  if (appState.pendingTraceId) {
    const id = appState.pendingTraceId;
    appState.pendingTraceId = null;
    openTraceDrawer(id);
  }
});

watch(
  () => appState.userVersion,
  () => {
    rows.value = [];
    selectedTrace.value = null;
    drawerOpen.value = false;
    searchTraces();
  }
);
</script>

<style scoped>
.trace-filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 6px;
  align-items: center;
}

.timeline-card {
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid #e4efe9;
  background: #fafdfb;
}

.timeline-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
</style>
