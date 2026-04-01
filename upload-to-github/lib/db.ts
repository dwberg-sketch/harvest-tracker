import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const dbPath = process.env.DATABASE_PATH || './data/harvest.db'
const resolvedPath = path.resolve(dbPath)

// Ensure the directory exists
const dir = path.dirname(resolvedPath)
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true })
}

const db = new Database(resolvedPath)

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL')
// Enable foreign key support for CASCADE deletes
db.pragma('foreign_keys = ON')

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS seasons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS loads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    season_id INTEGER NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
    trailer_number TEXT NOT NULL,
    company TEXT NOT NULL,
    notes TEXT,
    logged_at TEXT DEFAULT (datetime('now')),
    created_at TEXT DEFAULT (datetime('now'))
  );
`)

// Seed default season if none exist
const seasonCount = (db.prepare('SELECT COUNT(*) as count FROM seasons').get() as { count: number }).count
if (seasonCount === 0) {
  db.prepare("INSERT INTO seasons (name) VALUES ('Harvest 2025')").run()
}

export default db
