"use client";

import { useEffect, useState, useCallback } from "react";
import { api, Adesao, SystemStatus } from "@/lib/api";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faMagnifyingGlass,
    faRotate,
    faSpinner,
    faTriangleExclamation,
    faClock,
    faGauge,
    faBuildingColumns,
    faEnvelope,
    faCircleCheck,
    faCircleXmark,
} from "@fortawesome/free-solid-svg-icons";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

export default function MonitoramentoIndicacaoPage() {
    const [adesoes, setAdesoes] = useState<Adesao[]>([]);
    const [status, setStatus] = useState<SystemStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [checking, setChecking] = useState(false);
    const [filter, setFilter] = useState("");
    const [grupoFilter, setGrupoFilter] = useState<string>("all");
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        try {
            setError(null);
            const [adesData, statusData] = await Promise.all([
                api.getAdesoes(),
                api.getStatus(),
            ]);
            setAdesoes(adesData);
            setStatus(statusData);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Erro ao carregar dados");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 30000);
        return () => clearInterval(interval);
    }, [fetchData]);

    const handleCheckNow = async () => {
        setChecking(true);
        try {
            await api.checkNow();
            await fetchData();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Erro na checagem");
        } finally {
            setChecking(false);
        }
    };

    const filteredAdesoes = adesoes.filter((a) => {
        const matchesText = a.descricao.toLowerCase().includes(filter.toLowerCase()) ||
            (a.uf || "").toLowerCase().includes(filter.toLowerCase()) ||
            a.orgao.includes(filter);
        const matchesGrupo = grupoFilter === "all" || a.grupo === grupoFilter;
        return matchesText && matchesGrupo;
    });

    const ufs = [...new Set(adesoes.filter(a => a.uf).map(a => a.uf))].sort();
    const federais = adesoes.filter(a => a.grupo === "IN");
    const estaduais = adesoes.filter(a => a.grupo === "UF");

    function formatDate(dateStr: string | null) {
        if (!dateStr) return "—";
        try {
            const d = new Date(dateStr.includes("Z") ? dateStr : dateStr + "Z");
            return d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
        } catch {
            return dateStr;
        }
    }

    function timeAgo(dateStr: string | null) {
        if (!dateStr) return "Nunca";
        try {
            const d = new Date(dateStr.includes("Z") ? dateStr : dateStr + "Z");
            const now = new Date();
            const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
            if (diff < 60) return `${diff}s atrás`;
            if (diff < 3600) return `${Math.floor(diff / 60)}min atrás`;
            if (diff < 86400) return `${Math.floor(diff / 3600)}h atrás`;
            return `${Math.floor(diff / 86400)}d atrás`;
        } catch {
            return dateStr;
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-blue-200 dark:border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-400 dark:text-gray-400">Carregando dados...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-8 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Monitoramento Indicação</h1>
                    <p className="text-slate-400 dark:text-gray-500 text-sm mt-1">Monitoramento de Adesão ao RealInfrator</p>
                </div>
                <button
                    onClick={handleCheckNow}
                    disabled={checking}
                    className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white rounded-xl text-sm font-medium transition-all duration-200 shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    {checking ? (
                        <>
                            <FontAwesomeIcon icon={faSpinner} className="w-4 h-4 animate-spin" />
                            Verificando...
                        </>
                    ) : (
                        <>
                            <FontAwesomeIcon icon={faRotate} className="w-4 h-4" />
                            Verificar Agora
                        </>
                    )}
                </button>
            </div>

            {error && (
                <div className="mb-6 p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl text-red-600 dark:text-red-400 text-sm animate-slide-up flex items-center gap-2">
                    <FontAwesomeIcon icon={faTriangleExclamation} className="w-4 h-4" />
                    {error}
                </div>
            )}

            {/* Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <StatusCard
                    title="Último Check"
                    value={timeAgo(status?.last_check?.created_at || null)}
                    subtitle={status?.last_check?.status === "success" ? "Sucesso" : status?.last_check?.status === "error" ? "Erro" : "—"}
                    subtitleIcon={status?.last_check?.status === "success" ? faCircleCheck : faCircleXmark}
                    color="blue"
                    icon={faClock}
                />
                <StatusCard
                    title="Intervalo"
                    value={`${status?.interval_minutes || 15} min`}
                    subtitle="Frequência de checagem"
                    color="purple"
                    icon={faGauge}
                />
                <StatusCard
                    title="Órgãos Monitorados"
                    value={String(adesoes.length)}
                    subtitle={`${federais.length} federais · ${estaduais.length} estaduais`}
                    color="green"
                    icon={faBuildingColumns}
                />
                <StatusCard
                    title="E-mails Inscritos"
                    value={String(status?.total_emails_inscritos || 0)}
                    subtitle="Receberão alertas"
                    color="amber"
                    icon={faEnvelope}
                />
            </div>

            {/* Filters */}
            <div className="flex gap-3 mb-6">
                <div className="flex-1 relative">
                    <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-gray-500 w-4 h-4" />
                    <input
                        type="text"
                        placeholder="Buscar por nome, UF ou código..."
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-white dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-xl text-sm text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:border-blue-400 dark:focus:border-blue-500/50 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-500/20 transition-all shadow-sm dark:shadow-none"
                    />
                </div>
                <select
                    value={grupoFilter}
                    onChange={(e) => setGrupoFilter(e.target.value)}
                    className="px-4 py-3 bg-white dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-xl text-sm text-slate-700 dark:text-white focus:outline-none focus:border-blue-400 dark:focus:border-blue-500/50 transition-all shadow-sm dark:shadow-none"
                >
                    <option value="all">Todos os grupos</option>
                    <option value="IN">Federal (IN)</option>
                    <option value="UF">Estadual (UF)</option>
                </select>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-gray-900/30 border border-slate-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm dark:shadow-none">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-100 dark:border-gray-800 bg-slate-50 dark:bg-transparent">
                                <th className="text-left text-xs font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-wider px-6 py-4">Órgão</th>
                                <th className="text-left text-xs font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-wider px-6 py-4">UF</th>
                                <th className="text-left text-xs font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-wider px-6 py-4">Grupo</th>
                                <th className="text-left text-xs font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-wider px-6 py-4">Status</th>
                                <th className="text-left text-xs font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-wider px-6 py-4">Data Adesão</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-gray-800/50">
                            {filteredAdesoes.map((a) => (
                                <tr key={a.orgao} className="hover:bg-blue-50/40 dark:hover:bg-gray-800/20 transition-colors">
                                    <td className="px-6 py-4">
                                        <div>
                                            <p className="text-sm font-medium text-slate-800 dark:text-white">{a.descricao}</p>
                                            <p className="text-xs text-slate-400 dark:text-gray-500 mt-0.5">Código: {a.orgao}</p>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-sm text-slate-600 dark:text-gray-300">{a.uf || "—"}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium ${a.grupo === "IN"
                                            ? "bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-500/20"
                                            : "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20"
                                            }`}>
                                            {a.grupo === "IN" ? "Federal" : "Estadual"}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${a.status_adesao === "ATIVA"
                                            ? "bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-500/20"
                                            : "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20"
                                            }`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${a.status_adesao === "ATIVA" ? "bg-green-500 dark:bg-green-400 animate-pulse-dot" : "bg-red-500 dark:bg-red-400"
                                                }`}></span>
                                            {a.status_adesao}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-sm text-slate-500 dark:text-gray-400">{formatDate(a.data_adesao)}</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {filteredAdesoes.length === 0 && (
                    <div className="text-center py-12 text-slate-400 dark:text-gray-500 text-sm">
                        {adesoes.length === 0 ? "Nenhum dado carregado ainda. Clique em \"Verificar Agora\"." : "Nenhum resultado encontrado."}
                    </div>
                )}
            </div>

            {/* UF Summary */}
            {ufs.length > 0 && (
                <div className="mt-8">
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Cobertura por Estado</h2>
                    <div className="flex flex-wrap gap-2">
                        {ufs.map((uf) => (
                            <button
                                key={uf}
                                onClick={() => { setFilter(uf || ""); setGrupoFilter("UF"); }}
                                className="px-3 py-1.5 bg-white dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-lg text-xs text-slate-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-500/10 hover:border-blue-200 dark:hover:border-blue-500/20 hover:text-blue-600 dark:hover:text-blue-400 transition-all shadow-sm dark:shadow-none"
                            >
                                {uf}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

function StatusCard({ title, value, subtitle, subtitleIcon, color, icon }: {
    title: string;
    value: string;
    subtitle: string;
    subtitleIcon?: IconDefinition;
    color: string;
    icon: IconDefinition;
}) {
    const colorMap: Record<string, string> = {
        blue: "from-blue-50 dark:from-blue-500/10 to-blue-100/50 dark:to-blue-600/5 border-blue-200 dark:border-blue-500/20",
        green: "from-green-50 dark:from-green-500/10 to-green-100/50 dark:to-green-600/5 border-green-200 dark:border-green-500/20",
        purple: "from-purple-50 dark:from-purple-500/10 to-purple-100/50 dark:to-purple-600/5 border-purple-200 dark:border-purple-500/20",
        amber: "from-amber-50 dark:from-amber-500/10 to-amber-100/50 dark:to-amber-600/5 border-amber-200 dark:border-amber-500/20",
    };

    const textColorMap: Record<string, string> = {
        blue: "text-blue-600 dark:text-blue-400",
        green: "text-green-600 dark:text-green-400",
        purple: "text-purple-600 dark:text-purple-400",
        amber: "text-amber-600 dark:text-amber-400",
    };

    const iconBgMap: Record<string, string> = {
        blue: "bg-blue-100 dark:bg-blue-500/10 text-blue-500 dark:text-blue-400",
        green: "bg-green-100 dark:bg-green-500/10 text-green-500 dark:text-green-400",
        purple: "bg-purple-100 dark:bg-purple-500/10 text-purple-500 dark:text-purple-400",
        amber: "bg-amber-100 dark:bg-amber-500/10 text-amber-500 dark:text-amber-400",
    };

    return (
        <div className={`bg-gradient-to-br ${colorMap[color]} border rounded-2xl p-5 animate-slide-up shadow-sm dark:shadow-none`}>
            <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-wider">{title}</p>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconBgMap[color]}`}>
                    <FontAwesomeIcon icon={icon} className="w-3.5 h-3.5" />
                </div>
            </div>
            <p className={`text-2xl font-bold mt-1 ${textColorMap[color]}`}>{value}</p>
            <p className="text-xs text-slate-500 dark:text-gray-500 mt-1 flex items-center gap-1.5">
                {subtitleIcon && <FontAwesomeIcon icon={subtitleIcon} className="w-3 h-3" />}
                {subtitle}
            </p>
        </div>
    );
}
