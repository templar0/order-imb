// services/notificationService.js
// 간소화된 알림 서비스 (이메일 기능 비활성화)

const { pool } = require('../config/database');
require('dotenv').config();

class NotificationService {
  constructor() {
    console.log('📧 알림 서비스 초기화 (이메일 기능 비활성화)');
  }

  async sendOrderConfirmation(orderId) {
    console.log(`📧 [모의 전송] 주문 확인 이메일: 주문 #${orderId}`);
    const orderData = await this.getOrderDetails(orderId);
    await this.queueNotification(
      orderId,
      orderData.email,
      'email',
      '주문 확인',
      `주문이 접수되었습니다. 주문번호: #${orderId}`
    );
  }

  async sendOrderCompleted(orderId) {
    console.log(`📧 [모의 전송] 주문 완료 이메일: 주문 #${orderId}`);
    const orderData = await this.getOrderDetails(orderId);
    await this.queueNotification(
      orderId,
      orderData.email,
      'email',
      '주문 완료',
      `주문이 완료되었습니다. 주문번호: #${orderId}`
    );
  }

  async sendShippingNotification(orderId) {
    console.log(`📧 [모의 전송] 배송 시작 이메일: 주문 #${orderId}`);
    const orderData = await this.getOrderDetails(orderId);
    await this.queueNotification(
      orderId,
      orderData.email,
      'email',
      '배송 시작',
      `배송이 시작되었습니다. 주문번호: #${orderId}`
    );
  }

  async sendCancellationNotification(orderId) {
    console.log(`📧 [모의 전송] 주문 취소 이메일: 주문 #${orderId}`);
    const orderData = await this.getOrderDetails(orderId);
    await this.queueNotification(
      orderId,
      orderData.email,
      'email',
      '주문 취소',
      `주문이 취소되었습니다. 주문번호: #${orderId}`
    );
  }

  async sendDeliveryReminder(orderId) {
    console.log(`📧 [모의 전송] 납품일 리마인더: 주문 #${orderId}`);
    const orderData = await this.getOrderDetails(orderId);
    await this.queueNotification(
      orderId,
      'manager@smartfactory.com',
      'email',
      '납품일 리마인더',
      `납품일이 임박했습니다. 주문번호: #${orderId}`
    );
  }

  async sendLowStockAlert(productId) {
    console.log(`📧 [모의 전송] 재고 부족 알림: 상품 #${productId}`);
    await this.queueNotification(
      null,
      'inventory@smartfactory.com',
      'email',
      '재고 부족 알림',
      `재고가 부족합니다. 상품 ID: ${productId}`
    );
  }

  async queueNotification(orderId, email, type, subject, message) {
    try {
      const query = `
        INSERT INTO notification_queue 
        (order_id, recipient_email, notification_type, subject, message, status)
        VALUES (?, ?, ?, ?, ?, 'pending')
      `;
      await pool.execute(query, [orderId, email, type, subject, message]);
      console.log(`✅ 알림 큐 추가: ${subject} → ${email}`);
    } catch (error) {
      console.error('알림 큐 추가 실패:', error.message);
    }
  }

  async processNotificationQueue() {
    try {
      const [pendingNotifications] = await pool.execute(
        `SELECT * FROM notification_queue WHERE status = 'pending' LIMIT 10`
      );

      for (const notification of pendingNotifications) {
        console.log(`📧 [모의 전송] ${notification.subject} → ${notification.recipient_email}`);
        
        // 상태를 'sent'로 업데이트
        await pool.execute(
          `UPDATE notification_queue 
           SET status = 'sent', sent_at = datetime('now') 
           WHERE notification_id = ?`,
          [notification.notification_id]
        );
      }

      if (pendingNotifications.length > 0) {
        console.log(`✅ ${pendingNotifications.length}개 알림 처리 완료 (모의)`);
      }
    } catch (error) {
      console.error('알림 큐 처리 실패:', error.message);
    }
  }

  async getOrderDetails(orderId) {
    const query = `
      SELECT 
        o.order_id,
        o.order_date,
        o.total_amount,
        o.delivery_date,
        c.name as customerName,
        c.email
      FROM orders o
      JOIN customers c ON o.customer_id = c.customer_id
      WHERE o.order_id = ?
    `;
    const [rows] = await pool.execute(query, [orderId]);
    return rows[0] || {};
  }
}

module.exports = new NotificationService();