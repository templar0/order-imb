// services/eventEngine.js
// ========================================
// Vibe Coding Event Engine
// 조건(Condition) → 실행(Action) → 결과(Result)
// ========================================

const { pool } = require('../config/database');
const notificationService = require('./notificationService');
const invoiceService = require('./invoiceService');

class EventEngine {
  constructor() {
    this.eventHandlers = new Map();
    this.registerEventHandlers();
  }

  // ========================================
  // 이벤트 핸들러 등록 (Vibe Coding 워크플로우 정의)
  // ========================================
  registerEventHandlers() {
    // 1. 주문 생성 이벤트
    this.on('order_created', async (eventData) => {
      console.log('🎯 이벤트: 주문 생성', eventData);
      
      // 조건: 주문이 생성됨
      // 실행: 고객에게 확인 이메일 발송
      await notificationService.sendOrderConfirmation(eventData.orderId);
      
      // 결과: 이벤트 로그 기록
      await this.logEvent(eventData.orderId, 'order_created', eventData);
    });

    // 2. 주문 상태 변경 이벤트
    this.on('status_changed', async (eventData) => {
      console.log('🎯 이벤트: 상태 변경', eventData);
      
      const { orderId, oldStatus, newStatus } = eventData;

      // 조건: 상태가 'Completed'로 변경됨
      if (newStatus === 'Completed') {
        // 실행 1: 세금계산서 자동 발행
        await invoiceService.generateInvoice(orderId);
        
        // 실행 2: 완료 알림 발송
        await notificationService.sendOrderCompleted(orderId);
        
        // 결과: 재고 업데이트 (선택사항)
        await this.updateStock(orderId);
      }

      // 조건: 상태가 'Shipped'로 변경됨
      if (newStatus === 'Shipped') {
        // 실행: 배송 시작 알림
        await notificationService.sendShippingNotification(orderId);
      }

      // 조건: 상태가 'Cancelled'로 변경됨
      if (newStatus === 'Cancelled') {
        // 실행: 재고 복구 + 취소 알림
        await this.restoreStock(orderId);
        await notificationService.sendCancellationNotification(orderId);
      }

      // 결과: 이벤트 로그 기록
      await this.logEvent(orderId, 'status_changed', eventData);
    });

    // 3. 납품일 임박 이벤트
    this.on('delivery_approaching', async (eventData) => {
      console.log('🎯 이벤트: 납품일 임박', eventData);
      
      // 조건: 납품일 - 현재일 <= 2일
      // 실행: 담당자에게 알림
      await notificationService.sendDeliveryReminder(eventData.orderId);
      
      // 결과: 로그 기록
      await this.logEvent(eventData.orderId, 'delivery_approaching', eventData);
    });

    // 4. 재고 부족 이벤트
    this.on('low_stock', async (eventData) => {
      console.log('🎯 이벤트: 재고 부족', eventData);
      
      // 조건: 재고 수량 < 10
      // 실행: 재고 담당자에게 알림
      await notificationService.sendLowStockAlert(eventData.productId);
      
      // 결과: 로그 기록
      await this.logEvent(null, 'low_stock', eventData);
    });
  }

  // ========================================
  // 이벤트 발생 (Trigger)
  // ========================================
  async emit(eventType, eventData) {
    const handler = this.eventHandlers.get(eventType);
    if (handler) {
      try {
        await handler(eventData);
        return { success: true, eventType, eventData };
      } catch (error) {
        console.error(`❌ 이벤트 처리 오류 [${eventType}]:`, error.message);
        return { success: false, eventType, error: error.message };
      }
    } else {
      console.warn(`⚠️ 등록되지 않은 이벤트: ${eventType}`);
      return { success: false, message: 'Event handler not found' };
    }
  }

  // ========================================
  // 이벤트 핸들러 등록
  // ========================================
  on(eventType, handler) {
    this.eventHandlers.set(eventType, handler);
  }

  // ========================================
  // 이벤트 로그 기록
  // ========================================
  async logEvent(orderId, eventType, eventData) {
    try {
      const query = `
        INSERT INTO event_logs (order_id, event_type, event_data)
        VALUES (?, ?, ?)
      `;
      await pool.execute(query, [
        orderId,
        eventType,
        JSON.stringify(eventData)
      ]);
    } catch (error) {
      console.error('이벤트 로그 기록 실패:', error.message);
    }
  }

  // ========================================
  // 재고 업데이트 (주문 완료 시)
  // ========================================
  async updateStock(orderId) {
    try {
      const query = `
        UPDATE products p
        INNER JOIN order_items oi ON p.product_id = oi.product_id
        SET p.stock_quantity = p.stock_quantity - oi.quantity
        WHERE oi.order_id = ?
      `;
      await pool.execute(query, [orderId]);
      console.log(`✅ 재고 업데이트 완료: 주문 #${orderId}`);
    } catch (error) {
      console.error('재고 업데이트 실패:', error.message);
    }
  }

  // ========================================
  // 재고 복구 (주문 취소 시)
  // ========================================
  async restoreStock(orderId) {
    try {
      const query = `
        UPDATE products p
        INNER JOIN order_items oi ON p.product_id = oi.product_id
        SET p.stock_quantity = p.stock_quantity + oi.quantity
        WHERE oi.order_id = ?
      `;
      await pool.execute(query, [orderId]);
      console.log(`✅ 재고 복구 완료: 주문 #${orderId}`);
    } catch (error) {
      console.error('재고 복구 실패:', error.message);
    }
  }
}

// 싱글톤 패턴으로 내보내기
module.exports = new EventEngine();
