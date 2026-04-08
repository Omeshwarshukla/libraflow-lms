-- ============================================
-- Library Management System - Database Setup
-- ============================================

-- Create the database
CREATE DATABASE IF NOT EXISTS library_management;

USE library_management;

-- ============================================
-- 1. Students Table
-- ============================================
CREATE TABLE IF NOT EXISTS students (
    roll_number VARCHAR(20) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    department VARCHAR(50) NOT NULL,
    division VARCHAR(10) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- 2. Books Table
-- ============================================
CREATE TABLE IF NOT EXISTS books (
    book_id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    author VARCHAR(100) NOT NULL,
    total_copies INT NOT NULL DEFAULT 1,
    available_copies INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CHECK (available_copies >= 0),
    CHECK (
        available_copies <= total_copies
    )
);

-- ============================================
-- 3. Issued Books Table
-- ============================================
CREATE TABLE IF NOT EXISTS issued_books (
    issue_id INT AUTO_INCREMENT PRIMARY KEY,
    roll_number VARCHAR(20) NOT NULL,
    book_id INT NOT NULL,
    issue_date DATE NOT NULL DEFAULT(CURRENT_DATE),
    due_date DATE NOT NULL DEFAULT(
        DATE_ADD(CURRENT_DATE, INTERVAL 14 DAY)
    ),
    return_date DATE DEFAULT NULL,
    FOREIGN KEY (roll_number) REFERENCES students (roll_number) ON DELETE CASCADE,
    FOREIGN KEY (book_id) REFERENCES books (book_id) ON DELETE CASCADE
);

-- ============================================
-- Sample Seed Data
-- ============================================

-- Sample Students
INSERT INTO
    students (
        roll_number,
        name,
        department,
        division
    )
VALUES (
        'CS101',
        'Aarav Sharma',
        'Computer Science',
        'A'
    ),
    (
        'CS102',
        'Priya Patel',
        'Computer Science',
        'A'
    ),
    (
        'EC201',
        'Rohan Mehta',
        'Electronics',
        'B'
    ),
    (
        'ME301',
        'Sneha Kulkarni',
        'Mechanical',
        'A'
    ),
    (
        'IT401',
        'Vikram Desai',
        'Information Technology',
        'B'
    );

-- Sample Books
INSERT INTO
    books (
        title,
        author,
        total_copies,
        available_copies
    )
VALUES (
        'Introduction to Algorithms',
        'Thomas H. Cormen',
        5,
        5
    ),
    (
        'Database System Concepts',
        'Abraham Silberschatz',
        3,
        3
    ),
    (
        'Operating System Concepts',
        'Abraham Silberschatz',
        4,
        4
    ),
    (
        'Computer Networks',
        'Andrew S. Tanenbaum',
        3,
        3
    ),
    (
        'Clean Code',
        'Robert C. Martin',
        2,
        2
    ),
    (
        'Design Patterns',
        'Erich Gamma',
        2,
        2
    ),
    (
        'The Pragmatic Programmer',
        'Andrew Hunt',
        3,
        3
    ),
    (
        'Structure and Interpretation of Computer Programs',
        'Harold Abelson',
        2,
        2
    ),
    (
        'Data Science for Business',
        'Foster Provost',
        4,
        4
    ),
    (
        'Calculus: Early Transcendentals',
        'James Stewart',
        6,
        6
    ),
    (
        'University Physics',
        'Hugh D. Young',
        5,
        5
    ),
    (
        'Machine Learning',
        'Tom M. Mitchell',
        3,
        3
    ),
    (
        'Artificial Intelligence',
        'Peter Norvig',
        2,
        2
    );

-- Extended Sample Students (Engineering)
INSERT IGNORE INTO students (roll_number, name, department, division) VALUES 
    ('CIVIL501', 'Arjun Verma', 'Civil Engineering', 'A'), 
    ('AERO601', 'Neha Singh', 'Aerospace Engineering', 'B');

-- Extended Sample Books (Engineering)
INSERT IGNORE INTO books (book_id, title, author, total_copies, available_copies) VALUES 
    (101, 'Engineering Mechanics', 'S.S. Bhavikatti', 5, 4), 
    (102, 'Aerodynamics for Engineers', 'John J. Bertin', 3, 2);

-- Sample Issue Records (Issued to Engineering Students)
INSERT INTO issued_books (roll_number, book_id, issue_date, due_date) VALUES 
    ('CIVIL501', 101, CURRENT_DATE, DATE_ADD(CURRENT_DATE, INTERVAL 14 DAY)), 
    ('AERO601', 102, CURRENT_DATE, DATE_ADD(CURRENT_DATE, INTERVAL 14 DAY));