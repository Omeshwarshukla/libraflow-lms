require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ============================================
// Database Configuration
// ============================================
const dbConfig = {
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'omshukla12',
    database: process.env.DB_NAME || 'library_management'
};

// Cloud databases like Aiven strictly require an SSL connection.
// If we are connecting to a remote host, automatically attach the SSL config!
if (process.env.DB_HOST && process.env.DB_HOST !== '127.0.0.1' && process.env.DB_HOST !== 'localhost') {
    dbConfig.ssl = {
        rejectUnauthorized: false
    };
}

async function getConnection() {
    return await mysql.createConnection(dbConfig);
}

// ============================================
// API Routes
// ============================================

// ---------- Student Routes ----------

// Add a new student
app.post('/api/student/add', async (req, res) => {
    const { roll_number, name, department, division } = req.body;
    if (!roll_number || !name || !department || !division) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            'INSERT INTO students (roll_number, name, department, division) VALUES (?, ?, ?, ?)',
            [roll_number, name, department, division]
        );
        res.json({ success: true, message: `Student "${name}" added successfully.` });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            res.status(409).json({ success: false, message: 'A student with this roll number already exists.' });
        } else {
            console.error('Error adding student:', err);
            res.status(500).json({ success: false, message: 'Server error while adding student: ' + err.message });
        }
    } finally {
        if (conn) await conn.end();
    }
});

// Get all students
app.get('/api/students', async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const [rows] = await conn.execute('SELECT * FROM students ORDER BY roll_number');
        res.json({ success: true, data: rows });
    } catch (err) {
        console.error('Error fetching students:', err);
        res.status(500).json({ success: false, message: 'Server error while fetching students.' });
    } finally {
        if (conn) await conn.end();
    }
});

// Get a specific student and their issued books
app.get('/api/student/:roll_number', async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const [students] = await conn.execute('SELECT * FROM students WHERE roll_number = ?', [req.params.roll_number]);
        if (students.length === 0) {
            return res.status(404).json({ success: false, message: 'Student not found.' });
        }

        const [issues] = await conn.execute(`
            SELECT ib.issue_id, ib.book_id, b.title, b.author, ib.issue_date, ib.due_date, ib.return_date
            FROM issued_books ib
            JOIN books b ON ib.book_id = b.book_id
            WHERE ib.roll_number = ?
            ORDER BY ib.issue_date DESC
        `, [req.params.roll_number]);

        res.json({ success: true, data: { student: students[0], issued_books: issues } });
    } catch (err) {
        console.error('Error fetching student details:', err);
        res.status(500).json({ success: false, message: 'Server error while fetching student details.' });
    } finally {
        if (conn) await conn.end();
    }
});

// ---------- Book Routes ----------

// Add a new book
app.post('/api/books/add', async (req, res) => {
    const { title, author, total_copies } = req.body;
    if (!title || !author || !total_copies) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    let conn;
    try {
        conn = await getConnection();
        const [result] = await conn.execute(
            'INSERT INTO books (title, author, total_copies, available_copies) VALUES (?, ?, ?, ?)',
            [title, author, parseInt(total_copies), parseInt(total_copies)]
        );
        res.json({ success: true, message: `Book "${title}" added with ID: ${result.insertId}.` });
    } catch (err) {
        console.error('Error adding book:', err);
        res.status(500).json({ success: false, message: 'Server error while adding book.' });
    } finally {
        if (conn) await conn.end();
    }
});

// Get all books
app.get('/api/books', async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const [rows] = await conn.execute('SELECT * FROM books ORDER BY book_id');
        res.json({ success: true, data: rows });
    } catch (err) {
        console.error('Error fetching books:', err);
        res.status(500).json({ success: false, message: 'Server error while fetching books.' });
    } finally {
        if (conn) await conn.end();
    }
});

// ---------- Issue Book Route ----------

app.post('/api/issue', async (req, res) => {
    const { roll_number, book_id, department, division } = req.body;
    if (!roll_number || !book_id || !department || !division) {
        return res.status(400).json({ success: false, message: 'Roll number, Book ID, Department, and Division are required.' });
    }
    let conn;
    try {
        conn = await getConnection();

        // Verify student exists and details match
        const [students] = await conn.execute('SELECT * FROM students WHERE roll_number = ?', [roll_number]);
        if (students.length === 0) {
            return res.status(404).json({ success: false, message: 'Student not found.' });
        }

        const student = students[0];
        if (student.department.toLowerCase() !== department.toLowerCase() || student.division.toLowerCase() !== division.toLowerCase()) {
            return res.status(400).json({ success: false, message: 'The department and division do not match the registered student details.' });
        }

        // Verify book exists and has available copies
        const [books] = await conn.execute('SELECT * FROM books WHERE book_id = ?', [parseInt(book_id)]);
        if (books.length === 0) {
            return res.status(404).json({ success: false, message: 'Book not found.' });
        }
        if (books[0].available_copies <= 0) {
            return res.status(400).json({ success: false, message: 'No copies available for this book.' });
        }

        // Check if this student already has this book issued (and not returned)
        const [existing] = await conn.execute(
            'SELECT * FROM issued_books WHERE roll_number = ? AND book_id = ? AND return_date IS NULL',
            [roll_number, parseInt(book_id)]
        );
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'This book is already issued to this student.' });
        }

        // Issue the book
        await conn.execute(
            'INSERT INTO issued_books (roll_number, book_id) VALUES (?, ?)',
            [roll_number, parseInt(book_id)]
        );

        // Decrement available copies
        await conn.execute(
            'UPDATE books SET available_copies = available_copies - 1 WHERE book_id = ?',
            [parseInt(book_id)]
        );

        const issueDate = new Date();
        const dueDate = new Date(issueDate);
        dueDate.setDate(dueDate.getDate() + 14);

        res.json({
            success: true,
            message: `Book "${books[0].title}" issued to "${students[0].name}".`,
            details: {
                student: students[0].name,
                book: books[0].title,
                issue_date: issueDate.toISOString().split('T')[0],
                due_date: dueDate.toISOString().split('T')[0]
            }
        });
    } catch (err) {
        console.error('Error issuing book:', err);
        res.status(500).json({ success: false, message: 'Server error while issuing book.' });
    } finally {
        if (conn) await conn.end();
    }
});

// ---------- Return Book Route ----------

app.post('/api/return', async (req, res) => {
    const { roll_number, book_id } = req.body;
    if (!roll_number || !book_id) {
        return res.status(400).json({ success: false, message: 'Roll number and Book ID are required.' });
    }
    let conn;
    try {
        conn = await getConnection();

        // Find the active issue record
        const [issues] = await conn.execute(
            'SELECT ib.*, b.title, s.name FROM issued_books ib JOIN books b ON ib.book_id = b.book_id JOIN students s ON ib.roll_number = s.roll_number WHERE ib.roll_number = ? AND ib.book_id = ? AND ib.return_date IS NULL',
            [roll_number, parseInt(book_id)]
        );

        if (issues.length === 0) {
            return res.status(404).json({ success: false, message: 'No active issue record found for this student and book.' });
        }

        const returnDate = new Date().toISOString().split('T')[0];

        // Update return date
        await conn.execute(
            'UPDATE issued_books SET return_date = ? WHERE issue_id = ?',
            [returnDate, issues[0].issue_id]
        );

        // Increment available copies
        await conn.execute(
            'UPDATE books SET available_copies = available_copies + 1 WHERE book_id = ?',
            [parseInt(book_id)]
        );

        const dueDate = new Date(issues[0].due_date);
        const today = new Date();
        const isOverdue = today > dueDate;

        res.json({
            success: true,
            message: `Book "${issues[0].title}" returned by "${issues[0].name}".`,
            details: {
                student: issues[0].name,
                book: issues[0].title,
                return_date: returnDate,
                was_overdue: isOverdue
            }
        });
    } catch (err) {
        console.error('Error returning book:', err);
        res.status(500).json({ success: false, message: 'Server error while returning book.' });
    } finally {
        if (conn) await conn.end();
    }
});

// ---------- Records Routes ----------

// Get all issued books (with student and book details)
app.get('/api/issued', async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const [rows] = await conn.execute(`
            SELECT ib.issue_id, ib.roll_number, s.name AS student_name, s.department,
                   ib.book_id, b.title AS book_title, b.author,
                   ib.issue_date, ib.due_date, ib.return_date
            FROM issued_books ib
            JOIN students s ON ib.roll_number = s.roll_number
            JOIN books b ON ib.book_id = b.book_id
            ORDER BY ib.issue_date DESC
        `);
        res.json({ success: true, data: rows });
    } catch (err) {
        console.error('Error fetching issued books:', err);
        res.status(500).json({ success: false, message: 'Server error while fetching records.' });
    } finally {
        if (conn) await conn.end();
    }
});

// Dashboard stats
app.get('/api/stats', async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const [[studentCount]] = await conn.execute('SELECT COUNT(*) as count FROM students');
        const [[bookCount]] = await conn.execute('SELECT COUNT(*) as count FROM books');
        const [[issuedCount]] = await conn.execute('SELECT COUNT(*) as count FROM issued_books WHERE return_date IS NULL');
        const [[overdueCount]] = await conn.execute('SELECT COUNT(*) as count FROM issued_books WHERE return_date IS NULL AND due_date < CURRENT_DATE');
        res.json({
            success: true,
            data: {
                total_students: studentCount.count,
                total_books: bookCount.count,
                active_issues: issuedCount.count,
                overdue_books: overdueCount.count
            }
        });
    } catch (err) {
        console.error('Error fetching stats:', err);
        res.status(500).json({ success: false, message: 'Server error while fetching stats.' });
    } finally {
        if (conn) await conn.end();
    }
});

// ============================================
// Start Server
// ============================================
app.listen(PORT, () => {
    console.log(`\n📚 Library Management System running at http://localhost:${PORT}\n`);
});
