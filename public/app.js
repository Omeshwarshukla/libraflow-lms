// ============================================
// Library Management System - Client-Side JS
// ============================================

// ---- DOM References ----
const sidebar = document.getElementById('sidebar');
const menuToggle = document.getElementById('menu-toggle');
const mainContent = document.getElementById('main-content');
const pageTitle = document.getElementById('page-title');
const dbStatus = document.getElementById('db-status');
const toastContainer = document.getElementById('toast-container');

// Panel titles
const panelTitles = {
    'dashboard': 'Dashboard',
    'add-student': 'Add Student',
    'add-book': 'Add Book',
    'issue-book': 'Issue Book',
    'return-book': 'Return Book',
    'records': 'View Records',
    'student-info': 'Student Info'
};

// ============================================
// Navigation
// ============================================
function switchPanel(panelName) {
    // Hide all panels
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));

    // Show target panel
    const target = document.getElementById(`panel-${panelName}`);
    if (target) target.classList.add('active');

    // Update nav
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    const navItem = document.querySelector(`[data-panel="${panelName}"]`);
    if (navItem) navItem.classList.add('active');

    // Update title
    pageTitle.textContent = panelTitles[panelName] || 'Dashboard';

    // Close mobile sidebar
    sidebar.classList.remove('open');
    const overlay = document.querySelector('.sidebar-overlay');
    if (overlay) overlay.classList.remove('active');

    // Load data for specific panels
    if (panelName === 'dashboard') loadDashboard();
    if (panelName === 'records') loadAllRecords();
}

// Sidebar nav click handlers
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
        const panel = item.getAttribute('data-panel');
        switchPanel(panel);
    });
});

// Mobile menu toggle
menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    let overlay = document.querySelector('.sidebar-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'sidebar-overlay';
        document.body.appendChild(overlay);
        overlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
            overlay.classList.remove('active');
        });
    }
    overlay.classList.toggle('active');
});

// ============================================
// Toast Notifications
// ============================================
function showToast(message, type = 'info') {
    const icons = {
        success: '✓',
        error: '✕',
        info: 'ℹ'
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || icons.info}</span>
        <span>${message}</span>
    `;

    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('removing');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// ============================================
// API Helper
// ============================================
async function apiCall(url, method = 'GET', body = null) {
    try {
        const options = {
            method,
            headers: { 'Content-Type': 'application/json' }
        };
        if (body) options.body = JSON.stringify(body);

        const response = await fetch(url, options);
        const data = await response.json();
        return data;
    } catch (err) {
        console.error('API Error:', err);
        return { success: false, message: 'Network error. Is the server running?' };
    }
}

// ============================================
// Dashboard
// ============================================
async function loadDashboard() {
    // Load stats
    const stats = await apiCall('/api/stats');
    if (stats.success) {
        animateCounter('stat-students', stats.data.total_students);
        animateCounter('stat-books', stats.data.total_books);
        animateCounter('stat-issued', stats.data.active_issues);
        animateCounter('stat-overdue', stats.data.overdue_books);

        // Update DB status
        dbStatus.classList.add('connected');
        dbStatus.querySelector('.status-text').textContent = 'Connected';
    } else {
        dbStatus.classList.add('error');
        dbStatus.querySelector('.status-text').textContent = 'Disconnected';
    }

    // Load recent students
    const students = await apiCall('/api/students');
    if (students.success) {
        const tbody = document.querySelector('#dashboard-students-table tbody');
        tbody.innerHTML = '';
        const recent = students.data.slice(0, 5);
        if (recent.length === 0) {
            tbody.innerHTML = '<tr class="empty-row"><td colspan="4">No students registered yet</td></tr>';
        } else {
            recent.forEach(s => {
                tbody.innerHTML += `<tr>
                    <td><strong>${s.roll_number}</strong></td>
                    <td>${s.name}</td>
                    <td>${s.department}</td>
                    <td>${s.division}</td>
                </tr>`;
            });
        }
    }

    // Load books
    const books = await apiCall('/api/books');
    if (books.success) {
        const tbody = document.querySelector('#dashboard-books-table tbody');
        tbody.innerHTML = '';
        const recent = books.data.slice(0, 5);
        if (recent.length === 0) {
            tbody.innerHTML = '<tr class="empty-row"><td colspan="4">No books added yet</td></tr>';
        } else {
            recent.forEach(b => {
                const statusClass = b.available_copies === 0 ? 'badge-out' : b.available_copies <= 1 ? 'badge-low' : 'badge-available';
                tbody.innerHTML += `<tr>
                    <td>${b.book_id}</td>
                    <td><strong>${b.title}</strong></td>
                    <td>${b.author}</td>
                    <td><span class="badge ${statusClass}">${b.available_copies}/${b.total_copies}</span></td>
                </tr>`;
            });
        }
    }
}

// Smooth counter animation
function animateCounter(elementId, targetValue) {
    const el = document.getElementById(elementId);
    const start = parseInt(el.textContent) || 0;
    const duration = 600;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // ease out cubic
        const current = Math.round(start + (targetValue - start) * eased);
        el.textContent = current;
        if (progress < 1) requestAnimationFrame(update);
    }

    requestAnimationFrame(update);
}

// ============================================
// Records Panel
// ============================================
async function loadAllRecords() {
    await Promise.all([loadStudents(), loadBooks(), loadIssuedBooks()]);
}

async function loadStudents() {
    const result = await apiCall('/api/students');
    const tbody = document.querySelector('#students-table tbody');
    tbody.innerHTML = '';
    if (result.success && result.data.length > 0) {
        result.data.forEach(s => {
            tbody.innerHTML += `<tr>
                <td><strong>${s.roll_number}</strong></td>
                <td>${s.name}</td>
                <td>${s.department}</td>
                <td>${s.division}</td>
            </tr>`;
        });
    } else {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="4">No students found</td></tr>';
    }
}

async function loadBooks() {
    const result = await apiCall('/api/books');
    const tbody = document.querySelector('#books-table tbody');
    tbody.innerHTML = '';
    if (result.success && result.data.length > 0) {
        result.data.forEach(b => {
            let statusClass, statusText;
            if (b.available_copies === 0) {
                statusClass = 'badge-out'; statusText = 'Unavailable';
            } else if (b.available_copies <= 1) {
                statusClass = 'badge-low'; statusText = 'Low';
            } else {
                statusClass = 'badge-available'; statusText = 'Available';
            }
            tbody.innerHTML += `<tr>
                <td>${b.book_id}</td>
                <td><strong>${b.title}</strong></td>
                <td>${b.author}</td>
                <td>${b.total_copies}</td>
                <td>${b.available_copies}</td>
                <td><span class="badge ${statusClass}">${statusText}</span></td>
            </tr>`;
        });
    } else {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No books found</td></tr>';
    }
}

async function loadIssuedBooks() {
    const result = await apiCall('/api/issued');
    const tbody = document.querySelector('#issued-table tbody');
    tbody.innerHTML = '';
    if (result.success && result.data.length > 0) {
        result.data.forEach(r => {
            const issueDate = new Date(r.issue_date).toLocaleDateString();
            const dueDate = new Date(r.due_date).toLocaleDateString();
            let statusBadge;

            if (r.return_date) {
                statusBadge = `<span class="badge badge-returned">Returned</span>`;
            } else {
                const now = new Date();
                const due = new Date(r.due_date);
                if (now > due) {
                    statusBadge = `<span class="badge badge-overdue">Overdue</span>`;
                } else {
                    statusBadge = `<span class="badge badge-active">Active</span>`;
                }
            }

            tbody.innerHTML += `<tr>
                <td>${r.issue_id}</td>
                <td><strong>${r.roll_number}</strong></td>
                <td>${r.student_name}</td>
                <td>${r.book_title}</td>
                <td>${issueDate}</td>
                <td>${dueDate}</td>
                <td>${statusBadge}</td>
            </tr>`;
        });
    } else {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="7">No issue records found</td></tr>';
    }
}

// Records tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        const tabId = btn.getAttribute('data-tab');
        document.getElementById(tabId).classList.add('active');
    });
});

// ============================================
// Form Handlers
// ============================================

// Add Student
document.getElementById('add-student-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('add-student-btn');
    btn.classList.add('loading');

    const data = {
        roll_number: document.getElementById('student-roll').value.trim(),
        name: document.getElementById('student-name').value.trim(),
        department: document.getElementById('student-dept').value.trim(),
        division: document.getElementById('student-div').value.trim()
    };

    const result = await apiCall('/api/student/add', 'POST', data);

    if (result.success) {
        showToast(result.message, 'success');
        e.target.reset();
    } else {
        showToast(result.message, 'error');
    }

    btn.classList.remove('loading');
});

// Add Book
document.getElementById('add-book-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('add-book-btn');
    btn.classList.add('loading');

    const data = {
        title: document.getElementById('book-title').value.trim(),
        author: document.getElementById('book-author').value.trim(),
        total_copies: parseInt(document.getElementById('book-copies').value)
    };

    const result = await apiCall('/api/books/add', 'POST', data);

    if (result.success) {
        showToast(result.message, 'success');
        e.target.reset();
    } else {
        showToast(result.message, 'error');
    }

    btn.classList.remove('loading');
});

// Issue Book
document.getElementById('issue-book-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('issue-book-btn');
    const resultBox = document.getElementById('issue-result');
    btn.classList.add('loading');

    const data = {
        roll_number: document.getElementById('issue-roll').value.trim(),
        book_id: parseInt(document.getElementById('issue-bookid').value),
        department: document.getElementById('issue-dept').value.trim(),
        division: document.getElementById('issue-div').value.trim()
    };

    const result = await apiCall('/api/issue', 'POST', data);

    resultBox.classList.remove('hidden', 'success', 'error');
    if (result.success) {
        resultBox.classList.add('success');
        resultBox.innerHTML = `
            <strong>✓ Book Issued Successfully</strong><br>
            <span>Student: ${result.details.student}</span><br>
            <span>Book: ${result.details.book}</span><br>
            <span>Due Date: ${result.details.due_date}</span>
        `;
        showToast(result.message, 'success');
        e.target.reset();
    } else {
        resultBox.classList.add('error');
        resultBox.innerHTML = `<strong>✕ Error:</strong> ${result.message}`;
        showToast(result.message, 'error');
    }

    btn.classList.remove('loading');
});

// Return Book
document.getElementById('return-book-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('return-book-btn');
    const resultBox = document.getElementById('return-result');
    btn.classList.add('loading');

    const data = {
        roll_number: document.getElementById('return-roll').value.trim(),
        book_id: parseInt(document.getElementById('return-bookid').value)
    };

    const result = await apiCall('/api/return', 'POST', data);

    resultBox.classList.remove('hidden', 'success', 'error');
    if (result.success) {
        resultBox.classList.add('success');
        let overdueNote = result.details.was_overdue ? '<br><span style="color: var(--accent-amber);">⚠ This book was returned after the due date.</span>' : '';
        resultBox.innerHTML = `
            <strong>✓ Book Returned Successfully</strong><br>
            <span>Student: ${result.details.student}</span><br>
            <span>Book: ${result.details.book}</span><br>
            <span>Return Date: ${result.details.return_date}</span>
            ${overdueNote}
        `;
        showToast(result.message, 'success');
        e.target.reset();
    } else {
        resultBox.classList.add('error');
        resultBox.innerHTML = `<strong>✕ Error:</strong> ${result.message}`;
        showToast(result.message, 'error');
    }

    btn.classList.remove('loading');
});

// ============================================
// Initial Load
// ============================================
// Student Info Lookup
document.getElementById('student-info-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('search-student-btn');
    const resultDiv = document.getElementById('student-info-result');
    const roll = document.getElementById('search-student-roll').value.trim();
    
    btn.classList.add('loading');
    
    const result = await apiCall(`/api/student/${roll}`);
    
    if (result.success) {
        document.getElementById('info-student-name').textContent = result.data.student.name;
        document.getElementById('info-student-roll').textContent = result.data.student.roll_number;
        document.getElementById('info-student-dept').textContent = result.data.student.department;
        document.getElementById('info-student-div').textContent = result.data.student.division;
        
        const tbody = document.querySelector('#student-info-issued-table tbody');
        tbody.innerHTML = '';
        
        if (result.data.issued_books.length > 0) {
            result.data.issued_books.forEach(b => {
                const issueDate = new Date(b.issue_date).toLocaleDateString();
                const dueDate = new Date(b.due_date).toLocaleDateString();
                let statusBadge;
                if (b.return_date) {
                    statusBadge = `<span class="badge badge-returned">Returned</span>`;
                } else {
                    const now = new Date();
                    const due = new Date(b.due_date);
                    if (now > due) {
                        statusBadge = `<span class="badge badge-overdue">Overdue</span>`;
                    } else {
                        statusBadge = `<span class="badge badge-active">Active</span>`;
                    }
                }
                
                tbody.innerHTML += `<tr>
                    <td>${b.issue_id}</td>
                    <td>${b.book_id}</td>
                    <td><strong>${b.title}</strong><br><small class="text-muted">${b.author}</small></td>
                    <td>${issueDate}</td>
                    <td>${dueDate}</td>
                    <td>${statusBadge}</td>
                </tr>`;
            });
        } else {
            tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No books issued to this student</td></tr>';
        }
        
        resultDiv.style.display = 'block';
        showToast('Student found successfully.', 'success');
    } else {
        resultDiv.style.display = 'none';
        showToast(result.message, 'error');
    }
    
    btn.classList.remove('loading');
});

document.addEventListener('DOMContentLoaded', () => {
    loadDashboard();
});
