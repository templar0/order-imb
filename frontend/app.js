// app.js
// ========================================
// Frontend Application Logic
// API 연동 및 UI 제어
// ========================================

const API_BASE_URL = 'http://localhost:3000/api';

let allOrders = [];

// ========================================
// 페이지 로드 시 초기화
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    loadOrders();
    // 자동 새로고침 (30초마다)
    setInterval(loadOrders, 30000);
});

// ========================================
// 주문 목록 로드
// ========================================
async function loadOrders() {
    try {
        showLoading();
        const response = await fetch(`${API_BASE_URL}/orders`);
        const result = await response.json();
        
        if (result.success) {
            allOrders = result.data;
            updateDashboard(allOrders);
            displayOrders(allOrders);
        } else {
            showError('주문 목록을 불러올 수 없습니다');
        }
    } catch (error) {
        console.error('주문 로드 오류:', error);
        showError('서버 연결 오류');
    }
}

// ========================================
// 대시보드 통계 업데이트
// ========================================
function updateDashboard(orders) {
    const stats = {
        total: orders.length,
        pending: orders.filter(o => o.status === 'Pending').length,
        completed: orders.filter(o => o.status === 'Completed').length,
        revenue: orders.reduce((sum, o) => sum + parseFloat(o.total_amount), 0)
    };

    document.getElementById('totalOrders').textContent = stats.total;
    document.getElementById('pendingOrders').textContent = stats.pending;
    document.getElementById('completedOrders').textContent = stats.completed;
    document.getElementById('totalRevenue').textContent = 
        `₩${stats.revenue.toLocaleString()}`;
}

// ========================================
// 주문 카드 표시
// ========================================
function displayOrders(orders) {
    const container = document.getElementById('ordersList');
    
    if (orders.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                          d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4">
                    </path>
                </svg>
                <h3>주문이 없습니다</h3>
                <p>새 주문을 생성하여 시작하세요</p>
            </div>
        `;
        return;
    }

    container.innerHTML = orders.map(order => `
        <div class="order-card">
            <div class="order-header">
                <div class="order-id">#${order.order_id} - ${order.customer_name}</div>
                <span class="status-badge status-${order.status.toLowerCase()}">
                    ${getStatusText(order.status)}
                </span>
            </div>
            
            <div class="order-details">
                <div class="detail-item">
                    <span class="detail-label">주문일</span>
                    <span class="detail-value">${formatDate(order.order_date)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">납품 예정일</span>
                    <span class="detail-value">${formatDate(order.delivery_date)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">총 금액</span>
                    <span class="detail-value">₩${parseFloat(order.total_amount).toLocaleString()}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">품목 수</span>
                    <span class="detail-value">${order.item_count}개</span>
                </div>
            </div>

            <div class="order-actions">
                <button class="btn btn-info btn-sm" onclick="viewOrderDetails(${order.order_id})">
                    📋 상세보기
                </button>
                ${getActionButtons(order)}
            </div>
        </div>
    `).join('');
}

// ========================================
// 상태별 액션 버튼
// ========================================
function getActionButtons(order) {
    const buttons = [];

    if (order.status === 'Pending') {
        buttons.push(`
            <button class="btn btn-success btn-sm" onclick="updateOrderStatus(${order.order_id}, 'Approved')">
                ✅ 승인
            </button>
        `);
    }

    if (order.status === 'Approved') {
        buttons.push(`
            <button class="btn btn-warning btn-sm" onclick="updateOrderStatus(${order.order_id}, 'Shipped')">
                🚚 배송시작
            </button>
        `);
    }

    if (order.status === 'Shipped') {
        buttons.push(`
            <button class="btn btn-success btn-sm" onclick="updateOrderStatus(${order.order_id}, 'Completed')">
                ✔️ 완료
            </button>
        `);
    }

    if (['Pending', 'Approved'].includes(order.status)) {
        buttons.push(`
            <button class="btn btn-danger btn-sm" onclick="cancelOrder(${order.order_id})">
                ❌ 취소
            </button>
        `);
    }

    return buttons.join('');
}

// ========================================
// 주문 상세 보기
// ========================================
async function viewOrderDetails(orderId) {
    try {
        const response = await fetch(`${API_BASE_URL}/orders/${orderId}`);
        const result = await response.json();
        
        if (result.success) {
            const order = result.data;
            const modalContent = document.getElementById('modalContent');
            
            modalContent.innerHTML = `
                <div class="order-details">
                    <div class="detail-item">
                        <span class="detail-label">주문번호</span>
                        <span class="detail-value">#${order.order_id}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">고객명</span>
                        <span class="detail-value">${order.customer_name}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">이메일</span>
                        <span class="detail-value">${order.email}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">연락처</span>
                        <span class="detail-value">${order.phone || 'N/A'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">배송지</span>
                        <span class="detail-value">${order.address || 'N/A'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">상태</span>
                        <span class="status-badge status-${order.status.toLowerCase()}">
                            ${getStatusText(order.status)}
                        </span>
                    </div>
                </div>

                <h3 style="margin: 25px 0 15px 0; color: #333;">주문 품목</h3>
                ${order.items.map(item => `
                    <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin-bottom: 10px;">
                        <div style="font-weight: bold; margin-bottom: 5px;">${item.product_name}</div>
                        <div style="color: #666; font-size: 0.9em;">${item.description || ''}</div>
                        <div style="display: flex; justify-content: space-between; margin-top: 10px;">
                            <span>수량: ${item.quantity}개</span>
                            <span>단가: ₩${parseFloat(item.unit_price).toLocaleString()}</span>
                            <span style="font-weight: bold;">소계: ₩${parseFloat(item.subtotal).toLocaleString()}</span>
                        </div>
                    </div>
                `).join('')}

                <div style="margin-top: 20px; padding-top: 20px; border-top: 2px solid #e5e7eb;">
                    <div style="display: flex; justify-content: space-between; font-size: 1.2em; font-weight: bold;">
                        <span>총 금액</span>
                        <span style="color: #667eea;">₩${parseFloat(order.total_amount).toLocaleString()}</span>
                    </div>
                </div>

                ${order.notes ? `
                    <div style="margin-top: 20px;">
                        <strong>메모:</strong>
                        <p style="margin-top: 5px; color: #666;">${order.notes}</p>
                    </div>
                ` : ''}
            `;

            document.getElementById('orderModal').classList.add('active');
        }
    } catch (error) {
        console.error('주문 상세 조회 오류:', error);
        alert('주문 상세 정보를 불러올 수 없습니다');
    }
}

// ========================================
// 주문 상태 업데이트
// ========================================
async function updateOrderStatus(orderId, newStatus) {
    if (!confirm(`주문 상태를 "${getStatusText(newStatus)}"(으)로 변경하시겠습니까?`)) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });

        const result = await response.json();
        
        if (result.success) {
            alert('주문 상태가 변경되었습니다');
            loadOrders();
        } else {
            alert('상태 변경 실패: ' + result.message);
        }
    } catch (error) {
        console.error('상태 변경 오류:', error);
        alert('서버 연결 오류');
    }
}

// ========================================
// 주문 취소
// ========================================
async function cancelOrder(orderId) {
    if (!confirm('정말 이 주문을 취소하시겠습니까?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
            method: 'DELETE'
        });

        const result = await response.json();
        
        if (result.success) {
            alert('주문이 취소되었습니다');
            loadOrders();
        } else {
            alert('주문 취소 실패: ' + result.message);
        }
    } catch (error) {
        console.error('주문 취소 오류:', error);
        alert('서버 연결 오류');
    }
}

// ========================================
// 새 주문 생성 (간단한 예시)
// ========================================
function createNewOrder() {
    alert('새 주문 생성 기능은 추가 구현이 필요합니다.\nAPI: POST /api/orders');
}

// ========================================
// 필터링
// ========================================
function filterOrders() {
    const status = document.getElementById('statusFilter').value;
    const filtered = status 
        ? allOrders.filter(o => o.status === status)
        : allOrders;
    displayOrders(filtered);
}

// ========================================
// 새로고침
// ========================================
function refreshOrders() {
    loadOrders();
}

// ========================================
// 모달 닫기
// ========================================
function closeModal() {
    document.getElementById('orderModal').classList.remove('active');
}

// 모달 외부 클릭 시 닫기
window.onclick = function(event) {
    const modal = document.getElementById('orderModal');
    if (event.target === modal) {
        closeModal();
    }
}

// ========================================
// 헬퍼 함수
// ========================================
function getStatusText(status) {
    const statusMap = {
        'Pending': '대기중',
        'Approved': '승인됨',
        'Shipped': '배송중',
        'Completed': '완료',
        'Cancelled': '취소'
    };
    return statusMap[status] || status;
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function showLoading() {
    const container = document.getElementById('ordersList');
    container.innerHTML = '<div class="loading">⏳ 로딩 중...</div>';
}

function showError(message) {
    const container = document.getElementById('ordersList');
    container.innerHTML = `
        <div class="empty-state">
            <h3 style="color: #ef4444;">❌ ${message}</h3>
            <button class="btn btn-primary" onclick="loadOrders()" style="margin-top: 20px;">
                다시 시도
            </button>
        </div>
    `;
}
