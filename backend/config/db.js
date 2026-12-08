/**
 * Database configuration
 * -----------------------
 * Uses better-sqlite3 for a zero-config, file-based relational database.
 * (SQLite is explicitly acceptable for development; swap the driver for
 *  mysql2 in production by following the notes in README.md.)
 */
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, '..', 'database', 'social_media.sqlite3');
const SCHEMA_PATH = path.join(__dirname, '..', 'database', 'schema.sql');

const db = new Database(DB_PATH);

// Enforce referential integrity
db.pragma('foreign_keys = ON');

// Apply schema on startup (idempotent - uses CREATE TABLE IF NOT EXISTS)
const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
db.exec(schema);

console.log(`✅ Connected to SQLite database at ${DB_PATH}`);

module.exports = db;
