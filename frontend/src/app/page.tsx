"use client";

import { useEffect, useState, useCallback } from "react";
import { api, Adesao, AdesaoSne } from "@/lib/api";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMagnifyingGlass,
  faSpinner,
  faTriangleExclamation,
  faBuildingColumns,
  faFileArrowDown,
  faCalendarDays,
  faFilter,
} from "@fortawesome/free-solid-svg-icons";

type RowItem = {
  codigo: string;
  descricao: string;
  uf: string | null;
  grupo: string;
  status_adesao: string;
  data_adesao: string | null;
  servico: "RealInfrator" | "SNE";
};

function toRows(adesoes: Adesao[], sne: AdesaoSne[]): RowItem[] {
  const ri: RowItem[] = adesoes.map((a) => ({
    codigo: a.orgao,
    descricao: a.descricao,
    uf: a.uf,
    grupo: a.grupo,
    status_adesao: a.status_adesao,
    data_adesao: a.data_adesao,
    servico: "RealInfrator",
  }));
  const sneRows: RowItem[] = sne.map((s) => ({
    codigo: s.codigo,
    descricao: s.descricao,
    uf: s.uf,
    grupo: s.grupo,
    status_adesao: s.status_adesao,
    data_adesao: s.data_adesao,
    servico: "SNE",
  }));
  return [...ri, ...sneRows];
}

function parseDate(str: string | null): Date | null {
  if (!str) return null;
  try {
    const d = new Date(str.includes("Z") ? str : str + "Z");
    return isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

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

function exportCSV(rows: RowItem[]) {
  const header = ["Código", "Órgão", "UF", "Grupo", "Status", "Data Adesão", "Serviço"];
  const lines = [
    header.join(";"),
    ...rows.map((r) =>
      [
        r.codigo,
        `"${r.descricao.replace(/"/g, '""')}"`,
        r.uf || "",
        r.grupo === "IN" ? "Federal" : "Estadual",
        r.status_adesao,
        formatDate(r.data_adesao),
        r.servico,
      ].join(";")
    ),
  ];
  const bom = "\uFEFF";
  const blob = new Blob([bom + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `adesoes_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function DashboardPage() {
  const [allRows, setAllRows] = useState<RowItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [textFilter, setTextFilter] = useState("");
  const [servicoFilter, setServicoFilter] = useState<string>("all");
  const [grupoFilter, setGrupoFilter] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const [adesData, sneData] = await Promise.all([
        api.getAdesoes(),
        api.getAdesoesSne(),
      ]);
      setAllRows(toRows(adesData, sneData));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredRows = allRows.filter((r) => {
    const matchesText =
      r.descricao.toLowerCase().includes(textFilter.toLowerCase()) ||
      (r.uf || "").toLowerCase().includes(textFilter.toLowerCase()) ||
      r.codigo.includes(textFilter);
    const matchesServico = servicoFilter === "all" || r.servico === servicoFilter;
    const matchesGrupo = grupoFilter === "all" || r.grupo === grupoFilter;

    let matchesDate = true;
    const d = parseDate(r.data_adesao);
    if (dateFrom && d) matchesDate = matchesDate && d >= new Date(dateFrom + "T00:00:00Z");
    if (dateTo && d) matchesDate = matchesDate && d <= new Date(dateTo + "T23:59:59Z");

    return matchesText && matchesServico && matchesGrupo && matchesDate;
  });

  const totalRI = allRows.filter((r) => r.servico === "RealInfrator").length;
  const totalSNE = allRows.filter((r) => r.servico === "SNE").length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-200 dark:border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-400 dark:text-gray-400">Carregando dados...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Dashboard</h1>
          <p className="text-slate-400 dark:text-gray-500 text-sm mt-1">
            Visão consolidada de todos os órgãos aderidos
          </p>
        </div>
        <button
          onClick={() => exportCSV(filteredRows)}
          className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white rounded-xl text-sm font-medium transition-all duration-200 shadow-lg shadow-emerald-500/20 flex items-center gap-2"
        >
          <FontAwesomeIcon icon={faFileArrowDown} className="w-4 h-4" />
          Exportar Planilha
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl text-red-600 dark:text-red-400 text-sm flex items-center gap-2">
          <FontAwesomeIcon icon={faTriangleExclamation} className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-gradient-to-br from-indigo-50 dark:from-indigo-500/10 to-indigo-100/50 dark:to-indigo-600/5 border border-indigo-200 dark:border-indigo-500/20 rounded-2xl p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-wider">Total de Órgãos</p>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-indigo-100 dark:bg-indigo-500/10 text-indigo-500 dark:text-indigo-400">
              <FontAwesomeIcon icon={faBuildingColumns} className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{allRows.length}</p>
          <p className="text-xs text-slate-500 dark:text-gray-500 mt-1">RealInfrator + SNE</p>
        </div>

        <div className="bg-gradient-to-br from-blue-50 dark:from-blue-500/10 to-blue-100/50 dark:to-blue-600/5 border border-blue-200 dark:border-blue-500/20 rounded-2xl p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-wider">RealInfrator</p>
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20">RI</span>
          </div>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{totalRI}</p>
          <p className="text-xs text-slate-500 dark:text-gray-500 mt-1">órgãos aderidos</p>
        </div>

        <div className="bg-gradient-to-br from-teal-50 dark:from-teal-500/10 to-teal-100/50 dark:to-teal-600/5 border border-teal-200 dark:border-teal-500/20 rounded-2xl p-5 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-wider">SNE</p>
            <span className="text-xs px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-200 dark:border-teal-500/20">SNE</span>
          </div>
          <p className="text-2xl font-bold text-teal-600 dark:text-teal-400">{totalSNE}</p>
          <p className="text-xs text-slate-500 dark:text-gray-500 mt-1">órgãos aderidos</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-900/30 border border-slate-200 dark:border-gray-800 rounded-2xl p-5 mb-6 shadow-sm dark:shadow-none">
        <div className="flex items-center gap-2 mb-4">
          <FontAwesomeIcon icon={faFilter} className="w-3.5 h-3.5 text-slate-400 dark:text-gray-500" />
          <p className="text-sm font-semibold text-slate-600 dark:text-gray-400 uppercase tracking-wider text-xs">Filtros</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Text search */}
          <div className="lg:col-span-2 relative">
            <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-gray-500 w-4 h-4" />
            <input
              type="text"
              placeholder="Buscar por nome, UF ou código..."
              value={textFilter}
              onChange={(e) => setTextFilter(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-slate-50 dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-xl text-sm text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20 transition-all"
            />
          </div>

          {/* Serviço */}
          <select
            value={servicoFilter}
            onChange={(e) => setServicoFilter(e.target.value)}
            className="px-4 py-2.5 bg-slate-50 dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-xl text-sm text-slate-700 dark:text-white focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-500/50 transition-all"
          >
            <option value="all">Todos os serviços</option>
            <option value="RealInfrator">RealInfrator</option>
            <option value="SNE">SNE</option>
          </select>

          {/* Data de */}
          <div className="relative">
            <FontAwesomeIcon icon={faCalendarDays} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-gray-500 w-3.5 h-3.5" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              title="Data de adesão — de"
              className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-xl text-sm text-slate-700 dark:text-white focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-500/50 transition-all"
            />
          </div>

          {/* Data até */}
          <div className="relative">
            <FontAwesomeIcon icon={faCalendarDays} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-gray-500 w-3.5 h-3.5" />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              title="Data de adesão — até"
              className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-gray-900/50 border border-slate-200 dark:border-gray-800 rounded-xl text-sm text-slate-700 dark:text-white focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-500/50 transition-all"
            />
          </div>
        </div>

        {/* Active filters summary + clear */}
        {(textFilter || servicoFilter !== "all" || grupoFilter !== "all" || dateFrom || dateTo) && (
          <div className="mt-3 flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-gray-500">
              {filteredRows.length} de {allRows.length} resultado(s)
            </p>
            <button
              onClick={() => { setTextFilter(""); setServicoFilter("all"); setGrupoFilter("all"); setDateFrom(""); setDateTo(""); }}
              className="text-xs text-indigo-500 dark:text-indigo-400 hover:underline"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </div>

      {/* Results count */}
      <div className="mb-3 text-xs text-slate-500 dark:text-gray-500">
        Exibindo {filteredRows.length} de {allRows.length} registro(s)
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
                <th className="text-left text-xs font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-wider px-6 py-4">Serviço</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-gray-800/50">
              {filteredRows.map((r, i) => (
                <tr key={`${r.servico}-${r.codigo}-${i}`} className="hover:bg-indigo-50/40 dark:hover:bg-gray-800/20 transition-colors">
                  <td className="px-6 py-4">
                    <div>
                      <p className="text-sm font-medium text-slate-800 dark:text-white">{r.descricao}</p>
                      <p className="text-xs text-slate-400 dark:text-gray-500 mt-0.5">Código: {r.codigo}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-600 dark:text-gray-300">{r.uf || "—"}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium ${r.grupo === "IN"
                      ? "bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-500/20"
                      : "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20"
                      }`}>
                      {r.grupo === "IN" ? "Federal" : "Estadual"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${r.status_adesao === "ATIVA"
                      ? "bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-500/20"
                      : "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20"
                      }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${r.status_adesao === "ATIVA" ? "bg-green-500 animate-pulse" : "bg-red-500"}`}></span>
                      {r.status_adesao}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-500 dark:text-gray-400">{formatDate(r.data_adesao)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium ${r.servico === "RealInfrator"
                      ? "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20"
                      : "bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-200 dark:border-teal-500/20"
                      }`}>
                      {r.servico}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredRows.length === 0 && (
          <div className="text-center py-12 text-slate-400 dark:text-gray-500 text-sm">
            {allRows.length === 0 ? "Nenhum dado carregado. Verifique se o backend está em execução." : "Nenhum resultado para os filtros selecionados."}
          </div>
        )}
      </div>
    </div>
  );
}
