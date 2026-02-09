// server.js
// ========================================
// Order Management System - Main Server
// Vibe Coding 기반 주문관리 시스템
// ========================================

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { testConnection, initializeDatabase } = require('./config/database');
const notificationService = require('./services/notificationService');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ========================================
// 미들웨어 설정
// ========================================
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 정적 파일 제공 (프론트엔드)
app.use(express.static('public'));

// 요청 로깅
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// ========================================
// API 라우트 등록
// ========================================
const ordersRouter = require('./routes/orders');
app.use('/api/orders', ordersRouter);

// 기본 라우트
app.get('/', (req, res) => {
  res.json({
    message: 'Order Management System API',
    version: '1.0.0',
    vibeCoding: true,
    endpoints: {
      orders: '/api/orders',
      health: '/health'
    }
  });
});

// 헬스 체크
app.get('/health', async (req, res) => {
  const dbConnected = await testConnection();
  res.json({
    status: 'ok',
    database: dbConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

// ========================================
// 404 핸들러
// ========================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API 엔드포인트를 찾을 수 없습니다'
  });
});

// ========================================
// 에러 핸들러
// ========================================
app.use((err, req, res, next) => {
  console.error('서버 오류:', err);
  res.status(500).json({
    success: false,
    message: '서버 내부 오류',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// ========================================
// 서버 시작
// ========================================
async function startServer() {
  try {
    // DB 연결 확인
    const dbConnected = await testConnection();
    if (!dbConnected) {
      console.error('❌ 데이터베이스 연결 실패. 서버를 시작할 수 없습니다.');
      process.exit(1);
    }

    // 데이터베이스 초기화 (스키마 + 샘플 데이터)
    await initializeDatabase();

    // 서버 시작
    app.listen(PORT, () => {
      console.log(`
╔═══════════════════════════════════════════════════════╗
║  🚀 Order Management System (Vibe Coding)            ║
║                                                       ║
║  서버 주소: http://localhost:${PORT}                    ║
║  환경: ${process.env.NODE_ENV || 'development'}                              ║
║  데이터베이스: ✅ SQLite 연결됨                        ║
║                                                       ║
║  API 문서: http://localhost:${PORT}/                    ║
╚═══════════════════════════════════════════════════════╝
      `);
    });

    // 알림 큐 처리 (1분마다)
    setInterval(async () => {
      await notificationService.processNotificationQueue();
    }, 60000);

    console.log('✅ 알림 큐 프로세서 시작 (1분 간격)');

  } catch (error) {
    console.error('❌ 서버 시작 실패:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM 신호 수신. 서버를 종료합니다...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT 신호 수신. 서버를 종료합니다...');
  process.exit(0);
});

startServer();
