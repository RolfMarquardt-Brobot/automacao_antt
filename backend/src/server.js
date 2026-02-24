require('dotenv').config();

const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const db = require('./database');
const { runCheck } = require('./monitor');
const apiRoutes = require('./routes/api');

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

// ===================== START =====================

app.listen(PORT, async () => {
    console.log(`\n🚀 Monitor SNE Backend rodando na porta ${PORT}`);
    console.log(`📡 API: http://localhost:${PORT}/api`);

    // Initialize database
    db.getDb();
    console.log('💾 Banco de dados inicializado.');

    // Schedule cron
    scheduleCron();

    // Run initial check if database is empty
    const adesoes = db.getAllAdesoes();
    if (adesoes.length === 0) {
        console.log('[Monitor] Banco vazio, executando checagem inicial...');
        await runCheck();
    }
});
