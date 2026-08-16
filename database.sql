-- ClassSync CAMS Database Schema
-- SQLite-compatible SQL

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    user_id INTEGER PRIMARY KEY AUTO INCREMENT,
    role TEXT NOT NULL CHECK(role IN ('teacher', 'student')),
    last_name TEXT NOT NULL,
    first_name TEXT NOT NULL,
    middle_name TEXT DEFAULT 'N/A',
    email TEXT,
    student_id TEXT,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(email),
    UNIQUE(student_id)
);

CREATE TABLE IF NOT EXISTS classes (
    class_id INTEGER PRIMARY KEY AUTO INCREMENT,
    class_name TEXT NOT NULL,
    teacher_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (teacher_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS class_students (
    class_student_id INTEGER PRIMARY KEY AUTO INCREMENT,
    class_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(class_id, student_id),
    FOREIGN KEY (class_id) REFERENCES classes(class_id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attendance_records (
    attendance_id INTEGER PRIMARY KEY AUTO INCREMENT,
    class_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    attendance_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('present', 'late', 'absent')),
    marked_by INTEGER,
    marked_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(class_id, student_id, attendance_date),
    FOREIGN KEY (class_id) REFERENCES classes(class_id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (marked_by) REFERENCES users(user_id) ON DELETE SET NULL
);

-- Sample teacher account
INSERT OR IGNORE INTO users (user_id, role, last_name, first_name, middle_name, email, student_id, password_hash)
VALUES (
    1,
    'teacher',
    'Admin',
    'Teacher',
    'N/A',
    'teacher@classsync.com',
    NULL,
    'teacher123'
);

-- Sample student account
INSERT OR IGNORE INTO users (user_id, role, last_name, first_name, middle_name, email, student_id, password_hash)
VALUES (
    2,
    'student',
    'Student',
    'Demo',
    'N/A',
    'studentdemo@gmail.com',
    '01-0001-000001',
    'student123'
);

INSERT OR IGNORE INTO classes (class_id, class_name, teacher_id)
VALUES (1, 'Bsit2-7', 1);

INSERT OR IGNORE INTO class_students (class_id, student_id)
VALUES (1, 2);
