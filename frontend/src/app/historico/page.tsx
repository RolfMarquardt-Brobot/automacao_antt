"use client";

import { useEffect, useState, useCallback } from "react";
import { api, HistoricoItem } from "@/lib/api";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowRight,
    faChevronLeft,
    faChevronRight,
    faCirclePlus,
    faCircleMinus,
    faExchangeAlt,
    faInbox,
} from "@fortawesome/free-solid-svg-icons";

export default function HistoricoPage() {
    const [historico, setHistorico] = useState<HistoricoItem[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(0);
    const limit = 50;

    const fetchHistorico = useCallback(async () => {
        try {
            const data = await api.getHistorico(limit, page * limit);
            setHistorico(data.data);
            setTotal(data.total);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [page]);

    useEffect(() => {
        fetchHistorico();
    }, [fetchHistorico]);

    function formatDate(dateStr: string) {
        try {
            const d = new Date(dateStr.includes("Z") ? dateStr : dateStr + "Z");
            return d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
        } catch {
            return dateStr;
        }
    }

    function formatCampo(campo: string) {
        const map: Record<string, string> = {
            status_adesao: "Status da Adesão",
            data_adesao: "Data da Adesão",
            descricao: "Descrição",
            grupo: "Grupo",
            novo_orgao: "Novo Órgão",
            orgao_removido: "Órgão Removido",
        };
        return map[campo] || campo;
    }

    function getCampoColor(campo: string) {
        switch (campo) {
            case "novo_orgao": return "bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 border-green-200 dark:border-green-500/20";
            case "orgao_removido": return "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-200 dark:border-red-500/20";
            case "status_adesao": return "bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/20";
            default: return "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/20";
        }
    }

    function getCampoIcon(campo: string) {
        switch (campo) {
            case "novo_orgao": return faCirclePlus;
            case "orgao_removido": return faCircleMinus;
            default: return faExchangeAlt;
        }
    }

    const totalPages = Math.ceil(total / limit);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="w-12 h-12 border-4 border-blue-200 dark:border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="p-8 max-w-5xl mx-auto">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Histórico de Mudanças</h1>
                <p className="text-slate-400 dark:text-gray-500 text-sm mt-1">
                    {total} alteração(ões) registrada(s)
                </p>
            </div>

            {historico.length === 0 ? (
                <div className="bg-white dark:bg-gray-900/30 border border-slate-200 dark:border-gray-800 rounded-2xl p-12 text-center shadow-sm dark:shadow-none">
                    <FontAwesomeIcon icon={faInbox} className="w-10 h-10 text-slate-300 dark:text-gray-700 mb-4" />
                    <p className="text-slate-500 dark:text-gray-400 font-medium">Nenhuma mudança detectada ainda</p>
                    <p className="text-slate-400 dark:text-gray-600 text-sm mt-2">As alterações aparecerão aqui quando forem detectadas</p>
                </div>
            ) : (
                <>
                    <div className="space-y-3">
                        {historico.map((item) => (
                            <div
                                key={item.id}
                                className="bg-white dark:bg-gray-900/30 border border-slate-200 dark:border-gray-800 rounded-xl p-5 hover:border-slate-300 dark:hover:border-gray-700 transition-all animate-slide-up shadow-sm dark:shadow-none"
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${getCampoColor(item.campo_alterado)}`}>
                                                <FontAwesomeIcon icon={getCampoIcon(item.campo_alterado)} className="w-3 h-3" />
                                                {formatCampo(item.campo_alterado)}
                                            </span>
                                            <span className="text-xs text-slate-400 dark:text-gray-500">{formatDate(item.created_at)}</span>
                                        </div>
                                        <p className="text-sm font-medium text-slate-800 dark:text-white">{item.descricao_orgao}</p>
                                        <p className="text-xs text-slate-400 dark:text-gray-500 mt-0.5">Código: {item.orgao}</p>
                                        <div className="flex items-center gap-3 mt-3 text-sm">
                                            {item.valor_anterior && (
                                                <span className="text-red-500 dark:text-red-400/80 line-through">{item.valor_anterior}</span>
                                            )}
                                            {item.valor_anterior && item.valor_novo && (
                                                <FontAwesomeIcon icon={faArrowRight} className="w-3 h-3 text-slate-300 dark:text-gray-600" />
                                            )}
                                            {item.valor_novo && (
                                                <span className="text-green-600 dark:text-green-400 font-medium">{item.valor_novo}</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 mt-8">
                            <button
                                onClick={() => setPage(p => Math.max(0, p - 1))}
                                disabled={page === 0}
                                className="px-4 py-2 bg-white dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-lg text-sm text-slate-600 dark:text-gray-300 hover:bg-slate-50 dark:hover:bg-gray-800/50 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-sm dark:shadow-none"
                            >
                                <FontAwesomeIcon icon={faChevronLeft} className="w-3 h-3" />
                                Anterior
                            </button>
                            <span className="text-sm text-slate-500 dark:text-gray-500 px-4">
                                Página {page + 1} de {totalPages}
                            </span>
                            <button
                                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                                disabled={page >= totalPages - 1}
                                className="px-4 py-2 bg-white dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-lg text-sm text-slate-600 dark:text-gray-300 hover:bg-slate-50 dark:hover:bg-gray-800/50 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-sm dark:shadow-none"
                            >
                                Próxima
                                <FontAwesomeIcon icon={faChevronRight} className="w-3 h-3" />
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
