const axios = require('axios');
const db = require('./database');
const { sendChangesEmail } = require('./mailer');

const API_URL = 'https://portalservicos.senatran.serpro.gov.br/portalservicos-ws/adesao-ri?situacao=1';

const HEADERS = {
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Referer': 'https://portalservicos.senatran.serpro.gov.br/',
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36',
};

async function fetchAdesoes() {
    const response = await axios.get(API_URL, { headers: HEADERS, timeout: 30000 });
    return response.data;
}

function normalizeAdesao(raw) {
    return {
        orgao: raw.orgao,
        descricao: raw.descricao,
        uf: raw.uf || null,
        grupo: raw.grupo,
        status_adesao: raw.statusAdesaoRealInfrator,
        data_adesao: raw.dataAdesaoRealInfrator,
    };
}

async function runCheck() {
    console.log(`[Monitor] Iniciando checagem em ${new Date().toISOString()}...`);

    try {
        const rawData = await fetchAdesoes();
        const newData = rawData.map(normalizeAdesao);
        const currentData = db.getAllAdesoes();

        // Create lookup map of current data
        const currentMap = {};
        for (const item of currentData) {
            currentMap[item.orgao] = item;
        }

        const mudancas = [];

        // Check for changes and new entries
        for (const newItem of newData) {
            const existing = currentMap[newItem.orgao];

            if (!existing) {
                // New org added
                mudancas.push({
                    orgao: newItem.orgao,
                    descricao_orgao: newItem.descricao,
                    campo_alterado: 'novo_orgao',
                    valor_anterior: null,
                    valor_novo: `${newItem.descricao} (${newItem.status_adesao})`,
                });
            } else {
                // Check each field for changes
                if (existing.status_adesao !== newItem.status_adesao) {
                    mudancas.push({
                        orgao: newItem.orgao,
                        descricao_orgao: newItem.descricao,
                        campo_alterado: 'status_adesao',
                        valor_anterior: existing.status_adesao,
                        valor_novo: newItem.status_adesao,
                    });
                }
                if (existing.data_adesao !== newItem.data_adesao) {
                    mudancas.push({
                        orgao: newItem.orgao,
                        descricao_orgao: newItem.descricao,
                        campo_alterado: 'data_adesao',
                        valor_anterior: existing.data_adesao,
                        valor_novo: newItem.data_adesao,
                    });
                }
                if (existing.descricao !== newItem.descricao) {
                    mudancas.push({
                        orgao: newItem.orgao,
                        descricao_orgao: newItem.descricao,
                        campo_alterado: 'descricao',
                        valor_anterior: existing.descricao,
                        valor_novo: newItem.descricao,
                    });
                }
            }

            // Remove from map to track remaining (removed orgs)
            delete currentMap[newItem.orgao];
        }

        // Check for removed orgs
        for (const removedOrgao of Object.keys(currentMap)) {
            const removed = currentMap[removedOrgao];
            mudancas.push({
                orgao: removed.orgao,
                descricao_orgao: removed.descricao,
                campo_alterado: 'orgao_removido',
                valor_anterior: `${removed.descricao} (${removed.status_adesao})`,
                valor_novo: null,
            });
        }

        // Save changes to history
        for (const mudanca of mudancas) {
            db.addHistorico(mudanca);
        }

        // Update snapshot
        for (const item of newData) {
            db.upsertAdesao(item);
        }

        // Log check
        db.addCheckLog({
            status: 'success',
            total_orgaos: newData.length,
            mudancas_detectadas: mudancas.length,
            erro: null,
        });

        console.log(`[Monitor] Checagem concluída: ${newData.length} órgãos, ${mudancas.length} mudança(s).`);

        // Send emails if changes detected
        if (mudancas.length > 0) {
            console.log(`[Monitor] ${mudancas.length} mudança(s) detectada(s), enviando e-mails...`);
            await sendChangesEmail(mudancas);
        }

        return { success: true, total: newData.length, mudancas: mudancas.length };
    } catch (error) {
        console.error('[Monitor] Erro na checagem:', error.message);
        db.addCheckLog({
            status: 'error',
            total_orgaos: 0,
            mudancas_detectadas: 0,
            erro: error.message,
        });
        return { success: false, error: error.message };
    }
}

module.exports = { runCheck };
