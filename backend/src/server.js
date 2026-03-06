require('dotenv').config();

const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const db = require('./database');
const { runCheck } = require('./monitor');
const apiRoutes = require('./routes/api');
const dbSne = require('./databaseSne');
const { runCheckSne } = require('./monitorSne');
const apiSneRoutes = require('./routes/apiSne');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
    origin: process.env.FRONTEND_URL || '*',
    credentials: true,
}));
app.use(express.json());

// Routes
app.use('/api', apiRoutes);
app.use('/api/sne', apiSneRoutes);

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ===================== CRON SCHEDULING =====================

let currentCronJob = null;

function scheduleCron() {
    const interval = parseInt(db.getConfig('check_interval_minutes')) || 15;

    if (currentCronJob) {
        currentCronJob.stop();
        currentCronJob = null;
    }

    // node-cron: run every N minutes
    const cronExpression = `*/${interval} * * * *`;

    currentCronJob = cron.schedule(cronExpression, async () => {
        console.log(`[Cron] Executando checagem agendada (a cada ${interval} min)...`);
        await runCheck();
    });

    console.log(`[Cron] Agendado para rodar a cada ${interval} minuto(s).`);
}

function rescheduleCron() {
    console.log('[Cron] Reagendando...');
    scheduleCron();
}

// Export for use in routes
module.exports.rescheduleCron = rescheduleCron;

// ===================== CRON SCHEDULING SNE =====================

let currentCronJobSne = null;

function scheduleCronSne() {
    const interval = parseInt(db.getConfig('check_interval_minutes')) || 15;

    if (currentCronJobSne) {
        currentCronJobSne.stop();
        currentCronJobSne = null;
    }

    const cronExpression = `*/${interval} * * * *`;

    currentCronJobSne = cron.schedule(cronExpression, async () => {
        console.log(`[CronSNE] Executando checagem SNE agendada (a cada ${interval} min)...`);
        await runCheckSne();
    });

    console.log(`[CronSNE] Agendado para rodar a cada ${interval} minuto(s).`);
}

// ===================== START =====================

app.listen(PORT, async () => {
    console.log(`\n🚀 Monitor SNE Backend rodando na porta ${PORT}`);
    console.log(`📡 API: http://localhost:${PORT}/api`);

    // Initialize databases
    db.getDb();
    dbSne.getDb();
    console.log('💾 Bancos de dados inicializados.');

    // Schedule crons
    scheduleCron();
    scheduleCronSne();

    // Run initial check if database is empty
    const adesoes = db.getAllAdesoes();
    if (adesoes.length === 0) {
        console.log('[Monitor] Banco vazio, executando checagem inicial...');
        await runCheck();
    }

    const adesoesSne = dbSne.getAllAdesoesSne();
    if (adesoesSne.length === 0) {
        console.log('[MonitorSNE] Banco vazio, executando checagem inicial SNE...');
        await runCheckSne();
    }
});
