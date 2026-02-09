-- ========================================
-- 주문관리 시스템 DB 스키마 (SQLite)
-- Vibe Coding: 이벤트 기반 자동화를 위한 구조
-- ========================================

-- Foreign key 활성화
PRAGMA foreign_keys = ON;

-- ========================================
-- 1. 고객 테이블 (Customers)
-- ========================================
CREATE TABLE IF NOT EXISTS customers (
  customer_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  address TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);

-- ========================================
-- 2. 상품 테이블 (Products)
-- ========================================
CREATE TABLE IF NOT EXISTS products (
  product_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  price REAL NOT NULL,
  stock_quantity INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);

-- ========================================
-- 3. 주문 테이블 (Orders)
-- 이벤트 트리거의 핵심 테이블
-- ========================================
CREATE TABLE IF NOT EXISTS orders (
  order_id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  status TEXT DEFAULT 'Pending' CHECK(status IN ('Pending', 'Approved', 'Shipped', 'Completed', 'Cancelled')),
  total_amount REAL NOT NULL,
  delivery_date DATE,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_order_date ON orders(order_date);

-- ========================================
-- 4. 주문 상세 테이블 (Order Items)
-- ========================================
CREATE TABLE IF NOT EXISTS order_items (
  order_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  subtotal REAL NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);

-- ========================================
-- 5. 이벤트 로그 테이블 (Event Log)
-- Vibe Coding: 모든 이벤트 추적
-- ========================================
CREATE TABLE IF NOT EXISTS event_logs (
  event_id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER,
  event_type TEXT NOT NULL,
  event_data TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_event_logs_event_type ON event_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_event_logs_created_at ON event_logs(created_at);

-- ========================================
-- 6. 알림 큐 테이블 (Notification Queue)
-- Vibe Coding: 실행(Action) 단계
-- ========================================
CREATE TABLE IF NOT EXISTS notification_queue (
  notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  recipient_email TEXT NOT NULL,
  notification_type TEXT NOT NULL CHECK(notification_type IN ('email', 'sms', 'slack')),
  subject TEXT,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'sent', 'failed')),
  sent_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_notification_queue_status ON notification_queue(status);
CREATE INDEX IF NOT EXISTS idx_notification_queue_created_at ON notification_queue(created_at);

-- ========================================
-- 7. 세금계산서 테이블 (Invoices)
-- ========================================
CREATE TABLE IF NOT EXISTS invoices (
  invoice_id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  invoice_number TEXT UNIQUE NOT NULL,
  issue_date DATE NOT NULL,
  total_amount REAL NOT NULL,
  tax_amount REAL NOT NULL,
  pdf_path TEXT,
  status TEXT DEFAULT 'draft' CHECK(status IN ('draft', 'issued', 'sent')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_invoices_invoice_number ON invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);

-- ========================================
-- 샘플 데이터 삽입
-- ========================================

-- 고객 데이터
INSERT OR IGNORE INTO customers (customer_id, name, email, phone, address) VALUES
(1, '김철수', 'kim@example.com', '010-1234-5678', '서울시 강남구'),
(2, '이영희', 'lee@example.com', '010-2345-6789', '서울시 서초구'),
(3, '박민수', 'park@example.com', '010-3456-7890', '경기도 성남시');

-- 상품 데이터
INSERT OR IGNORE INTO products (product_id, name, description, price, stock_quantity) VALUES
(1, '노트북', '고성능 업무용 노트북', 1500000.00, 50),
(2, '모니터', '27인치 4K 모니터', 450000.00, 100),
(3, '키보드', '기계식 키보드', 120000.00, 200),
(4, '마우스', '무선 마우스', 45000.00, 300);

-- 샘플 주문
INSERT OR IGNORE INTO orders (order_id, customer_id, status, total_amount, delivery_date) VALUES
(1, 1, 'Pending', 1950000.00, '2026-02-15'),
(2, 2, 'Approved', 570000.00, '2026-02-12'),
(3, 3, 'Completed', 165000.00, '2026-02-08');

-- 주문 상세
INSERT OR IGNORE INTO order_items (order_item_id, order_id, product_id, quantity, unit_price, subtotal) VALUES
(1, 1, 1, 1, 1500000.00, 1500000.00),
(2, 1, 2, 1, 450000.00, 450000.00),
(3, 2, 2, 1, 450000.00, 450000.00),
(4, 2, 3, 1, 120000.00, 120000.00),
(5, 3, 3, 1, 120000.00, 120000.00),
(6, 3, 4, 1, 45000.00, 45000.00);
