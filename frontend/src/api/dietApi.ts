import type {
  ChatRequest,
  ChatResponse,
  CreateSessionResponse,
  EvaluationReport,
  EvaluationRequest,
  FeedbackRequest,
  MealRequest,
  MealResponse,
  RequestTraceRow,
  SlotOptionsMap,
  TraceLabelRequest,
} from '@/types/diet';

const API_BASE = '/api/v1/diet';
const USER_ID_KEY = 'diet.userId';

export function getUserId(): string {
  return localStorage.getItem(USER_ID_KEY) || '1';
}

export function setUserId(userId: string | number): string {
  const normalized = String(userId ?? '1').trim() || '1';
  localStorage.setItem(USER_ID_KEY, normalized);
  return normalized;
}

async function readError(response: Response): Promise<string> {
  const text = await response.text();
  if (!text) return '';
  try {
    const payload = JSON.parse(text);
    return payload.message || payload.error || text;
  } catch {
    return text;
  }
}

function toQuery(params?: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });
  const query = search.toString();
  return query ? `?${query}` : '';
}

async function request<T>(path: string, options: RequestInit & { jsonBody?: unknown } = {}): Promise<T> {
  const { jsonBody, headers: rawHeaders, ...rest } = options;
  const headers = new Headers(rawHeaders || {});
  headers.set('X-User-Id', getUserId());

  let body = rest.body;
  if (jsonBody !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(jsonBody);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers,
    body,
  });

  if (!response.ok) {
    const detail = await readError(response);
    throw new Error(detail || `请求失败 (${response.status})`);
  }

  if (response.status === 204) {
    return null as T;
  }

  const text = await response.text();
  if (!text) {
    return null as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

export const dietApi = {
  getUserId,
  setUserId,
  createSession: () => request<CreateSessionResponse>('/sessions', { method: 'POST' }),
  chat: (payload: ChatRequest) => request<ChatResponse>('/chat', { method: 'POST', jsonBody: payload }),
  listPersonalMeals: () => request<MealResponse[]>('/meals/personal'),
  createPersonalMeal: (payload: MealRequest) =>
    request<MealResponse>('/meals/personal', { method: 'POST', jsonBody: payload }),
  updatePersonalMeal: (mealId: number | string, payload: MealRequest) =>
    request<MealResponse>(`/meals/personal/${encodeURIComponent(String(mealId))}`, {
      method: 'PUT',
      jsonBody: payload,
    }),
  deletePersonalMeal: (mealId: number | string) =>
    request<void>(`/meals/personal/${encodeURIComponent(String(mealId))}`, { method: 'DELETE' }),
  listPublicMeals: () => request<MealResponse[]>('/meals/public'),
  slotOptions: () => request<SlotOptionsMap>('/slot-options'),
  saveFeedback: (payload: FeedbackRequest) =>
    request<void>('/feedback', { method: 'POST', jsonBody: payload }),
  listTraces: (params: {
    startAt: string;
    endAt: string;
    onlyUnlabeled?: boolean;
    limit?: number;
  }) => request<RequestTraceRow[]>(`/debug/traces${toQuery(params)}`),
  getTrace: (traceId: string) =>
    request<RequestTraceRow>(`/debug/traces/${encodeURIComponent(traceId)}`),
  listSessionTraces: (sessionId: string, limit?: number) =>
    request<RequestTraceRow[]>(
      `/debug/sessions/${encodeURIComponent(sessionId)}/traces${toQuery({ limit })}`
    ),
  labelTrace: (traceId: string, payload: TraceLabelRequest) =>
    request<void>(`/debug/traces/${encodeURIComponent(traceId)}/label`, {
      method: 'PUT',
      jsonBody: payload,
    }),
  evaluate: (payload: EvaluationRequest) =>
    request<EvaluationReport>('/evaluations', { method: 'POST', jsonBody: payload }),
};
