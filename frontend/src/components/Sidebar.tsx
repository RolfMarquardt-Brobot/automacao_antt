"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChartBar, faClockRotateLeft, faGear, faBuilding } from "@fortawesome/free-solid-svg-icons";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

const navItems: { href: string; label: string; icon: IconDefinition }[] = [
    { href: "/", label: "Dashboard", icon: faChartBar },
    { href: "/historico", label: "Histórico", icon: faClockRotateLeft },
    { href: "/configuracoes", label: "Configurações", icon: faGear },
];

export function Sidebar() {
    const pathname = usePathname();

    return (
        <aside className="w-64 bg-gray-900/50 border-r border-gray-800 flex flex-col backdrop-blur-xl">
            {/* Logo */}
            <div className="p-6 border-b border-gray-800">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-lg font-bold text-white shadow-lg shadow-blue-500/20">
                        S
                    </div>
                    <div>
                        <h1 className="text-base font-bold text-white">Monitor SNE</h1>
                        <p className="text-xs text-gray-500">Adesão ao SNE</p>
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
                                    ? "bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-lg shadow-blue-500/5"
                                    : "text-gray-400 hover:text-white hover:bg-gray-800/50"
                                }`}
                        >
                            <FontAwesomeIcon icon={item.icon} className="w-4 h-4" />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-gray-800">
                <div className="px-4 py-3 rounded-xl bg-gray-800/30 border border-gray-700/50">
                    <div className="flex items-center gap-2">
                        <FontAwesomeIcon icon={faBuilding} className="w-3 h-3 text-gray-600" />
                        <p className="text-xs text-gray-500">SENATRAN/SERPRO</p>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">Portal de Serviços</p>
                </div>
            </div>
        </aside>
    );
}
