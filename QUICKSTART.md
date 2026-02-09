# 🚀 빠른 시작 가이드 (SQLite 버전)

## ✨ 3단계로 바로 실행!

### 1️⃣ 의존성 설치
```powershell
cd backend
npm install
```

### 2️⃣ 환경 변수 설정
```powershell
# .env 파일 생성
copy .env.example .env
```

**기본 설정으로 바로 사용 가능!** 수정 불필요

### 3️⃣ 서버 시작
```powershell
npm start
```

서버가 시작되면서 자동으로:
- ✅ `order_management.db` 파일 생성
- ✅ 테이블 7개 생성
- ✅ 샘플 데이터 삽입 (고객 3명, 상품 4개, 주문 3건)

### 4️⃣ 브라우저에서 접속
```
http://localhost:3000
```

---

## 📂 프론트엔드 UI 추가 (선택사항)

```powershell
# backend 폴더에서
mkdir public
copy ..\frontend\index.html public\
copy ..\frontend\app.js public\
```

그 다음 서버 재시작하고 `http://localhost:3000` 접속

---

## 🎯 주요 기능

### 이미 작동하는 것들:
- ✅ 주문 CRUD API
- ✅ 이벤트 기반 자동화
- ✅ 주문 상태 변경 → 자동 알림
- ✅ 주문 완료 → 세금계산서 자동 발행
- ✅ 재고 자동 업데이트

### API 테스트 (Postman/Thunder Client)

**주문 목록 조회:**
```
GET http://localhost:3000/api/orders
```

**주문 상세 조회:**
```
GET http://localhost:3000/api/orders/1
```

**주문 상태 변경 (이벤트 발생!):**
```
PATCH http://localhost:3000/api/orders/1/status
Content-Type: application/json

{
  "status": "Completed"
}
```

---

## 🔧 문제 해결

### Q: 서버가 시작되지 않아요
```powershell
# Node.js 버전 확인 (18 이상 필요)
node --version

# npm 캐시 클리어 후 재설치
npm cache clean --force
npm install
```

### Q: 데이터베이스 파일이 생성되지 않아요
- `backend` 폴더에서 서버를 시작했는지 확인
- 폴더 쓰기 권한 확인

### Q: 프론트엔드가 보이지 않아요
- `backend/public` 폴더에 파일이 있는지 확인
- 서버 재시작

---

## 📚 더 알아보기

- **전체 문서**: README.md
- **워크플로우 다이어그램**: WORKFLOW.md
- **API 문서**: README.md의 API 섹션

---

**🎉 축하합니다! Vibe Coding 주문관리 시스템이 실행 중입니다!**
