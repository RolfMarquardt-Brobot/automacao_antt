"use client";

import { useEffect, useState, useCallback } from "react";
import { api, Config, EmailInscrito } from "@/lib/api";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faClock,
    faEnvelopeOpenText,
    faUsers,
    faCheck,
    faMinus,
    faTrash,
    faPlus,
    faPaperPlane,
    faCircleCheck,
    faCircleXmark,
    faFloppyDisk,
} from "@fortawesome/free-solid-svg-icons";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

export default function ConfiguracoesPage() {
    const [config, setConfig] = useState<Config | null>(null);
    const [emails, setEmails] = useState<EmailInscrito[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [testingEmail, setTestingEmail] = useState(false);
    const [newEmail, setNewEmail] = useState("");
    const [newNome, setNewNome] = useState("");
    const [testEmailAddr, setTestEmailAddr] = useState("");
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const [editInterval, setEditInterval] = useState("15");
    const [editSmtp, setEditSmtp] = useState({
        smtp_host: "",
        smtp_port: "587",
        smtp_user: "",
        smtp_pass: "",
        smtp_from: "",
    });

    const fetchData = useCallback(async () => {
        try {
            const [configData, emailsData] = await Promise.all([
                api.getConfig(),
                api.getEmails(),
            ]);
            setConfig(configData);
            setEmails(emailsData);
            setEditInterval(configData.check_interval_minutes);
            setEditSmtp({
                smtp_host: configData.smtp_host || "",
                smtp_port: configData.smtp_port || "587",
                smtp_user: configData.smtp_user || "",
                smtp_pass: "",
                smtp_from: configData.smtp_from || "",
            });
        } catch {
            showMessage("error", "Erro ao carregar configurações");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    function showMessage(type: "success" | "error", text: string) {
        setMessage({ type, text });
        setTimeout(() => setMessage(null), 4000);
    }

    const handleSaveInterval = async () => {
        setSaving(true);
        try {
            await api.updateConfig({ check_interval_minutes: editInterval });
            showMessage("success", `Intervalo atualizado para ${editInterval} minutos`);
            fetchData();
        } catch {
            showMessage("error", "Erro ao salvar intervalo");
        } finally {
            setSaving(false);
        }
    };

    const handleSaveSmtp = async () => {
        setSaving(true);
        try {
            const updates: Record<string, string> = {
                smtp_host: editSmtp.smtp_host,
                smtp_port: editSmtp.smtp_port,
                smtp_user: editSmtp.smtp_user,
                smtp_from: editSmtp.smtp_from,
            };
            if (editSmtp.smtp_pass) {
                updates.smtp_pass = editSmtp.smtp_pass;
            }
            await api.updateConfig(updates);
            showMessage("success", "Configurações SMTP salvas");
            fetchData();
        } catch {
            showMessage("error", "Erro ao salvar SMTP");
        } finally {
            setSaving(false);
        }
    };

    const handleAddEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newEmail) return;
        try {
            await api.addEmail(newEmail, newNome);
            setNewEmail("");
            setNewNome("");
            showMessage("success", "E-mail adicionado com sucesso");
            fetchData();
        } catch (err: unknown) {
            showMessage("error", err instanceof Error ? err.message : "Erro ao adicionar e-mail");
        }
    };

    const handleRemoveEmail = async (id: number) => {
        try {
            await api.removeEmail(id);
            showMessage("success", "E-mail removido");
            fetchData();
        } catch {
            showMessage("error", "Erro ao remover e-mail");
        }
    };

    const handleToggleEmail = async (id: number) => {
        try {
            await api.toggleEmail(id);
            fetchData();
        } catch {
            showMessage("error", "Erro ao alterar e-mail");
        }
    };

    const handleTestEmail = async () => {
        if (!testEmailAddr) return;
        setTestingEmail(true);
        try {
            await api.sendTestEmail(testEmailAddr);
            showMessage("success", `E-mail de teste enviado para ${testEmailAddr}`);
        } catch (err: unknown) {
            showMessage("error", err instanceof Error ? err.message : "Erro ao enviar e-mail de teste");
        } finally {
            setTestingEmail(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="w-12 h-12 border-4 border-blue-200 dark:border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="p-8 max-w-4xl mx-auto">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Configurações</h1>
                <p className="text-slate-400 dark:text-gray-500 text-sm mt-1">Gerencie o monitoramento, SMTP e e-mails</p>
            </div>

            {message && (
                <div className={`mb-6 p-4 rounded-xl text-sm animate-slide-up border flex items-center gap-2 ${message.type === "success"
                        ? "bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20 text-green-600 dark:text-green-400"
                        : "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400"
                    }`}>
                    <FontAwesomeIcon icon={message.type === "success" ? faCircleCheck : faCircleXmark} className="w-4 h-4" />
                    {message.text}
                </div>
            )}

            <Section title="Intervalo de Checagem" icon={faClock}>
                <div className="flex items-end gap-4">
                    <div className="flex-1">
                        <label className="text-xs text-slate-500 dark:text-gray-500 mb-2 block">Minutos entre cada checagem</label>
                        <input
                            type="number"
                            min="1"
                            max="1440"
                            value={editInterval}
                            onChange={(e) => setEditInterval(e.target.value)}
                            className="w-full px-4 py-3 bg-slate-50 dark:bg-gray-800/50 border border-slate-200 dark:border-gray-700 rounded-xl text-slate-800 dark:text-white text-sm focus:outline-none focus:border-blue-400 dark:focus:border-blue-500/50 transition-all"
                        />
                    </div>
                    <button
                        onClick={handleSaveInterval}
                        disabled={saving}
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium transition-all disabled:opacity-50 flex items-center gap-2"
                    >
                        <FontAwesomeIcon icon={faFloppyDisk} className="w-3.5 h-3.5" />
                        {saving ? "Salvando..." : "Salvar"}
                    </button>
                </div>
                <div className="mt-3 flex gap-2">
                    {[5, 10, 15, 30, 60].map((min) => (
                        <button
                            key={min}
                            onClick={() => setEditInterval(String(min))}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${editInterval === String(min)
                                    ? "bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20 text-blue-600 dark:text-blue-400"
                                    : "bg-slate-50 dark:bg-gray-800/30 border-slate-200 dark:border-gray-700/50 text-slate-500 dark:text-gray-500 hover:text-slate-700 dark:hover:text-gray-300"
                                }`}
                        >
                            {min} min
                        </button>
                    ))}
                </div>
            </Section>

            <Section title="Configurações SMTP" icon={faEnvelopeOpenText}>
                <div className="grid grid-cols-2 gap-4">
                    <InputField label="Host SMTP" value={editSmtp.smtp_host} onChange={(v) => setEditSmtp({ ...editSmtp, smtp_host: v })} placeholder="smtp.gmail.com" />
                    <InputField label="Porta" value={editSmtp.smtp_port} onChange={(v) => setEditSmtp({ ...editSmtp, smtp_port: v })} placeholder="587" />
                    <InputField label="Usuário" value={editSmtp.smtp_user} onChange={(v) => setEditSmtp({ ...editSmtp, smtp_user: v })} placeholder="seuemail@gmail.com" />
                    <InputField label="Senha" value={editSmtp.smtp_pass} onChange={(v) => setEditSmtp({ ...editSmtp, smtp_pass: v })} placeholder={config?.smtp_pass_masked || "••••••"} type="password" />
                    <div className="col-span-2">
                        <InputField label="E-mail Remetente (From)" value={editSmtp.smtp_from} onChange={(v) => setEditSmtp({ ...editSmtp, smtp_from: v })} placeholder="monitor-sne@suaempresa.com" />
                    </div>
                </div>
                <div className="flex items-center gap-3 mt-4">
                    <button
                        onClick={handleSaveSmtp}
                        disabled={saving}
                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium transition-all disabled:opacity-50 flex items-center gap-2"
                    >
                        <FontAwesomeIcon icon={faFloppyDisk} className="w-3.5 h-3.5" />
                        {saving ? "Salvando..." : "Salvar SMTP"}
                    </button>
                    <div className="flex-1" />
                    <input
                        type="email"
                        value={testEmailAddr}
                        onChange={(e) => setTestEmailAddr(e.target.value)}
                        placeholder="E-mail para teste"
                        className="px-4 py-2.5 bg-slate-50 dark:bg-gray-800/50 border border-slate-200 dark:border-gray-700 rounded-xl text-slate-800 dark:text-white text-sm focus:outline-none focus:border-blue-400 dark:focus:border-blue-500/50 transition-all w-64"
                    />
                    <button
                        onClick={handleTestEmail}
                        disabled={testingEmail || !testEmailAddr}
                        className="px-5 py-2.5 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 dark:hover:bg-gray-700 text-slate-700 dark:text-white rounded-xl text-sm font-medium transition-all disabled:opacity-50 border border-slate-200 dark:border-gray-700 flex items-center gap-2"
                    >
                        <FontAwesomeIcon icon={faPaperPlane} className="w-3.5 h-3.5" />
                        {testingEmail ? "Enviando..." : "Enviar Teste"}
                    </button>
                </div>
            </Section>

            <Section title="E-mails Inscritos" icon={faUsers}>
                <form onSubmit={handleAddEmail} className="flex gap-3 mb-5">
                    <input
                        type="text"
                        value={newNome}
                        onChange={(e) => setNewNome(e.target.value)}
                        placeholder="Nome (opcional)"
                        className="px-4 py-3 bg-slate-50 dark:bg-gray-800/50 border border-slate-200 dark:border-gray-700 rounded-xl text-slate-800 dark:text-white text-sm focus:outline-none focus:border-blue-400 dark:focus:border-blue-500/50 transition-all w-48"
                    />
                    <input
                        type="email"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="email@exemplo.com"
                        required
                        className="flex-1 px-4 py-3 bg-slate-50 dark:bg-gray-800/50 border border-slate-200 dark:border-gray-700 rounded-xl text-slate-800 dark:text-white text-sm focus:outline-none focus:border-blue-400 dark:focus:border-blue-500/50 transition-all"
                    />
                    <button
                        type="submit"
                        className="px-6 py-3 bg-green-600 hover:bg-green-500 text-white rounded-xl text-sm font-medium transition-all flex items-center gap-2"
                    >
                        <FontAwesomeIcon icon={faPlus} className="w-3.5 h-3.5" />
                        Adicionar
                    </button>
                </form>

                {emails.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 dark:text-gray-500 text-sm">
                        Nenhum e-mail inscrito. Adicione e-mails acima para receber alertas.
                    </div>
                ) : (
                    <div className="space-y-2">
                        {emails.map((email) => (
                            <div
                                key={email.id}
                                className={`flex items-center justify-between p-4 rounded-xl border transition-all ${email.ativo
                                        ? "bg-slate-50 dark:bg-gray-800/20 border-slate-200 dark:border-gray-800"
                                        : "bg-slate-50/50 dark:bg-gray-900/20 border-slate-100 dark:border-gray-800/50 opacity-50"
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => handleToggleEmail(email.id)}
                                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm transition-all ${email.ativo
                                                ? "bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-500/20"
                                                : "bg-slate-100 dark:bg-gray-800 text-slate-400 dark:text-gray-500 border border-slate-200 dark:border-gray-700"
                                            }`}
                                    >
                                        <FontAwesomeIcon icon={email.ativo ? faCheck : faMinus} className="w-3 h-3" />
                                    </button>
                                    <div>
                                        <p className="text-sm text-slate-800 dark:text-white">{email.email}</p>
                                        {email.nome && <p className="text-xs text-slate-400 dark:text-gray-500">{email.nome}</p>}
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleRemoveEmail(email.id)}
                                    className="px-3 py-1.5 text-xs text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-all border border-transparent hover:border-red-200 dark:hover:border-red-500/20 flex items-center gap-1.5"
                                >
                                    <FontAwesomeIcon icon={faTrash} className="w-3 h-3" />
                                    Remover
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </Section>
        </div>
    );
}

function Section({ title, icon, children }: { title: string; icon: IconDefinition; children: React.ReactNode }) {
    return (
        <div className="mb-8 bg-white dark:bg-gray-900/30 border border-slate-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm dark:shadow-none">
            <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-5 flex items-center gap-2.5">
                <FontAwesomeIcon icon={icon} className="w-4 h-4 text-blue-500 dark:text-blue-400" />
                {title}
            </h2>
            {children}
        </div>
    );
}

function InputField({
    label,
    value,
    onChange,
    placeholder,
    type = "text",
}: {
    label: string;
    value: string;
    onChange: (val: string) => void;
    placeholder?: string;
    type?: string;
}) {
    return (
        <div>
            <label className="text-xs text-slate-500 dark:text-gray-500 mb-2 block">{label}</label>
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-gray-800/50 border border-slate-200 dark:border-gray-700 rounded-xl text-slate-800 dark:text-white text-sm focus:outline-none focus:border-blue-400 dark:focus:border-blue-500/50 transition-all"
            />
        </div>
    );
}
