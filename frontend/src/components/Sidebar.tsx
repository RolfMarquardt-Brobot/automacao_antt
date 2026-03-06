"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChartBar, faClockRotateLeft, faGear, faBuilding, faSun, faMoon, faNetworkWired, faChartPie, faCarSide } from "@fortawesome/free-solid-svg-icons";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { useTheme } from "./ThemeProvider";

const navItems: { href: string; label: string; icon: IconDefinition }[] = [
    { href: "/", label: "Dashboard", icon: faChartPie },
    { href: "/monitoramento-indicacao", label: "Monitoramento Indicação", icon: faCarSide },
    { href: "/monitoramento-sne", label: "Monitoramento SNE", icon: faNetworkWired },
    { href: "/historico", label: "Histórico", icon: faClockRotateLeft },
    { href: "/configuracoes", label: "Configurações", icon: faGear },
];

export function Sidebar() {
    const pathname = usePathname();
    const { theme, toggleTheme } = useTheme();

    return (
        <aside className="w-64 bg-white dark:bg-gray-900/50 border-r border-slate-200 dark:border-gray-800 flex flex-col shadow-sm dark:shadow-none backdrop-blur-xl">
            {/* Logo */}
            <div className="p-6 border-b border-slate-200 dark:border-gray-800">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-lg font-bold text-white shadow-lg shadow-blue-500/20">
                        S
                    </div>
                    <div>
                        <h1 className="text-base font-bold text-slate-800 dark:text-white">Monitor SNE</h1>
                        <p className="text-xs text-slate-400 dark:text-gray-500">Adesão ao SNE</p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-1">
                {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
                ${isActive
                                    ? "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-500/20 shadow-sm dark:shadow-lg dark:shadow-blue-500/5"
                                    : "text-slate-500 dark:text-gray-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-gray-800/50"
                                }`}
                        >
                            <FontAwesomeIcon icon={item.icon} className="w-4 h-4" />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            {/* Theme Toggle + Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-gray-800 space-y-3">
                <button
                    onClick={toggleTheme}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 bg-slate-50 dark:bg-gray-800/50 border border-slate-200 dark:border-gray-700 text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-800"
                >
                    <span className="flex items-center gap-2.5">
                        <FontAwesomeIcon icon={theme === "dark" ? faMoon : faSun} className="w-4 h-4" />
                        {theme === "dark" ? "Tema Escuro" : "Tema Claro"}
                    </span>
                    <div className={`w-10 h-5 rounded-full relative transition-colors duration-300 ${theme === "dark" ? "bg-blue-600" : "bg-slate-300"}`}>
                        <div className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all duration-300 shadow-sm ${theme === "dark" ? "left-5.5" : "left-0.5"}`}></div>
                    </div>
                </button>

                <div className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-gray-800/30 border border-slate-100 dark:border-gray-700/50">
                    <div className="flex items-center gap-2">
                        <FontAwesomeIcon icon={faBuilding} className="w-3 h-3 text-slate-400 dark:text-gray-600" />
                        <p className="text-xs text-slate-500 dark:text-gray-500">SENATRAN/SERPRO</p>
                    </div>
                    <p className="text-xs text-slate-400 dark:text-gray-600 mt-1">Portal de Serviços</p>
                </div>
            </div>
        </aside>
    );
}
