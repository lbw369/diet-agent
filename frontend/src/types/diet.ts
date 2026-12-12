export type SourceMode = 'PERSONAL' | 'PUBLIC';

export type SlotKey =
  | 'mealTime'
  | 'mood'
  | 'scene'
  | 'healthGoal'
  | 'cuisine'
  | 'taste'
  | 'convenience';

export interface SlotMeta {
  key: SlotKey;
  label: string;
  color: string;
  required?: boolean;
  placeholder: string;
}

export const SLOT_META: SlotMeta[] = [
  { key: 'mealTime', label: '用餐时间', color: 'green', required: true, placeholder: '选择用餐时间（必选）' },
  { key: 'taste', label: '口味偏好', color: 'orange', placeholder: '如清淡、微辣、酸甜等' },
  { key: 'healthGoal', label: '健康目标', color: 'cyan', placeholder: '如减脂、高蛋白、养胃等' },
  { key: 'scene', label: '用餐场景', color: 'blue', placeholder: '如一人食、加班、聚餐等' },
  { key: 'cuisine', label: '菜系偏好', color: 'purple', placeholder: '如家常菜、粤菜、川菜等' },
  { key: 'mood', label: '心情状态', color: 'magenta', placeholder: '如轻松、疲惫、想犒劳自己等' },
  { key: 'convenience', label: '便利程度', color: 'geekblue', placeholder: '如快手、外卖、现做等' },
];

export const SLOT_LABELS: Record<string, string> = SLOT_META.reduce(
  (acc, item) => {
    acc[item.key] = item.label;
    return acc;
  },
  {} as Record<string, string>
);

export const SLOT_COLORS: Record<string, string> = SLOT_META.reduce(
  (acc, item) => {
    acc[item.key] = item.color;
    return acc;
  },
  {} as Record<string, string>
);

export type IntentType =
  | 'MEAL_RECOMMENDATION'
  | 'CLARIFY_NEEDED'
  | 'MEAL_ADJUST'
  | 'MEAL_PLAN'
  | 'HEALTH_RISK'
  | 'OTHER';

export const INTENT_OPTIONS: { value: IntentType; label: string; color: string }[] = [
  { value: 'MEAL_RECOMMENDATION', label: '餐食推荐 (MEAL_RECOMMENDATION)', color: 'green' },
  { value: 'CLARIFY_NEEDED', label: '需要澄清 (CLARIFY_NEEDED)', color: 'gold' },
  { value: 'MEAL_ADJUST', label: '换一批 / 调整 (MEAL_ADJUST)', color: 'blue' },
  { value: 'MEAL_PLAN', label: '多餐规划 (MEAL_PLAN)', color: 'purple' },
  { value: 'HEALTH_RISK', label: '健康风险 (HEALTH_RISK)', color: 'red' },
  { value: 'OTHER', label: '其他意图 (OTHER)', color: 'default' },
];

export type SlotOptionsMap = Record<SlotKey, string[]>;

export interface MealResponse {
  id: number;
  sourceType?: SourceMode | string;
  name: string;
  mealTime?: string[];
  mood?: string[];
  scene?: string[];
  healthGoal?: string[];
  cuisine?: string[];
  taste?: string[];
  convenience?: string[];
  matchScore?: number;
}

export interface MealRequest {
  name: string;
  mealTime: string[];
  mood: string[];
  scene: string[];
  healthGoal: string[];
  cuisine: string[];
  taste: string[];
  convenience: string[];
}

export interface CreateSessionResponse {
  sessionId: string;
}

export interface ChatRequest {
  sessionId?: string | null;
  message: string;
  sourceMode: SourceMode;
  context?: Record<string, unknown>;
}

export interface ChatResponse {
  sessionId?: string;
  traceId?: string;
  responseType?: 'ANSWER' | 'CLARIFY' | string;
  speechText?: string;
  displayBlocks?: MealResponse[];
  nextAction?: string;
  clarifyQuestion?: string;
  missingSlots?: string[];
}

export interface FeedbackRequest {
  sessionId?: string | null;
  itemId: number;
  action: 'LIKE' | 'ADOPT' | 'DISLIKE';
  rating: number;
  reason?: string;
}

export interface TraceEvent {
  stepOrder?: number;
  eventType?: string;
  phase?: string;
  agentName?: string | null;
  modelName?: string | null;
  inputPayload?: string | null;
  outputPayload?: string | null;
  latencyMs?: number | null;
  inputTokens?: number | null;
  outputTokens?: number | null;
  totalTokens?: number | null;
  errorMessage?: string | null;
  createdAt?: string | null;
}

export interface RequestTraceRow {
  id?: number;
  traceId: string;
  sessionId?: string;
  userId?: number;
  status?: string;
  eventCount?: number;
  durationMs?: number;
  errorMessage?: string | null;
  traceJson?: string | null;
  expectedIntent?: IntentType | null;
  expectedSlots?: string | null;
  expectedClarifyAction?: 'ASK' | 'READY' | null;
  labeledBy?: number | null;
  labeledAt?: string | null;
  labelNote?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface TraceLabelRequest {
  expectedIntent: IntentType | null;
  expectedSlots: Record<string, unknown> | null;
  expectedClarifyAction: 'ASK' | 'READY' | null;
  labelNote: string;
}

export interface EvaluationRequest {
  startAt: string;
  endAt: string;
  includeLlmJudge: boolean;
  limit: number;
}

export interface TraceEvaluationResult {
  traceId: string;
  sessionId?: string;
  createdAt?: string;
  score?: number | null;
  ruleScore?: number | null;
  llmJudgeScore?: number | null;
  userFeedbackScore?: number | null;
  metrics?: Record<string, number>;
  detail?: Record<string, unknown>;
}

export interface EvaluationReport {
  startAt: string;
  endAt: string;
  totalTraces: number;
  labeledTraces: number;
  avgScore?: number | null;
  metricAverages?: Record<string, number>;
  traceResults?: TraceEvaluationResult[];
}
