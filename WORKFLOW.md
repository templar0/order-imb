# Vibe Coding 워크플로우 다이어그램

## 주문 생성 이벤트 플로우
```mermaid
graph TB
    A[사용자: 주문 생성] --> B{조건: 주문 데이터 검증}
    B -->|유효| C[실행: DB에 주문 저장]
    C --> D[결과: 주문 ID 생성]
    D --> E[🎯 이벤트 발생: order_created]
    E --> F[실행: 고객에게 확인 이메일 발송]
    F --> G[결과: 이벤트 로그 기록]
    B -->|무효| H[오류 반환]
```

## 주문 상태 변경 이벤트 플로우
```mermaid
graph TB
    A[관리자: 상태 변경 요청] --> B[🎯 이벤트 발생: status_changed]
    B --> C{조건: 새 상태는?}
    
    C -->|Completed| D1[실행 1: 세금계산서 발행]
    D1 --> D2[실행 2: 완료 알림 발송]
    D2 --> D3[실행 3: 재고 업데이트]
    D3 --> R1[결과: 이벤트 로그]
    
    C -->|Shipped| E1[실행: 배송 시작 알림]
    E1 --> R2[결과: 이벤트 로그]
    
    C -->|Cancelled| F1[실행 1: 재고 복구]
    F1 --> F2[실행 2: 취소 알림]
    F2 --> R3[결과: 이벤트 로그]
```

## 세금계산서 자동 발행 플로우
```mermaid
graph LR
    A[주문 상태: Completed] --> B{조건: 완료 확인}
    B -->|YES| C[실행: 계산서 번호 생성]
    C --> D[실행: 세금 계산 10%]
    D --> E[실행: DB 저장]
    E --> F[실행: PDF 생성]
    F --> G[실행: 고객에게 발송]
    G --> H[결과: 발행 완료]
```

## 납품일 리마인더 플로우
```mermaid
graph TB
    A[스케줄러: 매일 체크] --> B{조건: 납품일 - 오늘 <= 2일?}
    B -->|YES| C[🎯 이벤트 발생: delivery_approaching]
    C --> D[실행: 담당자 알림 발송]
    D --> E[결과: 이벤트 로그]
    B -->|NO| F[대기]
```

## 전체 시스템 아키텍처
```mermaid
graph TB
    subgraph Frontend
        UI[웹 인터페이스<br/>HTML + JS]
    end
    
    subgraph Backend
        API[Express API<br/>REST Endpoints]
        EVENT[Event Engine<br/>Vibe Coding Core]
        NOTIFY[Notification Service]
        INVOICE[Invoice Service]
    end
    
    subgraph Database
        DB[(MySQL<br/>Orders, Customers, etc.)]
    end
    
    subgraph External
        EMAIL[Email Service]
        SMS[SMS Service]
        SLACK[Slack API]
    end
    
    UI --> API
    API --> EVENT
    EVENT --> NOTIFY
    EVENT --> INVOICE
    EVENT --> DB
    NOTIFY --> EMAIL
    NOTIFY --> SMS
    NOTIFY --> SLACK
    INVOICE --> DB
    API --> DB
```

## Vibe Coding 핵심 구조

### 1. 이벤트 기반 자동화
```
조건(Condition) → 실행(Action) → 결과(Result)
```

### 2. 주요 이벤트 타입
- `order_created`: 주문 생성
- `status_changed`: 상태 변경
- `delivery_approaching`: 납품일 임박
- `low_stock`: 재고 부족

### 3. 자동화 트리거 예시

**주문 완료 시:**
```javascript
if (newStatus === 'Completed') {
  // 실행 1: 세금계산서 자동 발행
  await invoiceService.generateInvoice(orderId);
  
  // 실행 2: 완료 알림 발송
  await notificationService.sendOrderCompleted(orderId);
  
  // 실행 3: 재고 업데이트
  await this.updateStock(orderId);
}
```

이것이 Vibe Coding의 핵심입니다!
