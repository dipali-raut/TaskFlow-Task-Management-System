
const Database = require("better-sqlite3");
const path = require("path");

// Connect to SQLite database
const db = new Database(
    path.join(__dirname, "taskflow.db")
);

// Users table
db.prepare(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'Team Member',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`).run();

// Projects table
db.prepare(`
    CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        manager TEXT NOT NULL,
        deadline TEXT NOT NULL,
        status TEXT NOT NULL
    )
`).run();

// Tasks table
db.prepare(`
    CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        project TEXT NOT NULL,
        assignedTo TEXT NOT NULL,
        deadline TEXT NOT NULL,
        status TEXT NOT NULL
    )
`).run();

// Team Members table
db.prepare(`
    CREATE TABLE IF NOT EXISTS team (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL
    )
`).run();

console.log("TaskFlow database connected successfully!");

module.exports = db;
