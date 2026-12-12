<template>
  <div class="chat-page">
    <a-row :gutter="[20, 20]" align="stretch">
      <a-col :xs="24" :lg="17">
        <a-card class="diet-card chat-main-card" :bordered="false" :body-style="{ padding: 0, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 130px)', minHeight: '580px' }">
          <!-- Chat Toolbar -->
          <div class="chat-toolbar">
            <div class="chat-toolbar-left">
              <div class="chat-title-row">
                <h2 class="chat-heading">智能饮食对话</h2>
                <a-tag v-if="appState.chat.sessionId" color="green" :bordered="false" class="session-pill">
                  <a-typography-text
                    :copyable="{ text: appState.chat.sessionId }"
                    style="font-size: 12px; color: #117a53"
                  >
                    会话 {{ shortId(appState.chat.sessionId) }}
                  </a-typography-text>
                </a-tag>
                <a-tag v-else :bordered="false" class="session-pill">新会话（发送后自动创建）</a-tag>
              </div>
            </div>

            <a-space size="small" wrap>
              <a-segmented
                :value="appState.chat.sourceMode"
                :options="sourceOptions"
                @change="handleSourceChange"
              />
              <a-button @click="handleNewSession">
                <template #icon><PlusOutlined /></template>
                新会话
              </a-button>
            </a-space>
          </div>

          <!-- Messages Stream -->
          <div ref="messagesRef" class="chat-messages">
            <div
              v-for="msg in appState.chat.messages"
              :key="msg.id"
              class="msg-row"
              :class="msg.role"
            >
              <a-avatar
                v-if="msg.role === 'assistant'"
                class="msg-avatar assistant-avatar"
                :size="36"
              >
                <template #icon><RobotOutlined /></template>
              </a-avatar>

              <div class="msg-body">
                <div class="msg-meta-top">
                  <span class="msg-sender">{{ msg.role === 'user' ? `用户 #${appState.userId}` : '饮食助手' }}</span>
                  <span class="msg-time">{{ msg.createdAt }}</span>
                </div>

                <div class="msg-bubble" :class="{ 'is-error': msg.error }">
                  {{ msg.text }}
                </div>

                <!-- Clarify missing slots -->
                <a-alert
                  v-if="msg.missingSlots && msg.missingSlots.length"
                  type="info"
                  show-icon
                  class="missing-slots-alert"
                >
                  <template #message>
                    <div class="missing-slots-row">
                      <span>补充以下维度可以获得更精准的推荐：</span>
                      <a-space :size="[6, 6]" wrap>
                        <a-tag
                          v-for="slot in msg.missingSlots"
                          :key="slot"
                          :color="SLOT_COLORS[slot] || 'green'"
                          :bordered="false"
                        >
                          {{ SLOT_LABELS[slot] || slot }}
                        </a-tag>
                      </a-space>
                    </div>
                  </template>
                </a-alert>

                <!-- Recommended Meals -->
                <div v-if="msg.meals && msg.meals.length" class="msg-meals-grid">
                  <MealCard
                    v-for="meal in msg.meals"
                    :key="`${msg.id}-${meal.id}`"
                    :meal="meal"
                    feedback
                    compact
                    :selected-feedback="appState.chat.feedbackMap[`${msg.id}-${meal.id}`]"
                    @feedback="(payload) => handleFeedback(msg, payload)"
                  />
                </div>

                <!-- Trace Link -->
                <div v-if="msg.traceId" class="msg-trace-row">
                  <a-tag
                    class="trace-link-tag"
                    :bordered="false"
                    @click="openTrace(msg.traceId)"
                  >
                    <template #icon><BranchesOutlined /></template>
                    查看 Trace：{{ msg.traceId }}
                  </a-tag>
                </div>
              </div>

              <a-avatar
                v-if="msg.role === 'user'"
                class="msg-avatar user-avatar"
                :size="36"
              >
                <template #icon><UserOutlined /></template>
              </a-avatar>
            </div>

            <!-- Typing indicator -->
            <div v-if="appState.chat.sending" class="msg-row assistant">
              <a-avatar class="msg-avatar assistant-avatar" :size="36">
                <template #icon><RobotOutlined /></template>
              </a-avatar>
              <div class="msg-body">
                <div class="msg-bubble typing-bubble">
                  <a-spin size="small" />
                  <span>正在分析你的意图并检索合适餐食...</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Composer -->
          <div class="chat-composer">
            <a-textarea
              ref="inputRef"
              v-model:value="draft"
              :auto-size="{ minRows: 2, maxRows: 5 }"
              placeholder="说说你想吃什么，例如：今晚想吃清淡低脂、最好快手一点的...（Enter 发送，Shift+Enter 换行）"
              :disabled="appState.chat.sending"
              @keydown="handleKeydown"
            />
            <div class="composer-footer">
              <span class="composer-hint">
                当前数据源：<strong>{{ appState.chat.sourceMode === 'PERSONAL' ? '个人餐食库' : '公共餐食库' }}</strong>
              </span>
              <a-button
                type="primary"
                shape="round"
                :loading="appState.chat.sending"
                :disabled="!draft.trim()"
                @click="sendMessage"
              >
                <template #icon><SendOutlined /></template>
                发送
              </a-button>
            </div>
          </div>
        </a-card>
      </a-col>

      <!-- Sidebar -->
      <a-col :xs="24" :lg="7">
        <a-space direction="vertical" size="middle" style="width: 100%">
          <a-card class="diet-card" :bordered="false" title="快捷提问">
            <template #extra>
              <BulbOutlined style="color: #f59e0b" />
            </template>
            <p class="side-desc">点击任意示例直接填入输入框，快速体验多轮澄清、换一批与健康风控。</p>
            <div class="quick-list">
              <button
                v-for="item in quickPrompts"
                :key="item.text"
                type="button"
                class="quick-btn"
                @click="useQuickPrompt(item.text)"
              >
                <a-tag :color="item.color" :bordered="false" style="margin-inline-end: 0; flex-shrink: 0">
                  {{ item.tag }}
                </a-tag>
                <span class="quick-btn-text">{{ item.text }}</span>
              </button>
            </div>
          </a-card>

          <a-card class="diet-card" :bordered="false" title="数据源说明">
            <a-space direction="vertical" size="small" style="width: 100%">
              <a-alert
                :type="appState.chat.sourceMode === 'PERSONAL' ? 'success' : 'info'"
                show-icon
                :message="appState.chat.sourceMode === 'PERSONAL' ? '个人餐食库模式 (PERSONAL)' : '公共餐食库模式 (PUBLIC)'"
                :description="
                  appState.chat.sourceMode === 'PERSONAL'
                    ? '优先从你的私有餐食库检索和重排推荐。如果个人库为空，可先新增几道常吃菜品或切换至公共库体验。'
                    : '从系统预置的公共餐食库检索，适合开箱即用快速体验推荐效果。'
                "
              />
              <a-space style="margin-top: 8px" wrap>
                <a-button size="small" @click="router.push('/diet/meals/personal')">
                  <template #icon><HeartOutlined /></template>
                  维护个人餐食
                </a-button>
                <a-button size="small" @click="router.push('/diet/meals/public')">
                  <template #icon><AppstoreOutlined /></template>
                  浏览公共餐食
                </a-button>
              </a-space>
            </a-space>
          </a-card>
        </a-space>
      </a-col>
    </a-row>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import {
  PlusOutlined,
  RobotOutlined,
  UserOutlined,
  SendOutlined,
  BranchesOutlined,
  BulbOutlined,
  HeartOutlined,
  AppstoreOutlined,
} from '@ant-design/icons-vue';
import { dietApi } from '@/api/dietApi';
import {
  appendChatMessage,
  appState,
  resetChatSession,
  type ChatMessageItem,
} from '@/stores/appState';
import { SLOT_COLORS, SLOT_LABELS, type MealResponse, type SourceMode } from '@/types/diet';
import MealCard from '@/components/MealCard.vue';

const router = useRouter();
const draft = ref('');
const messagesRef = ref<HTMLElement | null>(null);
const inputRef = ref<{ focus?: () => void } | null>(null);

const sourceOptions = [
  { label: '个人库', value: 'PERSONAL' },
  { label: '公共库', value: 'PUBLIC' },
];

const quickPrompts = [
  { tag: '早餐', color: 'green', text: '早餐想吃方便快捷一点的' },
  { tag: '减脂', color: 'cyan', text: '晚饭推荐清淡低脂的餐食' },
  { tag: '心情', color: 'magenta', text: '今天心情一般，想吃点热乎的' },
  { tag: '换一批', color: 'blue', text: '换一批，不想吃刚才那些' },
  { tag: '规划', color: 'purple', text: '帮我规划今天的一日三餐' },
  { tag: '风控', color: 'red', text: '我胃不舒服，应该吃什么' },
];

function shortId(id: string): string {
  return id.length > 14 ? `${id.slice(0, 8)}...${id.slice(-4)}` : id;
}

function scrollToBottom() {
  nextTick(() => {
    if (messagesRef.value) {
      messagesRef.value.scrollTop = messagesRef.value.scrollHeight;
    }
  });
}

function handleSourceChange(val: string | number) {
  const mode = val as SourceMode;
  appState.chat.sourceMode = mode;
  resetChatSession(
    `已切换至${mode === 'PERSONAL' ? '个人餐食库' : '公共餐食库'}并开启新会话。告诉我你想吃什么吧！`
  );
  scrollToBottom();
}

function handleNewSession() {
  resetChatSession();
  scrollToBottom();
}

function useQuickPrompt(text: string) {
  draft.value = text;
  nextTick(() => {
    inputRef.value?.focus?.();
  });
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
    event.preventDefault();
    sendMessage();
  }
}

async function sendMessage() {
  const content = draft.value.trim();
  if (!content || appState.chat.sending) return;

  appendChatMessage({ role: 'user', text: content });
  draft.value = '';
  appState.chat.sending = true;
  scrollToBottom();

  try {
    if (!appState.chat.sessionId) {
      const session = await dietApi.createSession();
      appState.chat.sessionId = session.sessionId;
    }

    const response = await dietApi.chat({
      sessionId: appState.chat.sessionId,
      message: content,
      sourceMode: appState.chat.sourceMode,
      context: {},
    });

    appState.chat.sessionId = response.sessionId || appState.chat.sessionId;
    appendChatMessage({
      role: 'assistant',
      text: response.clarifyQuestion || response.speechText || '我已经处理完这轮请求。',
      responseType: response.responseType,
      meals: response.displayBlocks || [],
      missingSlots: response.missingSlots || [],
      traceId: response.traceId,
      sessionId: response.sessionId || appState.chat.sessionId,
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : '聊天请求失败';
    message.error(errMsg);
    appendChatMessage({
      role: 'assistant',
      text: `这轮请求失败了：${errMsg}`,
      error: true,
    });
  } finally {
    appState.chat.sending = false;
    scrollToBottom();
  }
}

async function handleFeedback(
  msg: ChatMessageItem,
  payload: { meal: MealResponse; action: 'LIKE' | 'ADOPT' | 'DISLIKE' }
) {
  try {
    await dietApi.saveFeedback({
      sessionId: msg.sessionId || appState.chat.sessionId,
      itemId: payload.meal.id,
      action: payload.action,
      rating: payload.action === 'DISLIKE' ? 2 : 5,
      reason: '',
    });
    appState.chat.feedbackMap[`${msg.id}-${payload.meal.id}`] = payload.action;
    const labelMap = { LIKE: '喜欢', ADOPT: '采纳', DISLIKE: '不合适' };
    message.success(`已记录对「${payload.meal.name}」的「${labelMap[payload.action]}」反馈`);
  } catch (error) {
    message.error(error instanceof Error ? error.message : '反馈保存失败');
  }
}

function openTrace(traceId: string) {
  appState.pendingTraceId = traceId;
  router.push('/admin/traces');
}

onMounted(() => {
  if (appState.pendingChatPrompt) {
    draft.value = appState.pendingChatPrompt;
    appState.pendingChatPrompt = '';
  }
  scrollToBottom();
});
</script>

<style scoped>
.chat-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 22px;
  border-bottom: 1px solid #e6f0eb;
  background: rgba(248, 252, 250, 0.9);
  border-radius: 18px 18px 0 0;
}

.chat-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.chat-heading {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: #163026;
}

.session-pill {
  border-radius: 999px;
  font-size: 12px;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  background: linear-gradient(180deg, #fafdfb 0%, #ffffff 100%);
}

.msg-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  max-width: 88%;
}

.msg-row.user {
  align-self: flex-end;
}

.msg-row.assistant {
  align-self: flex-start;
}

.msg-avatar {
  flex-shrink: 0;
  margin-top: 2px;
}

.assistant-avatar {
  background: linear-gradient(135deg, #159969, #34c794) !important;
  color: #fff !important;
}

.user-avatar {
  background: #163026 !important;
  color: #fff !important;
}

.msg-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.msg-row.user .msg-body {
  align-items: flex-end;
}

.msg-meta-top {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #7c9188;
}

.msg-sender {
  font-weight: 500;
}

.msg-bubble {
  padding: 13px 16px;
  border-radius: 16px;
  line-height: 1.7;
  font-size: 14.5px;
  white-space: pre-wrap;
  word-break: break-word;
}

.msg-row.assistant .msg-bubble {
  background: #f1f9f5;
  color: #163026;
  border-top-left-radius: 4px;
  border: 1px solid #e1f0e8;
}

.msg-row.user .msg-bubble {
  background: linear-gradient(135deg, #159969 0%, #23b27e 100%);
  color: #ffffff;
  border-top-right-radius: 4px;
  box-shadow: 0 6px 16px rgba(21, 153, 105, 0.22);
}

.msg-bubble.is-error {
  background: #fff2f0 !important;
  border-color: #ffccc7 !important;
  color: #cf1322 !important;
}

.typing-bubble {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #4f6b5f !important;
}

.missing-slots-alert {
  border-radius: 12px;
}

.missing-slots-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
}

.msg-meals-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
  width: 100%;
  margin-top: 2px;
}

.msg-trace-row {
  margin-top: 2px;
}

.trace-link-tag {
  cursor: pointer;
  border-radius: 999px;
  background: #f0f6f3;
  color: #48695b;
  font-size: 12px;
  transition: all 0.16s ease;
}

.trace-link-tag:hover {
  background: #dff4ea;
  color: #0f7651;
}

.chat-composer {
  padding: 14px 18px 16px;
  border-top: 1px solid #e6f0eb;
  background: #ffffff;
  border-radius: 0 0 18px 18px;
}

.composer-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
}

.composer-hint {
  font-size: 12px;
  color: #788e84;
}

.side-desc {
  margin: 0 0 12px;
  font-size: 13px;
  color: #62786e;
  line-height: 1.6;
}

.quick-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quick-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  text-align: left;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid #e4efe9;
  background: #fbfefd;
  color: #1c3a2e;
  cursor: pointer;
  transition: all 0.18s ease;
  font-size: 13.5px;
}

.quick-btn:hover {
  border-color: #159969;
  background: #eef9f3;
  transform: translateX(2px);
}

.quick-btn-text {
  line-height: 1.4;
}
</style>
