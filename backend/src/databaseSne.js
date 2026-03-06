const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'monitor-sne-orgaos.db');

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
    CREATE TABLE IF NOT EXISTS adesoes_sne (
      codigo TEXT PRIMARY KEY,
      descricao TEXT NOT NULL,
      uf TEXT,
      grupo TEXT,
      status_adesao TEXT,
      data_adesao TEXT,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS historico_mudancas_sne (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo TEXT NOT NULL,
      descricao_orgao TEXT,
      campo_alterado TEXT NOT NULL,
      valor_anterior TEXT,
      valor_novo TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS check_log_sne (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      status TEXT NOT NULL,
      total_orgaos INTEGER,
      mudancas_detectadas INTEGER DEFAULT 0,
      erro TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
}

// ---- Adesoes SNE ----
function getAllAdesoesSne() {
  return getDb().prepare('SELECT * FROM adesoes_sne ORDER BY descricao').all();
}

function upsertAdesaoSne(adesao) {
  return getDb().prepare(`
    INSERT INTO adesoes_sne (codigo, descricao, uf, grupo, status_adesao, data_adesao, updated_at)
    VALUES (@codigo, @descricao, @uf, @grupo, @status_adesao, @data_adesao, datetime('now'))
    ON CONFLICT(codigo) DO UPDATE SET
      descricao = @descricao,
      uf = @uf,
      grupo = @grupo,
      status_adesao = @status_adesao,
      data_adesao = @data_adesao,
      updated_at = datetime('now')
  `).run(adesao);
}

// ---- Histórico SNE ----
function addHistoricoSne(entry) {
  return getDb().prepare(`
    INSERT INTO historico_mudancas_sne (codigo, descricao_orgao, campo_alterado, valor_anterior, valor_novo)
    VALUES (@codigo, @descricao_orgao, @campo_alterado, @valor_anterior, @valor_novo)
  `).run(entry);
}

function getHistoricoSne(limit = 100, offset = 0) {
  return getDb().prepare('SELECT * FROM historico_mudancas_sne ORDER BY created_at DESC LIMIT ? OFFSET ?').all(limit, offset);
}

function getHistoricoSneCount() {
  return getDb().prepare('SELECT COUNT(*) as total FROM historico_mudancas_sne').get().total;
}

// ---- Check Log SNE ----
function addCheckLogSne(entry) {
  return getDb().prepare(`
    INSERT INTO check_log_sne (status, total_orgaos, mudancas_detectadas, erro)
    VALUES (@status, @total_orgaos, @mudancas_detectadas, @erro)
  `).run(entry);
}

function getLastCheckSne() {
  return getDb().prepare('SELECT * FROM check_log_sne ORDER BY created_at DESC LIMIT 1').get();
}

function getCheckLogsSne(limit = 20) {
  return getDb().prepare('SELECT * FROM check_log_sne ORDER BY created_at DESC LIMIT ?').all(limit);
}

module.exports = {
  getDb,
  getAllAdesoesSne,
  upsertAdesaoSne,
  addHistoricoSne,
  getHistoricoSne,
  getHistoricoSneCount,
  addCheckLogSne,
  getLastCheckSne,
  getCheckLogsSne,
};
