// config/database.js
// SQLite 연결 설정

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

// SQLite 데이터베이스 파일 경로
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'order_management.db');

// SQLite 연결 생성
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('❌ SQLite 연결 실패:', err.message);
  } else {
    console.log('✅ SQLite 연결 성공:', DB_PATH);
    // Foreign key 활성화
    db.run('PRAGMA foreign_keys = ON');
  }
});

// Promise 래퍼 함수들 (MySQL2와 호환성 유지)
const pool = {
  // SELECT 쿼리
  execute: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          // MySQL2와 동일한 형식으로 반환 [rows, fields]
          resolve([rows, null]);
        }
      });
    });
  },

  // INSERT/UPDATE/DELETE 쿼리
  run: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          // MySQL2와 동일한 형식으로 반환
          resolve([{ 
            insertId: this.lastID,
            affectedRows: this.changes 
          }]);
        }
      });
    });
  },

  // 트랜잭션 시작
  getConnection: async () => {
    return {
      execute: pool.execute,
      beginTransaction: () => Promise.resolve(db.run('BEGIN TRANSACTION')),
      commit: () => Promise.resolve(db.run('COMMIT')),
      rollback: () => Promise.resolve(db.run('ROLLBACK')),
      release: () => Promise.resolve()
    };
  }
};

// 연결 테스트
async function testConnection() {
  try {
    await pool.execute('SELECT 1');
    console.log('✅ SQLite 데이터베이스 테스트 성공');
    return true;
  } catch (error) {
    console.error('❌ SQLite 테스트 실패:', error.message);
    return false;
  }
}

// 데이터베이스 초기화 함수
async function initializeDatabase() {
  const fs = require('fs');
  const schemaPath = path.join(__dirname, '..', '..', 'database', 'schema-sqlite.sql');
  
  try {
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, 'utf8');
      const statements = schema.split(';').filter(stmt => stmt.trim());
      
      for (const statement of statements) {
        if (statement.trim()) {
          await new Promise((resolve, reject) => {
            db.run(statement, (err) => {
              if (err) reject(err);
              else resolve();
            });
          });
        }
      }
      console.log('✅ 데이터베이스 스키마 초기화 완료');
    }
  } catch (error) {
    console.log('ℹ️ 스키마 파일 없음 또는 이미 초기화됨');
  }
}

module.exports = { pool, testConnection, initializeDatabase, db };
