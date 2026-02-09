// services/invoiceService.js
// ========================================
// Invoice Service - 세금계산서 자동 발행
// ========================================

const { pool } = require('../config/database');
require('dotenv').config();

class InvoiceService {
  // ========================================
  // 세금계산서 자동 발행
  // Vibe Coding: 주문 완료 → 계산서 발행
  // ========================================
  async generateInvoice(orderId) {
    try {
      // 1. 주문 정보 조회
      const orderData = await this.getOrderData(orderId);
      
      if (!orderData) {
        throw new Error(`주문을 찾을 수 없습니다: #${orderId}`);
      }

      // 2. 계산서 번호 생성
      const invoiceNumber = await this.generateInvoiceNumber();

      // 3. 세금 계산 (10% 부가세)
      const taxAmount = orderData.totalAmount * 0.1;
      const totalWithTax = orderData.totalAmount + taxAmount;

      // 4. 세금계산서 DB 저장
      const query = `
        INSERT INTO invoices 
        (order_id, invoice_number, issue_date, total_amount, tax_amount, status)
        VALUES (?, ?, CURDATE(), ?, ?, 'issued')
      `;
      
      const [result] = await pool.execute(query, [
        orderId,
        invoiceNumber,
        totalWithTax,
        taxAmount
      ]);

      const invoiceId = result.insertId;

      // 5. PDF 생성 (실제 구현 시 PDF 라이브러리 사용)
      const pdfPath = await this.generatePDF(invoiceId, orderData, invoiceNumber, taxAmount);

      // 6. PDF 경로 업데이트
      await pool.execute(
        `UPDATE invoices SET pdf_path = ? WHERE invoice_id = ?`,
        [pdfPath, invoiceId]
      );

      console.log(`✅ 세금계산서 발행 완료: ${invoiceNumber} (주문 #${orderId})`);

      return {
        invoiceId,
        invoiceNumber,
        totalAmount: totalWithTax,
        taxAmount,
        pdfPath
      };

    } catch (error) {
      console.error('세금계산서 발행 실패:', error.message);
      throw error;
    }
  }

  // ========================================
  // 주문 데이터 조회
  // ========================================
  async getOrderData(orderId) {
    const query = `
      SELECT 
        o.order_id,
        o.total_amount,
        o.order_date,
        c.name as customer_name,
        c.email,
        c.address
      FROM orders o
      JOIN customers c ON o.customer_id = c.customer_id
      WHERE o.order_id = ?
    `;
    const [rows] = await pool.execute(query, [orderId]);
    return rows[0];
  }

  // ========================================
  // 계산서 번호 생성
  // ========================================
  async generateInvoiceNumber() {
    const prefix = process.env.INVOICE_PREFIX || 'INV';
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    
    // 당월 발행 건수 조회
    const [rows] = await pool.execute(
      `SELECT COUNT(*) as count FROM invoices 
       WHERE YEAR(issue_date) = ? AND MONTH(issue_date) = ?`,
      [year, month]
    );
    
    const sequence = String(rows[0].count + 1).padStart(4, '0');
    return `${prefix}-${year}${month}-${sequence}`;
  }

  // ========================================
  // PDF 생성 (시뮬레이션)
  // 실제로는 pdfkit 또는 puppeteer 사용
  // ========================================
  async generatePDF(invoiceId, orderData, invoiceNumber, taxAmount) {
    // 실제 구현:
    // const PDFDocument = require('pdfkit');
    // const fs = require('fs');
    
    const pdfPath = `${process.env.PDF_STORAGE_PATH || './invoices/'}${invoiceNumber}.pdf`;
    
    console.log(`📄 PDF 생성 중: ${pdfPath}`);
    
    // PDF 생성 로직 (예시)
    // const doc = new PDFDocument();
    // doc.pipe(fs.createWriteStream(pdfPath));
    // doc.text(`세금계산서 번호: ${invoiceNumber}`);
    // doc.text(`고객명: ${orderData.customer_name}`);
    // doc.text(`공급가액: ${orderData.totalAmount.toLocaleString()}원`);
    // doc.text(`부가세: ${taxAmount.toLocaleString()}원`);
    // doc.end();
    
    return pdfPath;
  }

  // ========================================
  // 세금계산서 조회
  // ========================================
  async getInvoice(invoiceId) {
    const query = `
      SELECT 
        i.*,
        o.order_id,
        c.name as customer_name,
        c.email
      FROM invoices i
      JOIN orders o ON i.order_id = o.order_id
      JOIN customers c ON o.customer_id = c.customer_id
      WHERE i.invoice_id = ?
    `;
    const [rows] = await pool.execute(query, [invoiceId]);
    return rows[0];
  }

  // ========================================
  // 주문별 세금계산서 조회
  // ========================================
  async getInvoiceByOrderId(orderId) {
    const query = `SELECT * FROM invoices WHERE order_id = ?`;
    const [rows] = await pool.execute(query, [orderId]);
    return rows[0];
  }

  // ========================================
  // 세금계산서 목록 조회
  // ========================================
  async getInvoices(filters = {}) {
    let query = `
      SELECT 
        i.*,
        o.order_id,
        c.name as customer_name
      FROM invoices i
      JOIN orders o ON i.order_id = o.order_id
      JOIN customers c ON o.customer_id = c.customer_id
      WHERE 1=1
    `;
    const params = [];

    if (filters.startDate) {
      query += ` AND i.issue_date >= ?`;
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      query += ` AND i.issue_date <= ?`;
      params.push(filters.endDate);
    }

    if (filters.status) {
      query += ` AND i.status = ?`;
      params.push(filters.status);
    }

    query += ` ORDER BY i.issue_date DESC`;

    const [rows] = await pool.execute(query, params);
    return rows;
  }
}

module.exports = new InvoiceService();
