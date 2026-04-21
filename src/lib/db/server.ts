import Database from 'better-sqlite3';
import { Memo } from './local';

const db = new Database('snap-memo.db');

// 初始化数据库表
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    name TEXT,
    createdAt INTEGER
  );
  
  CREATE TABLE IF NOT EXISTS memos (
    id TEXT PRIMARY KEY,
    userId TEXT,
    content TEXT,
    title TEXT,
    tags TEXT,
    pinned INTEGER,
    createdAt INTEGER,
    updatedAt INTEGER,
    syncVersion INTEGER,
    FOREIGN KEY (userId) REFERENCES users(id)
  );
`);

// 数据库操作函数
export const serverDB = {
  // 用户操作
  createUser: (id: string, email: string, name: string) => {
    const stmt = db.prepare('INSERT OR IGNORE INTO users (id, email, name, createdAt) VALUES (?, ?, ?, ?)');
    stmt.run(id, email, name, Date.now());
  },
  
  // 备忘录操作
  getMemosByUserId: (userId: string): Memo[] => {
    const stmt = db.prepare('SELECT * FROM memos WHERE userId = ? ORDER BY pinned DESC, updatedAt DESC');
    return stmt.all(userId).map(row => ({
      ...row,
      tags: JSON.parse(row.tags || '[]'),
      pinned: Boolean(row.pinned)
    }));
  },
  
  upsertMemo: (memo: Omit<Memo, 'synced'>, userId: string) => {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO memos 
      (id, userId, content, title, tags, pinned, createdAt, updatedAt, syncVersion)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      memo.id,
      userId,
      memo.content,
      memo.title,
      JSON.stringify(memo.tags),
      memo.pinned ? 1 : 0,
      memo.createdAt,
      memo.updatedAt,
      memo.syncVersion
    );
  },
  
  deleteMemo: (id: string, userId: string) => {
    const stmt = db.prepare('DELETE FROM memos WHERE id = ? AND userId = ?');
    stmt.run(id, userId);
  },
  
  getMemoById: (id: string, userId: string): Memo | null => {
    const stmt = db.prepare('SELECT * FROM memos WHERE id = ? AND userId = ?');
    const row = stmt.get(id, userId);
    if (!row) return null;
    return {
      ...row,
      tags: JSON.parse(row.tags || '[]'),
      pinned: Boolean(row.pinned)
    };
  }
};

export default db;