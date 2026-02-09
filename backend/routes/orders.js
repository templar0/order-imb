// routes/orders.js
// ========================================
// Orders API - CRUD + Event Triggers
// ========================================

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const eventEngine = require('../services/eventEngine');

// ========================================
// GET /api/orders - 주문 목록 조회
// ========================================
router.get('/', async (req, res) => {
  try {
    const { status, customerId, startDate, endDate } = req.query;
    
    let query = `
      SELECT 
        o.*,
        c.name as customer_name,
        c.email,
        COUNT(oi.order_item_id) as item_count
      FROM orders o
      JOIN customers c ON o.customer_id = c.customer_id
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ` AND o.status = ?`;
      params.push(status);
    }

    if (customerId) {
      query += ` AND o.customer_id = ?`;
      params.push(customerId);
    }

    if (startDate) {
      query += ` AND o.order_date >= ?`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND o.order_date <= ?`;
      params.push(endDate);
    }

    query += ` GROUP BY o.order_id ORDER BY o.order_date DESC`;

    const [orders] = await pool.execute(query, params);

    res.json({
      success: true,
      count: orders.length,
      data: orders
    });

  } catch (error) {
    console.error('주문 목록 조회 오류:', error);
    res.status(500).json({
      success: false,
      message: '주문 목록 조회 실패',
      error: error.message
    });
  }
});

// ========================================
// GET /api/orders/:id - 주문 상세 조회
// ========================================
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // 주문 기본 정보
    const [orders] = await pool.execute(`
      SELECT 
        o.*,
        c.name as customer_name,
        c.email,
        c.phone,
        c.address
      FROM orders o
      JOIN customers c ON o.customer_id = c.customer_id
      WHERE o.order_id = ?
    `, [id]);

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: '주문을 찾을 수 없습니다'
      });
    }

    // 주문 항목
    const [items] = await pool.execute(`
      SELECT 
        oi.*,
        p.name as product_name,
        p.description
      FROM order_items oi
      JOIN products p ON oi.product_id = p.product_id
      WHERE oi.order_id = ?
    `, [id]);

    res.json({
      success: true,
      data: {
        ...orders[0],
        items
      }
    });

  } catch (error) {
    console.error('주문 상세 조회 오류:', error);
    res.status(500).json({
      success: false,
      message: '주문 상세 조회 실패',
      error: error.message
    });
  }
});

// ========================================
// POST /api/orders - 주문 생성
// Vibe Coding: 주문 생성 → 이벤트 발생
// ========================================
router.post('/', async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();

    const { customerId, items, deliveryDate, notes } = req.body;

    // 1. 총 금액 계산
    let totalAmount = 0;
    for (const item of items) {
      const [product] = await connection.execute(
        'SELECT price FROM products WHERE product_id = ?',
        [item.productId]
      );
      totalAmount += product[0].price * item.quantity;
    }

    // 2. 주문 생성
    const [orderResult] = await connection.execute(`
      INSERT INTO orders (customer_id, total_amount, delivery_date, notes, status)
      VALUES (?, ?, ?, ?, 'Pending')
    `, [customerId, totalAmount, deliveryDate, notes]);

    const orderId = orderResult.insertId;

    // 3. 주문 항목 생성
    for (const item of items) {
      const [product] = await connection.execute(
        'SELECT price FROM products WHERE product_id = ?',
        [item.productId]
      );
      const unitPrice = product[0].price;
      const subtotal = unitPrice * item.quantity;

      await connection.execute(`
        INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal)
        VALUES (?, ?, ?, ?, ?)
      `, [orderId, item.productId, item.quantity, unitPrice, subtotal]);
    }

    await connection.commit();

    // 4. 🎯 이벤트 발생: 주문 생성
    await eventEngine.emit('order_created', {
      orderId,
      customerId,
      totalAmount,
      itemCount: items.length
    });

    res.status(201).json({
      success: true,
      message: '주문이 생성되었습니다',
      data: { orderId }
    });

  } catch (error) {
    await connection.rollback();
    console.error('주문 생성 오류:', error);
    res.status(500).json({
      success: false,
      message: '주문 생성 실패',
      error: error.message
    });
  } finally {
    connection.release();
  }
});

// ========================================
// PATCH /api/orders/:id/status - 주문 상태 변경
// Vibe Coding: 상태 변경 → 이벤트 발생
// ========================================
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // 유효한 상태인지 확인
    const validStatuses = ['Pending', 'Approved', 'Shipped', 'Completed', 'Cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: '유효하지 않은 상태입니다'
      });
    }

    // 현재 상태 조회
    const [orders] = await pool.execute(
      'SELECT status FROM orders WHERE order_id = ?',
      [id]
    );

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: '주문을 찾을 수 없습니다'
      });
    }

    const oldStatus = orders[0].status;

    // 상태 업데이트
    await pool.execute(
      'UPDATE orders SET status = ? WHERE order_id = ?',
      [status, id]
    );

    // 🎯 이벤트 발생: 상태 변경
    await eventEngine.emit('status_changed', {
      orderId: id,
      oldStatus,
      newStatus: status
    });

    res.json({
      success: true,
      message: '주문 상태가 변경되었습니다',
      data: { orderId: id, oldStatus, newStatus: status }
    });

  } catch (error) {
    console.error('주문 상태 변경 오류:', error);
    res.status(500).json({
      success: false,
      message: '주문 상태 변경 실패',
      error: error.message
    });
  }
});

// ========================================
// PUT /api/orders/:id - 주문 수정
// ========================================
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { deliveryDate, notes } = req.body;

    await pool.execute(`
      UPDATE orders 
      SET delivery_date = ?, notes = ?
      WHERE order_id = ?
    `, [deliveryDate, notes, id]);

    res.json({
      success: true,
      message: '주문이 수정되었습니다'
    });

  } catch (error) {
    console.error('주문 수정 오류:', error);
    res.status(500).json({
      success: false,
      message: '주문 수정 실패',
      error: error.message
    });
  }
});

// ========================================
// DELETE /api/orders/:id - 주문 삭제 (취소)
// ========================================
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // 상태를 Cancelled로 변경 (실제 삭제 대신)
    await pool.execute(
      'UPDATE orders SET status = ? WHERE order_id = ?',
      ['Cancelled', id]
    );

    // 🎯 이벤트 발생: 상태 변경
    await eventEngine.emit('status_changed', {
      orderId: id,
      oldStatus: null,
      newStatus: 'Cancelled'
    });

    res.json({
      success: true,
      message: '주문이 취소되었습니다'
    });

  } catch (error) {
    console.error('주문 취소 오류:', error);
    res.status(500).json({
      success: false,
      message: '주문 취소 실패',
      error: error.message
    });
  }
});

// ========================================
// GET /api/orders/:id/invoice - 주문의 세금계산서 조회
// ========================================
router.get('/:id/invoice', async (req, res) => {
  try {
    const { id } = req.params;

    const [invoices] = await pool.execute(`
      SELECT * FROM invoices WHERE order_id = ?
    `, [id]);

    if (invoices.length === 0) {
      return res.status(404).json({
        success: false,
        message: '세금계산서가 발행되지 않았습니다'
      });
    }

    res.json({
      success: true,
      data: invoices[0]
    });

  } catch (error) {
    console.error('세금계산서 조회 오류:', error);
    res.status(500).json({
      success: false,
      message: '세금계산서 조회 실패',
      error: error.message
    });
  }
});

module.exports = router;
