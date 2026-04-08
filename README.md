# Library Management System

A full-stack, responsive Library Management System built with Node.js, Express, MySQL, HTML, CSS, and Vanilla JavaScript.

## Features

- **Dashboard:** At-a-glance analytics with a beautiful UI.
- **Manage Students:** Add and view registered students.
- **Manage Inventory:** Add books and monitor available copies.
- **Issue & Return Books:** Manage library transactions with automatic due-date calculation. 
- **Dark Mode UI:** A modern, premium user interface with dynamic counters and smooth transitions.

## Prerequisites

- **Node.js** (v14 or higher)
- **MySQL Server**

## Installation & Setup

1. **Install Dependencies**
   Run the following command in the project directory:
   ```bash
   npm install
   ```

2. **Database Configuration**
   - Open your MySQL client or MySQL Workbench.
   - Run the SQL script found in `database_setup.sql` to create the `library_management` database and the required tables (`students`, `books`, `issued_books`). This script also inserts sample data.
   - Open `server.js` and modify the `dbConfig` object (around line 16) with your MySQL credentials. Change `password: 'root'` to your actual MySQL root user password.

3. **Start the Server**
   Start the application by running:
   ```bash
   npm start
   ```

4. **Access the Application**
   Open your browser and navigate to `http://localhost:3000`.

## Tech Stack

- **Frontend:** HTML5, CSS3 (Vanilla), JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MySQL (using `mysql2/promise`)
