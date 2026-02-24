const express = require('express');
const db = require('../database');
const { runCheck } = require('../monitor');
const { sendTestEmail } = require('../mailer');

const router = express.Router();

// ===================== ADESÕES =====================

router.get('/adesoes', (req, res) => {
    try {
        const adesoes = db.getAllAdesoes();
        res.json(adesoes);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ===================== HISTÓRICO =====================

router.get('/historico', (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;
        const historico = db.getHistorico(limit, offset);
        const total = db.getHistoricoCount();
        res.json({ data: historico, total, limit, offset });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ===================== CHECK MANUAL =====================

router.post('/check-now', async (req, res) => {
    try {
        const result = await runCheck();
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ===================== STATUS =====================

router.get('/status', (req, res) => {
    try {
        const lastCheck = db.getLastCheck();
        const interval = db.getConfig('check_interval_minutes');
        const totalAdesoes = db.getAllAdesoes().length;
        const totalEmails = db.getActiveEmails().length;
        const recentLogs = db.getCheckLogs(10);

        let nextCheck = null;
        if (lastCheck && lastCheck.created_at) {
            const lastTime = new Date(lastCheck.created_at + 'Z');
            nextCheck = new Date(lastTime.getTime() + parseInt(interval) * 60 * 1000).toISOString();
        }

        res.json({
            last_check: lastCheck,
            next_check: nextCheck,
            interval_minutes: parseInt(interval),
            total_adesoes: totalAdesoes,
            total_emails_inscritos: totalEmails,
            recent_logs: recentLogs,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ===================== E-MAILS =====================

router.get('/emails', (req, res) => {
    try {
        const emails = db.getAllEmails();
        res.json(emails);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/emails', (req, res) => {
    try {
        const { email, nome } = req.body;
        if (!email) return res.status(400).json({ error: 'E-mail é obrigatório' });
        db.addEmail(email, nome);
        res.json({ success: true });
    } catch (error) {
        if (error.message.includes('UNIQUE')) {
            return res.status(409).json({ error: 'E-mail já cadastrado' });
        }
        res.status(500).json({ error: error.message });
    }
});

router.delete('/emails/:id', (req, res) => {
    try {
        db.removeEmail(req.params.id);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.patch('/emails/:id/toggle', (req, res) => {
    try {
        db.toggleEmail(req.params.id);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ===================== CONFIGURAÇÕES =====================

router.get('/config', (req, res) => {
    try {
        const config = db.getAllConfig();
        // Mask SMTP password
        if (config.smtp_pass) {
            config.smtp_pass_masked = config.smtp_pass.substring(0, 3) + '***';
        }
        res.json(config);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.put('/config', (req, res) => {
    try {
        const allowedKeys = ['check_interval_minutes', 'smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from'];
        const updates = req.body;

        for (const [key, value] of Object.entries(updates)) {
            if (allowedKeys.includes(key)) {
                db.setConfig(key, value);
            }
        }

        // Notify server to reschedule cron if interval changed
        if (updates.check_interval_minutes) {
            const { rescheduleCron } = require('../server');
            if (typeof rescheduleCron === 'function') {
                rescheduleCron();
            }
        }

        res.json({ success: true, config: db.getAllConfig() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ===================== TEST EMAIL =====================

router.post('/test-email', async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ error: 'E-mail é obrigatório' });
        await sendTestEmail(email);
        res.json({ success: true, message: `E-mail de teste enviado para ${email}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
