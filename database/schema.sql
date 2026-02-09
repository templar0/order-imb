-- ========================================
-- 주문관리 시스템 DB 스키마
-- Vibe Coding: 이벤트 기반 자동화를 위한 구조
-- ========================================

-- 데이터베이스 생성
CREATE DATABASE IF NOT EXISTS order_management
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE order_management;

-- ========================================
-- 1. 고객 테이블 (Customers)
-- ========================================
CREATE TABLE IF NOT EXISTS customers (
  customer_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  phone VARCHAR(20),
  address TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_name (name)
) ENGINE=InnoDB;

-- ========================================
-- 2. 상품 테이블 (Products)
-- ========================================
CREATE TABLE IF NOT EXISTS products (
  product_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  stock_quantity INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_name (name)
) ENGINE=InnoDB;

-- ========================================
-- 3. 주문 테이블 (Orders)
-- 이벤트 트리거의 핵심 테이블
-- ========================================
CREATE TABLE IF NOT EXISTS orders (
  order_id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  -- 주문 상태: Vibe Coding의 조건(Condition) 역할
  status ENUM('Pending', 'Approved', 'Shipped', 'Completed', 'Cancelled') DEFAULT 'Pending',
  total_amount DECIMAL(10, 2) NOT NULL,
  delivery_date DATE,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE,
  INDEX idx_status (status),
  INDEX idx_customer (customer_id),
  INDEX idx_order_date (order_date)
) ENGINE=InnoDB;

-- ========================================
-- 4. 주문 상세 테이블 (Order Items)
-- ========================================
CREATE TABLE IF NOT EXISTS order_items (
  order_item_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE RESTRICT,
  INDEX idx_order (order_id),
  INDEX idx_product (product_id)
) ENGINE=InnoDB;

-- ========================================
-- 5. 이벤트 로그 테이블 (Event Log)
-- Vibe Coding: 모든 이벤트 추적
-- ========================================
CREATE TABLE IF NOT EXISTS event_logs (
  event_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT,
  event_type VARCHAR(50) NOT NULL, -- 'order_created', 'status_changed', 'notification_sent'
  event_data JSON, -- 이벤트 상세 정보
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE SET NULL,
  INDEX idx_event_type (event_type),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

-- ========================================
-- 6. 알림 큐 테이블 (Notification Queue)
-- Vibe Coding: 실행(Action) 단계
-- ========================================
CREATE TABLE IF NOT EXISTS notification_queue (
  notification_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  recipient_email VARCHAR(100) NOT NULL,
  notification_type ENUM('email', 'sms', 'slack') NOT NULL,
  subject VARCHAR(200),
  message TEXT NOT NULL,
  status ENUM('pending', 'sent', 'failed') DEFAULT 'pending',
  sent_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

-- ========================================
-- 7. 세금계산서 테이블 (Invoices)
-- ========================================
CREATE TABLE IF NOT EXISTS invoices (
  invoice_id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  issue_date DATE NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  tax_amount DECIMAL(10, 2) NOT NULL,
  pdf_path VARCHAR(255),
  status ENUM('draft', 'issued', 'sent') DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
  INDEX idx_invoice_number (invoice_number),
  INDEX idx_status (status)
) ENGINE=InnoDB;

-- ========================================
-- 샘플 데이터 삽입
-- ========================================

-- 고객 데이터
INSERT INTO customers (name, email, phone, address) VALUES
('김철수', 'kim@example.com', '010-1234-5678', '서울시 강남구'),
('이영희', 'lee@example.com', '010-2345-6789', '서울시 서초구'),
('박민수', 'park@example.com', '010-3456-7890', '경기도 성남시');

-- 상품 데이터
INSERT INTO products (name, description, price, stock_quantity) VALUES
('노트북', '고성능 업무용 노트북', 1500000.00, 50),
('모니터', '27인치 4K 모니터', 450000.00, 100),
('키보드', '기계식 키보드', 120000.00, 200),
('마우스', '무선 마우스', 45000.00, 300);

-- 샘플 주문
INSERT INTO orders (customer_id, status, total_amount, delivery_date) VALUES
(1, 'Pending', 1950000.00, '2026-02-15'),
(2, 'Approved', 570000.00, '2026-02-12'),
(3, 'Completed', 165000.00, '2026-02-08');

-- 주문 상세
INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal) VALUES
(1, 1, 1, 1500000.00, 1500000.00),
(1, 2, 1, 450000.00, 450000.00),
(2, 2, 1, 450000.00, 450000.00),
(2, 3, 1, 120000.00, 120000.00),
(3, 3, 1, 120000.00, 120000.00),
(3, 4, 1, 45000.00, 45000.00);
