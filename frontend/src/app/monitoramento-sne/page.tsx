"use client";

import { useEffect, useState, useCallback } from "react";
import { api, AdesaoSne, SystemStatusSne } from "@/lib/api";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faMagnifyingGlass,
    faRotate,
    faSpinner,
    faTriangleExclamation,
    faClock,
    faBuildingColumns,
    faCircleCheck,
    faCircleXmark,
    faNetworkWired,
} from "@fortawesome/free-solid-svg-icons";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

export default function MonitoramentoSnePage() {
    const [adesoes, setAdesoes] = useState<AdesaoSne[]>([]);
    const [status, setStatus] = useState<SystemStatusSne | null>(null);
    const [loading, setLoading] = useState(true);
    const [checking, setChecking] = useState(false);
    const [filter, setFilter] = useState("");
    const [grupoFilter, setGrupoFilter] = useState<string>("all");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        try {
            setError(null);
            const [adesData, statusData] = await Promise.all([
                api.getAdesoesSne(),
                api.getStatusSne(),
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
            await api.checkNowSne();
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
            a.codigo.includes(filter);
        const matchesGrupo = grupoFilter === "all" || a.grupo === grupoFilter;
        const matchesStatus = statusFilter === "all" || a.status_adesao === statusFilter;
        return matchesText && matchesGrupo && matchesStatus;
    });

    const ufs = [...new Set(adesoes.filter(a => a.uf).map(a => a.uf))].sort();
    const federais = adesoes.filter(a => a.grupo === "IN");
    const estaduais = adesoes.filter(a => a.grupo === "UF");
    const ativos = adesoes.filter(a => a.status_adesao === "ATIVA");
    const suspensos = adesoes.filter(a => a.status_adesao === "SUSPENSA");

    function formatDate(dateStr: string | null) {
        if (!dateStr) return "—";
        try {
            if (dateStr.length === 10) return dateStr.split("-").reverse().join("/");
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
                    <div className="w-12 h-12 border-4 border-teal-200 dark:border-teal-500/30 border-t-teal-500 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-400 dark:text-gray-400">Carregando dados SNE...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-8 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Monitoramento SNE</h1>
                    <p className="text-slate-400 dark:text-gray-500 text-sm mt-1">Órgãos aderidos ao Sistema Nacional de Emissão</p>
                </div>
                <button
                    onClick={handleCheckNow}
                    disabled={checking}
                    className="px-5 py-2.5 bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-500 hover:to-teal-600 text-white rounded-xl text-sm font-medium transition-all duration-200 shadow-lg shadow-teal-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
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
                    color="teal"
                    icon={faClock}
                />
                <StatusCard
                    title="Total de Órgãos"
                    value={String(adesoes.length)}
                    subtitle={`${federais.length} federais · ${estaduais.length} estaduais`}
                    color="cyan"
                    icon={faBuildingColumns}
                />
                <StatusCard
                    title="Adesões Ativas"
                    value={String(ativos.length)}
                    subtitle={`${Math.round((ativos.length / (adesoes.length || 1)) * 100)}% do total`}
                    color="emerald"
                    icon={faCircleCheck}
                />
                <StatusCard
                    title="Adesões Suspensas"
                    value={String(suspensos.length)}
                    subtitle={suspensos.length > 0 ? "Requer atenção" : "Nenhuma"}
                    color="amber"
                    icon={faNetworkWired}
                />
            </div>

            {/* Filters */}
            <div className="flex gap-3 mb-6 flex-wrap">
                <div className="flex-1 relative min-w-[200px]">
                    <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-gray-500 w-4 h-4" />
                    <input
                        type="text"
                        placeholder="Buscar por nome, UF ou código..."
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-white dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-xl text-sm text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:border-teal-400 dark:focus:border-teal-500/50 focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-500/20 transition-all shadow-sm dark:shadow-none"
                    />
                </div>
                <select
                    value={grupoFilter}
                    onChange={(e) => setGrupoFilter(e.target.value)}
                    className="px-4 py-3 bg-white dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-xl text-sm text-slate-700 dark:text-white focus:outline-none focus:border-teal-400 dark:focus:border-teal-500/50 transition-all shadow-sm dark:shadow-none"
                >
                    <option value="all">Todos os grupos</option>
                    <option value="IN">Federal (IN)</option>
                    <option value="UF">Estadual (UF)</option>
                </select>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-4 py-3 bg-white dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-xl text-sm text-slate-700 dark:text-white focus:outline-none focus:border-teal-400 dark:focus:border-teal-500/50 transition-all shadow-sm dark:shadow-none"
                >
                    <option value="all">Todos os status</option>
                    <option value="ATIVA">Ativa</option>
                    <option value="SUSPENSA">Suspensa</option>
                </select>
            </div>

            {/* Results count */}
            <div className="mb-4 text-xs text-slate-500 dark:text-gray-500">
                Exibindo {filteredAdesoes.length} de {adesoes.length} órgão(s)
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
                                <tr key={a.codigo} className="hover:bg-teal-50/40 dark:hover:bg-gray-800/20 transition-colors">
                                    <td className="px-6 py-4">
                                        <div>
                                            <p className="text-sm font-medium text-slate-800 dark:text-white">{a.descricao}</p>
                                            <p className="text-xs text-slate-400 dark:text-gray-500 mt-0.5">Código: {a.codigo}</p>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-sm text-slate-600 dark:text-gray-300">{a.uf || "—"}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium ${a.grupo === "IN"
                                            ? "bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-500/20"
                                            : "bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-200 dark:border-teal-500/20"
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
                                className="px-3 py-1.5 bg-white dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-lg text-xs text-slate-600 dark:text-gray-300 hover:bg-teal-50 dark:hover:bg-teal-500/10 hover:border-teal-200 dark:hover:border-teal-500/20 hover:text-teal-600 dark:hover:text-teal-400 transition-all shadow-sm dark:shadow-none"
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
        teal: "from-teal-50 dark:from-teal-500/10 to-teal-100/50 dark:to-teal-600/5 border-teal-200 dark:border-teal-500/20",
        cyan: "from-cyan-50 dark:from-cyan-500/10 to-cyan-100/50 dark:to-cyan-600/5 border-cyan-200 dark:border-cyan-500/20",
        emerald: "from-emerald-50 dark:from-emerald-500/10 to-emerald-100/50 dark:to-emerald-600/5 border-emerald-200 dark:border-emerald-500/20",
        amber: "from-amber-50 dark:from-amber-500/10 to-amber-100/50 dark:to-amber-600/5 border-amber-200 dark:border-amber-500/20",
    };

    const textColorMap: Record<string, string> = {
        teal: "text-teal-600 dark:text-teal-400",
        cyan: "text-cyan-600 dark:text-cyan-400",
        emerald: "text-emerald-600 dark:text-emerald-400",
        amber: "text-amber-600 dark:text-amber-400",
    };

    const iconBgMap: Record<string, string> = {
        teal: "bg-teal-100 dark:bg-teal-500/10 text-teal-500 dark:text-teal-400",
        cyan: "bg-cyan-100 dark:bg-cyan-500/10 text-cyan-500 dark:text-cyan-400",
        emerald: "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-500 dark:text-emerald-400",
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
