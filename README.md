# 🚀 주문관리 시스템 (Vibe Coding)

**이벤트 기반 자동화를 통한 스마트 주문 관리 플랫폼**

## 📑 목차
1. [프로젝트 개요](#프로젝트-개요)
2. [Vibe Coding이란?](#vibe-coding이란)
3. [주요 기능](#주요-기능)
4. [기술 스택](#기술-스택)
5. [설치 방법](#설치-방법)
6. [사용 방법](#사용-방법)
7. [API 문서](#api-문서)
8. [워크플로우](#워크플로우)

---

## 프로젝트 개요

smartfactory001.imweb.me 웹페이지에 주문관리, 납품일정관리, 세금계산서 발행 기능을 **Vibe Coding** 방식으로 구현한 시스템입니다.

### 핵심 철학
단순히 기능을 붙이는 것이 아니라, **업무 흐름을 코드화**하고 **이벤트 기반으로 자동화**하는 방식으로 구축했습니다.

---

## Vibe Coding이란?

### 정의
**조건(Condition) → 실행(Action) → 결과(Result)** 구조로 업무를 자동화하는 코딩 접근법

### 예시
```javascript
// 주문 상태가 'Completed'로 변경되면
if (newStatus === 'Completed') {
  // 자동으로 세금계산서 발행
  await invoiceService.generateInvoice(orderId);
  
  // 고객에게 완료 알림 발송
  await notificationService.sendOrderCompleted(orderId);
  
  // 재고 자동 업데이트
  await this.updateStock(orderId);
}
```

### 장점
✅ **자동화**: 반복 작업 제거  
✅ **일관성**: 실수 방지  
✅ **확장성**: 새 이벤트 추가 용이  
✅ **추적성**: 모든 이벤트 로그 기록

---

## 주요 기능

### 1. 주문 관리
- ✅ 실시간 주문 현황 조회
- ✅ 주문 상태 관리 (대기중 → 승인됨 → 배송중 → 완료)
- ✅ 주문 생성 시 자동 알림 발송
- ✅ 주문 이력 관리

### 2. 납품 일정 관리
- ✅ 납품 예정일 추적
- ✅ D-Day 자동 계산
- ✅ 납품일 임박 시 자동 알림
- ✅ 일정 변경 알림

### 3. 세금계산서 자동 발행
- ✅ 주문 완료 시 자동 발행
- ✅ 계산서 번호 자동 생성
- ✅ PDF 생성 (구현 예정)
- ✅ 고객에게 자동 발송

### 4. 이벤트 기반 자동화
- ✅ 주문 생성 → 확인 이메일
- ✅ 상태 변경 → 알림 발송
- ✅ 주문 완료 → 세금계산서 + 재고 업데이트
- ✅ 주문 취소 → 재고 복구 + 취소 알림

---

## 기술 스택

### Backend
- **Node.js** v18+
- **Express** 4.18+
- **SQLite** 3 (파일 기반 데이터베이스)
- **sqlite3** (Node.js SQLite 드라이버)

### Frontend
- **HTML5**
- **CSS3** (Gradient UI)
- **Vanilla JavaScript** (ES6+)

### 자동화
- **Nodemailer** (이메일 발송)
- **Event Engine** (커스텀 이벤트 시스템)

---

## 설치 방법

### 1. 필수 요구사항
- Node.js 18 이상
- npm 또는 yarn

### 2. 백엔드 설치

```bash
cd backend

# 의존성 설치
npm install

# 환경 변수 설정
cp .env.example .env

# .env 파일 확인 (기본값으로 사용 가능)
# DB_PATH=./order_management.db

# 서버 시작 (데이터베이스 자동 초기화)
npm start

# 또는 개발 모드 (자동 재시작)
npm run dev
```

**중요:** 서버를 처음 시작하면 자동으로:
- `order_management.db` 파일 생성
- 테이블 구조 생성
- 샘플 데이터 삽입

### 3. 프론트엔드 설정

```bash
# 프론트엔드 파일을 백엔드의 public 폴더로 복사
cd backend
mkdir public
cp -r ../frontend/* public/
```

### 4. 서버 접속

브라우저에서 `http://localhost:3000` 접속

---

## 사용 방법

### 1. 주문 관리
1. 대시보드에서 전체 주문 현황 확인
2. 필터로 상태별 주문 검색
3. 각 주문 카드에서 상태 변경
4. "상세보기"로 주문 세부 정보 확인

### 2. 주문 상태 플로우
```
대기중(Pending) → 승인(Approved) → 배송중(Shipped) → 완료(Completed)
                                                    ↓
                                            세금계산서 자동 발행
```

### 3. 자동 알림
- 주문 생성: 고객에게 확인 이메일
- 주문 승인: 상태 변경 알림
- 배송 시작: 배송 정보 알림
- 주문 완료: 완료 알림 + 세금계산서
- 주문 취소: 취소 안내

---

## API 문서

### 주문 관리 API

#### GET /api/orders
주문 목록 조회

**Query Parameters:**
- `status`: 주문 상태 필터 (Pending, Approved, Shipped, Completed, Cancelled)
- `customerId`: 고객 ID
- `startDate`: 시작 날짜
- `endDate`: 종료 날짜

**Response:**
```json
{
  "success": true,
  "count": 10,
  "data": [
    {
      "order_id": 1,
      "customer_name": "김철수",
      "status": "Pending",
      "total_amount": 1950000.00,
      "order_date": "2026-02-08T00:00:00.000Z"
    }
  ]
}
```

#### GET /api/orders/:id
주문 상세 조회

**Response:**
```json
{
  "success": true,
  "data": {
    "order_id": 1,
    "customer_name": "김철수",
    "email": "kim@example.com",
    "items": [
      {
        "product_name": "노트북",
        "quantity": 1,
        "unit_price": 1500000.00
      }
    ]
  }
}
```

#### POST /api/orders
주문 생성

**Request Body:**
```json
{
  "customerId": 1,
  "items": [
    {
      "productId": 1,
      "quantity": 2
    }
  ],
  "deliveryDate": "2026-02-15",
  "notes": "빠른 배송 요청"
}
```

#### PATCH /api/orders/:id/status
주문 상태 변경 (🎯 이벤트 발생!)

**Request Body:**
```json
{
  "status": "Completed"
}
```

#### DELETE /api/orders/:id
주문 취소

---

## 워크플로우

자세한 워크플로우는 [WORKFLOW.md](WORKFLOW.md) 참조

### 주요 이벤트 플로우

```
주문 생성 → order_created 이벤트
          → 고객 확인 이메일 발송
          → 이벤트 로그 기록

상태 변경(Completed) → status_changed 이벤트
                    → 세금계산서 발행
                    → 완료 알림 발송
                    → 재고 업데이트
```

---

## 디렉토리 구조

```
order-management-system/
├── backend/
│   ├── config/
│   │   └── database.js          # DB 연결
│   ├── services/
│   │   ├── eventEngine.js       # 🎯 Vibe Coding 핵심
│   │   ├── notificationService.js
│   │   └── invoiceService.js
│   ├── routes/
│   │   └── orders.js            # 주문 API
│   ├── server.js                # 메인 서버
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── index.html               # UI
│   └── app.js                   # 프론트엔드 로직
├── database/
│   └── schema.sql               # DB 스키마
├── WORKFLOW.md                  # 워크플로우 다이어그램
└── README.md
```

---

## 환경 변수 설정

`.env` 파일 예시:

```env
# 데이터베이스 (SQLite - 파일 경로)
DB_PATH=./order_management.db

# 서버
PORT=3000

# 이메일 (Gmail 예시)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM=noreply@smartfactory.com
```

**참고:** SQLite는 별도 설치 없이 파일로 동작하므로 설정이 매우 간단합니다!

---

## Imweb 연동 방법

### 1. API 연동
Imweb 사이트에서 JavaScript를 통해 백엔드 API 호출:

```javascript
// Imweb 페이지에 추가
fetch('http://your-server.com/api/orders')
  .then(res => res.json())
  .then(data => {
    // 주문 데이터 표시
    console.log(data);
  });
```

### 2. iframe 임베딩
Imweb 페이지에 iframe으로 프론트엔드 임베딩:

```html
<iframe src="http://your-server.com" 
        width="100%" 
        height="800px" 
        frameborder="0">
</iframe>
```

### 3. 버튼 연결
Imweb 메뉴에 "주문 관리" 버튼 추가하고 외부 링크로 연결

---

## 향후 개발 계획

- [ ] PDF 세금계산서 실제 생성 (PDFKit)
- [ ] SMS 알림 추가 (Twilio)
- [ ] Slack 웹훅 연동
- [ ] 재고 자동 발주 시스템
- [ ] 매출 통계 대시보드
- [ ] Excel 내보내기 기능
- [ ] 모바일 앱 (React Native)

---

## 라이선스

MIT License

---

## 문의

프로젝트에 대한 문의사항이 있으시면 이슈를 등록해주세요.

**Made with ❤️ using Vibe Coding**
