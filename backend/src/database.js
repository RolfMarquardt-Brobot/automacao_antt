const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'monitor-sne.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initTables();
  }
  return db;
}

function initTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS adesoes (
      orgao TEXT PRIMARY KEY,
      descricao TEXT NOT NULL,
      uf TEXT,
      grupo TEXT,
      status_adesao TEXT,
      data_adesao TEXT,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS historico_mudancas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      orgao TEXT NOT NULL,
      descricao_orgao TEXT,
      campo_alterado TEXT NOT NULL,
      valor_anterior TEXT,
      valor_novo TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS emails_inscritos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      nome TEXT,
      ativo INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS configuracoes (
      chave TEXT PRIMARY KEY,
      valor TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS check_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      status TEXT NOT NULL,
      total_orgaos INTEGER,
      mudancas_detectadas INTEGER DEFAULT 0,
      erro TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  // Default configs
  const insertConfig = db.prepare('INSERT OR IGNORE INTO configuracoes (chave, valor) VALUES (?, ?)');
  insertConfig.run('check_interval_minutes', process.env.CHECK_INTERVAL_MINUTES || '15');
  insertConfig.run('smtp_host', process.env.SMTP_HOST || '');
  insertConfig.run('smtp_port', process.env.SMTP_PORT || '587');
  insertConfig.run('smtp_user', process.env.SMTP_USER || '');
  insertConfig.run('smtp_pass', process.env.SMTP_PASS || '');
  insertConfig.run('smtp_from', process.env.SMTP_FROM || '');
}

// ---- Adesoes ----
function getAllAdesoes() {
  return getDb().prepare('SELECT * FROM adesoes ORDER BY descricao').all();
}

function upsertAdesao(adesao) {
  return getDb().prepare(`
    INSERT INTO adesoes (orgao, descricao, uf, grupo, status_adesao, data_adesao, updated_at)
    VALUES (@orgao, @descricao, @uf, @grupo, @status_adesao, @data_adesao, datetime('now'))
    ON CONFLICT(orgao) DO UPDATE SET
      descricao = @descricao,
      uf = @uf,
      grupo = @grupo,
      status_adesao = @status_adesao,
      data_adesao = @data_adesao,
      updated_at = datetime('now')
  `).run(adesao);
}

// ---- Histórico ----
function addHistorico(entry) {
  return getDb().prepare(`
    INSERT INTO historico_mudancas (orgao, descricao_orgao, campo_alterado, valor_anterior, valor_novo)
    VALUES (@orgao, @descricao_orgao, @campo_alterado, @valor_anterior, @valor_novo)
  `).run(entry);
}

function getHistorico(limit = 100, offset = 0) {
  return getDb().prepare('SELECT * FROM historico_mudancas ORDER BY created_at DESC LIMIT ? OFFSET ?').all(limit, offset);
}

function getHistoricoCount() {
  return getDb().prepare('SELECT COUNT(*) as total FROM historico_mudancas').get().total;
}

// ---- Emails ----
function getAllEmails() {
  return getDb().prepare('SELECT * FROM emails_inscritos ORDER BY created_at DESC').all();
}

function getActiveEmails() {
  return getDb().prepare('SELECT * FROM emails_inscritos WHERE ativo = 1').all();
}

function addEmail(email, nome) {
  return getDb().prepare('INSERT INTO emails_inscritos (email, nome) VALUES (?, ?)').run(email, nome || null);
}

function removeEmail(id) {
  return getDb().prepare('DELETE FROM emails_inscritos WHERE id = ?').run(id);
}

function toggleEmail(id) {
  return getDb().prepare('UPDATE emails_inscritos SET ativo = CASE WHEN ativo = 1 THEN 0 ELSE 1 END WHERE id = ?').run(id);
}

// ---- Configurações ----
function getConfig(chave) {
  const row = getDb().prepare('SELECT valor FROM configuracoes WHERE chave = ?').get(chave);
  return row ? row.valor : null;
}

function getAllConfig() {
  const rows = getDb().prepare('SELECT * FROM configuracoes').all();
  const config = {};
  for (const row of rows) {
    config[row.chave] = row.valor;
  }
  return config;
}

function setConfig(chave, valor) {
  return getDb().prepare('INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES (?, ?)').run(chave, valor);
}

// ---- Check Log ----
function addCheckLog(entry) {
  return getDb().prepare(`
    INSERT INTO check_log (status, total_orgaos, mudancas_detectadas, erro)
    VALUES (@status, @total_orgaos, @mudancas_detectadas, @erro)
  `).run(entry);
}

function getLastCheck() {
  return getDb().prepare('SELECT * FROM check_log ORDER BY created_at DESC LIMIT 1').get();
}

function getCheckLogs(limit = 20) {
  return getDb().prepare('SELECT * FROM check_log ORDER BY created_at DESC LIMIT ?').all(limit);
}

module.exports = {
  getDb,
  getAllAdesoes,
  upsertAdesao,
  addHistorico,
  getHistorico,
  getHistoricoCount,
  getAllEmails,
  getActiveEmails,
  addEmail,
  removeEmail,
  toggleEmail,
  getConfig,
  getAllConfig,
  setConfig,
  addCheckLog,
  getLastCheck,
  getCheckLogs,
};
