const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';

export interface Adesao {
    orgao: string;
    descricao: string;
    uf: string | null;
    grupo: string;
    status_adesao: string;
    data_adesao: string;
    updated_at: string;
}

export interface HistoricoItem {
    id: number;
    orgao: string;
    descricao_orgao: string;
    campo_alterado: string;
    valor_anterior: string | null;
    valor_novo: string | null;
    created_at: string;
}

export interface EmailInscrito {
    id: number;
    email: string;
    nome: string | null;
    ativo: number;
    created_at: string;
}

export interface CheckLog {
    id: number;
    status: string;
    total_orgaos: number;
    mudancas_detectadas: number;
    erro: string | null;
    created_at: string;
}

export interface SystemStatus {
    last_check: CheckLog | null;
    next_check: string | null;
    interval_minutes: number;
    total_adesoes: number;
    total_emails_inscritos: number;
    recent_logs: CheckLog[];
}

export interface Config {
    check_interval_minutes: string;
    smtp_host: string;
    smtp_port: string;
    smtp_user: string;
    smtp_pass: string;
    smtp_pass_masked?: string;
    smtp_from: string;
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers,
        },
    });
    if (!res.ok) {
        const error = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(error.error || 'Erro na requisição');
    }
    return res.json();
}

export const api = {
    // Adesões
    getAdesoes: () => apiFetch<Adesao[]>('/api/adesoes'),

    // Histórico
    getHistorico: (limit = 100, offset = 0) =>
        apiFetch<{ data: HistoricoItem[]; total: number }>(`/api/historico?limit=${limit}&offset=${offset}`),

    // Check
    checkNow: () => apiFetch<{ success: boolean; total: number; mudancas: number }>('/api/check-now', { method: 'POST' }),

    // Status
    getStatus: () => apiFetch<SystemStatus>('/api/status'),

    // Emails
    getEmails: () => apiFetch<EmailInscrito[]>('/api/emails'),
    addEmail: (email: string, nome?: string) =>
        apiFetch<{ success: boolean }>('/api/emails', { method: 'POST', body: JSON.stringify({ email, nome }) }),
    removeEmail: (id: number) =>
        apiFetch<{ success: boolean }>(`/api/emails/${id}`, { method: 'DELETE' }),
    toggleEmail: (id: number) =>
        apiFetch<{ success: boolean }>(`/api/emails/${id}/toggle`, { method: 'PATCH' }),

    // Config
    getConfig: () => apiFetch<Config>('/api/config'),
    updateConfig: (config: Partial<Config>) =>
        apiFetch<{ success: boolean; config: Config }>('/api/config', { method: 'PUT', body: JSON.stringify(config) }),

    // Test email
    sendTestEmail: (email: string) =>
        apiFetch<{ success: boolean; message: string }>('/api/test-email', { method: 'POST', body: JSON.stringify({ email }) }),

    // ===================== SNE =====================
    getAdesoesSne: () => apiFetch<AdesaoSne[]>('/api/sne/adesoes'),
    getHistoricoSne: (limit = 100, offset = 0) =>
        apiFetch<{ data: HistoricoItemSne[]; total: number }>(`/api/sne/historico?limit=${limit}&offset=${offset}`),
    checkNowSne: () => apiFetch<{ success: boolean; total: number; mudancas: number }>('/api/sne/check-now', { method: 'POST' }),
    getStatusSne: () => apiFetch<SystemStatusSne>('/api/sne/status'),
};

// ===================== SNE Types =====================

export interface AdesaoSne {
    codigo: string;
    descricao: string;
    uf: string | null;
    grupo: string;
    status_adesao: string;
    data_adesao: string;
    updated_at: string;
}

export interface HistoricoItemSne {
    id: number;
    codigo: string;
    descricao_orgao: string;
    campo_alterado: string;
    valor_anterior: string | null;
    valor_novo: string | null;
    created_at: string;
}

export interface SystemStatusSne {
    last_check: CheckLog | null;
    total_adesoes: number;
    recent_logs: CheckLog[];
}
