const express = require('express');
const dbSne = require('../databaseSne');
const { runCheckSne } = require('../monitorSne');

const router = express.Router();

// ===================== ADESÕES SNE =====================

router.get('/adesoes', (req, res) => {
    try {
        const adesoes = dbSne.getAllAdesoesSne();
        res.json(adesoes);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ===================== HISTÓRICO SNE =====================

router.get('/historico', (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;
        const historico = dbSne.getHistoricoSne(limit, offset);
        const total = dbSne.getHistoricoSneCount();
        res.json({ data: historico, total, limit, offset });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ===================== CHECK MANUAL SNE =====================

router.post('/check-now', async (req, res) => {
    try {
        const result = await runCheckSne();
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ===================== STATUS SNE =====================

router.get('/status', (req, res) => {
    try {
        const lastCheck = dbSne.getLastCheckSne();
        const totalAdesoes = dbSne.getAllAdesoesSne().length;
        const recentLogs = dbSne.getCheckLogsSne(10);

        res.json({
            last_check: lastCheck || null,
            total_adesoes: totalAdesoes,
            recent_logs: recentLogs,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
