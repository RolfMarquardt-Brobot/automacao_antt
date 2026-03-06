const axios = require('axios');
const dbSne = require('./databaseSne');

const API_URL = 'https://portalservicos.senatran.serpro.gov.br/portalservicos-ws/orgaos?adesaoSne=1';

const HEADERS = {
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
    'Referer': 'https://portalservicos.senatran.serpro.gov.br/',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 OPR/127.0.0.0',
};

async function fetchAdesoesSne() {
    const response = await axios.get(API_URL, { headers: HEADERS, timeout: 30000 });
    return response.data;
}

function normalizeAdesaoSne(raw) {
    return {
        codigo: String(raw.codigo),
        descricao: raw.descricao,
        uf: raw.uf || null,
        grupo: raw.grupo,
        status_adesao: raw.statusAdesaoSne,
        data_adesao: raw.dataAdesaoSne,
    };
}

async function runCheckSne() {
    console.log(`[MonitorSNE] Iniciando checagem em ${new Date().toISOString()}...`);

    try {
        const rawData = await fetchAdesoesSne();
        const newData = rawData.map(normalizeAdesaoSne);
        const currentData = dbSne.getAllAdesoesSne();

        // Create lookup map of current data
        const currentMap = {};
        for (const item of currentData) {
            currentMap[item.codigo] = item;
        }

        const mudancas = [];

        // Check for changes and new entries
        for (const newItem of newData) {
            const existing = currentMap[newItem.codigo];

            if (!existing) {
                // New org added
                mudancas.push({
                    codigo: newItem.codigo,
                    descricao_orgao: newItem.descricao,
                    campo_alterado: 'novo_orgao',
                    valor_anterior: null,
                    valor_novo: `${newItem.descricao} (${newItem.status_adesao})`,
                });
            } else {
                // Check each field for changes
                if (existing.status_adesao !== newItem.status_adesao) {
                    mudancas.push({
                        codigo: newItem.codigo,
                        descricao_orgao: newItem.descricao,
                        campo_alterado: 'status_adesao',
                        valor_anterior: existing.status_adesao,
                        valor_novo: newItem.status_adesao,
                    });
                }
                if (existing.data_adesao !== newItem.data_adesao) {
                    mudancas.push({
                        codigo: newItem.codigo,
                        descricao_orgao: newItem.descricao,
                        campo_alterado: 'data_adesao',
                        valor_anterior: existing.data_adesao,
                        valor_novo: newItem.data_adesao,
                    });
                }
                if (existing.descricao !== newItem.descricao) {
                    mudancas.push({
                        codigo: newItem.codigo,
                        descricao_orgao: newItem.descricao,
                        campo_alterado: 'descricao',
                        valor_anterior: existing.descricao,
                        valor_novo: newItem.descricao,
                    });
                }
            }

            // Remove from map to track remaining (removed orgs)
            delete currentMap[newItem.codigo];
        }

        // Check for removed orgs
        for (const removedCodigo of Object.keys(currentMap)) {
            const removed = currentMap[removedCodigo];
            mudancas.push({
                codigo: removed.codigo,
                descricao_orgao: removed.descricao,
                campo_alterado: 'orgao_removido',
                valor_anterior: `${removed.descricao} (${removed.status_adesao})`,
                valor_novo: null,
            });
        }

        // Save changes to history
        for (const mudanca of mudancas) {
            dbSne.addHistoricoSne(mudanca);
        }

        // Update snapshot
        for (const item of newData) {
            dbSne.upsertAdesaoSne(item);
        }

        // Log check
        dbSne.addCheckLogSne({
            status: 'success',
            total_orgaos: newData.length,
            mudancas_detectadas: mudancas.length,
            erro: null,
        });

        console.log(`[MonitorSNE] Checagem concluída: ${newData.length} órgãos, ${mudancas.length} mudança(s).`);

        return { success: true, total: newData.length, mudancas: mudancas.length };
    } catch (error) {
        console.error('[MonitorSNE] Erro na checagem:', error.message);
        dbSne.addCheckLogSne({
            status: 'error',
            total_orgaos: 0,
            mudancas_detectadas: 0,
            erro: error.message,
        });
        return { success: false, error: error.message };
    }
}

module.exports = { runCheckSne };
