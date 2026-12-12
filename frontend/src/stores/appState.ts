import { reactive } from 'vue';
import { dietApi } from '@/api/dietApi';
import type { MealResponse, SlotOptionsMap, SourceMode } from '@/types/diet';

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  responseType?: string;
  meals?: MealResponse[];
  missingSlots?: string[];
  traceId?: string;
  sessionId?: string | null;
  error?: boolean;
}

function nowTimeLabel(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function createWelcomeMessage(text?: string): ChatMessageItem {
  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role: 'assistant',
    text:
      text ||
      '你好！我是你的智能饮食推荐助手。我可以根据你的个人餐食库或公共餐食库，结合用餐时间、口味、心情、场景与健康目标为你推荐合适餐食。可以试试问我：“今晚想吃清淡低脂一点，有什么推荐？”',
    createdAt: nowTimeLabel(),
  };
}

export const appState = reactive({
  userId: Number(dietApi.getUserId()) || 1,
  userVersion: 0,
  slotOptions: null as SlotOptionsMap | null,
  pendingTraceId: null as string | null,
  pendingChatPrompt: '' as string,
  chat: {
    sourceMode: 'PERSONAL' as SourceMode,
    sessionId: null as string | null,
    sending: false,
    messages: [createWelcomeMessage()] as ChatMessageItem[],
    feedbackMap: {} as Record<string, 'LIKE' | 'ADOPT' | 'DISLIKE'>,
  },
});

export function resetChatSession(customWelcome?: string) {
  appState.chat.sessionId = null;
  appState.chat.feedbackMap = {};
  appState.chat.messages = [
    createWelcomeMessage(
      customWelcome ||
        '已开启新会话。告诉我你的用餐时间、口味、心情、场景或健康目标，我来帮你挑选合适餐食。'
    ),
  ];
}

export function switchUserId(nextId: number) {
  const safeId = Math.max(1, Math.floor(Number(nextId) || 1));
  appState.userId = safeId;
  dietApi.setUserId(safeId);
  appState.userVersion += 1;
  resetChatSession(`已切换到用户 #${safeId}。你可以继续体验个人餐食或公共餐食推荐。`);
}

export async function ensureSlotOptions(): Promise<SlotOptionsMap> {
  if (appState.slotOptions) {
    return appState.slotOptions;
  }
  const options = await dietApi.slotOptions();
  appState.slotOptions = options;
  return options;
}

export function appendChatMessage(msg: Omit<ChatMessageItem, 'id' | 'createdAt'>): ChatMessageItem {
  const item: ChatMessageItem = {
    ...msg,
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: nowTimeLabel(),
  };
  appState.chat.messages.push(item);
  return item;
}
