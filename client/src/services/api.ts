import type {
  DashboardOverviewDTO,
  ExpenseDTO,
  MaintenanceDTO,
  PurchaseSummaryItemDTO,
  ScenarioDTO,
  SimulationDTO,
  UserDTO,
} from '@/types/api';
import type { OwnershipInput } from '@engine/types';

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) || '/api';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(message: string, status: number, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok || !payload?.success) {
    throw new ApiError(
      payload?.error?.message || `Request failed (${res.status})`,
      res.status,
      payload?.error?.code || 'API_ERROR',
      payload?.error?.details
    );
  }

  return payload.data as T;
}

export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    request<{ user: UserDTO }>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    request<{ user: UserDTO }>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  logout: () => request<{ loggedOut: boolean }>('/auth/logout', { method: 'POST' }),
  me: () => request<{ user: UserDTO }>('/auth/me'),
  updateProfile: (data: {
    name?: string;
    profile?: Partial<UserDTO['profile']>;
    preferences?: Partial<UserDTO['preferences']>;
  }) => request<{ user: UserDTO }>('/auth/me', { method: 'PUT', body: JSON.stringify(data) }),
  forgotPassword: (email: string) =>
    request<{ accepted: boolean; message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
};

export const simulationsApi = {
  list: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request<{
      items: SimulationDTO[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/simulations${query}`);
  },
  get: (id: string) => request<SimulationDTO>(`/simulations/${id}`),
  create: (data: OwnershipInput & Record<string, unknown>) =>
    request<SimulationDTO>('/simulations', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    request<SimulationDTO>(`/simulations/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/simulations/${id}`, { method: 'DELETE' }),
  duplicate: (id: string) =>
    request<SimulationDTO>(`/simulations/${id}/duplicate`, { method: 'POST' }),
  enableShare: (id: string) =>
    request<{ enabled: boolean; shareId: string; createdAt: string }>(`/simulations/${id}/share`, {
      method: 'POST',
    }),
  revokeShare: (id: string) =>
    request<{ enabled: boolean; shareId: null }>(`/simulations/${id}/share`, { method: 'DELETE' }),
  getShared: (shareId: string) => request<SimulationDTO>(`/simulations/shared/${shareId}`),
};

export const scenariosApi = {
  list: (simulationId: string) => request<ScenarioDTO[]>(`/scenarios/${simulationId}`),
  create: (data: {
    simulationId: string;
    scenarioName: string;
    notes?: string;
    kind?: ScenarioDTO['kind'];
    assumptions: OwnershipInput;
  }) => request<ScenarioDTO>('/scenarios', { method: 'POST', body: JSON.stringify(data) }),
  update: (
    id: string,
    data: { scenarioName?: string; notes?: string; assumptions?: OwnershipInput }
  ) => request<ScenarioDTO>(`/scenarios/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/scenarios/${id}`, { method: 'DELETE' }),
};

export const purchasesApi = {
  list: () => request<PurchaseSummaryItemDTO[]>('/purchases'),
  get: (id: string) =>
    request<{
      purchase: PurchaseSummaryItemDTO;
      expenses: ExpenseDTO[];
      maintenance: MaintenanceDTO[];
      summary: {
        actualPurchasePrice: number;
        trackedExpenses: number;
        unexpectedExpenses: number;
        actualTotalSpend: number;
        netActualCost: number;
        estimatedTotalCost: number;
        estimatedOperatingCost: number;
        differenceFromEstimate: number;
        deviationPercent: number;
        byCategory: { category: string; amount: number }[];
      };
    }>(`/purchases/${id}`),
  create: (data: Record<string, unknown>) =>
    request<PurchaseSummaryItemDTO>('/purchases', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    request<PurchaseSummaryItemDTO>(`/purchases/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/purchases/${id}`, { method: 'DELETE' }),
  listMaintenance: (purchaseId?: string) =>
    request<MaintenanceDTO[]>(
      `/purchases/maintenance/all${purchaseId ? `?purchaseId=${purchaseId}` : ''}`
    ),
  createMaintenance: (data: Record<string, unknown>) =>
    request<MaintenanceDTO>('/purchases/maintenance', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateMaintenance: (recordId: string, data: Record<string, unknown>) =>
    request<MaintenanceDTO>(`/purchases/maintenance/${recordId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteMaintenance: (recordId: string) =>
    request<{ deleted: boolean }>(`/purchases/maintenance/${recordId}`, { method: 'DELETE' }),
};

export const expensesApi = {
  list: (purchaseId?: string) =>
    request<ExpenseDTO[]>(`/expenses${purchaseId ? `?purchaseId=${purchaseId}` : ''}`),
  create: (data: Record<string, unknown>) =>
    request<ExpenseDTO>('/expenses', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    request<ExpenseDTO>(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: string) =>
    request<{ deleted: boolean }>(`/expenses/${id}`, { method: 'DELETE' }),
};

export const dashboardApi = {
  overview: () => request<DashboardOverviewDTO>('/dashboard/overview'),
};
