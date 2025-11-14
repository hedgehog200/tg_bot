// db.js
const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// Создаём папку для бэкапов
const backupDir = path.join(__dirname, 'backups');
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

const db = new Database('bot.db');

// Таблица пользователей
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT,
    first_name TEXT,
    last_name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Таблица отзывов
db.exec(`
  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    message TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`);

// Сохранить пользователя
function saveUser(user) {
  if (!user || !user.id) return;
  
  const { id, username, first_name, last_name } = user;
  db.prepare(`
    INSERT OR REPLACE INTO users (id, username, first_name, last_name)
    VALUES (?, ?, ?, ?)
  `).run(id, username || null, first_name || null, last_name || null);
}

// Сохранить отзыв
function saveFeedback(userId, message) {
  if (!userId || !message) return;
  db.prepare('INSERT INTO feedback (user_id, message) VALUES (?, ?)').run(userId, message);
}

// Получить информацию о пользователе
function getUserInfo(userId) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
}

// Общее количество пользователей
function getTotalUsers() {
  return db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
}

// Последние 10 пользователей
function getRecentUsers(limit = 10) {
  return db.prepare(`
    SELECT id, username, first_name, last_name, created_at
    FROM users
    ORDER BY created_at DESC
    LIMIT ?
  `).all(limit);
}

// Последние 10 отзывов
function getRecentFeedback(limit = 10) {
  return db.prepare(`
    SELECT f.message, u.first_name, u.username, f.created_at
    FROM feedback f
    JOIN users u ON f.user_id = u.id
    ORDER BY f.created_at DESC
    LIMIT ?
  `).all(limit);
}

// Все ID пользователей
function getAllUserIds() {
  return db.prepare('SELECT id FROM users').all().map(row => row.id);
}

// Экспорт пользователей в CSV
function exportUsersToCSV() {
  const rows = db.prepare('SELECT id, username, first_name, last_name, created_at FROM users').all();
  const headers = ['ID', 'Username', 'First Name', 'Last Name', 'Created At'];
  const csvContent = [
    headers.join(','),
    ...rows.map(row => 
      `"${row.id}","${row.username || ''}","${row.first_name || ''}","${row.last_name || ''}","${row.created_at}"`
    )
  ].join('\n');
  return csvContent;
}

// Бэкап базы
function backupDatabase() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupDir, `bot-backup-${timestamp}.db`);
  fs.copyFileSync('bot.db', backupPath);
  console.log(`💾 Бэкап сохранён: ${backupPath}`);
  return backupPath;
}

module.exports = {
  saveUser,
  saveFeedback,
  getUserInfo,
  getTotalUsers,
  getRecentUsers,
  getRecentFeedback,
  getAllUserIds,
  exportUsersToCSV,
  backupDatabase
};