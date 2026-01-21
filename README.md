A full-stack web application that allows users to maintain a personal digital library of books they’ve read.
Users can register, log in, and securely manage their own book collections with ratings, notes, and cover images.

This project demonstrates backend development with Node.js, Express, PostgreSQL, session-based authentication, CRUD operations, and public API integration.


🚀 Getting Started (Local Setup)
1️⃣ Clone the Repository
git clone <your-github-repo-url>
cd book-notes-capstone

2️⃣ Install Dependencies
npm install


3️⃣ Set Up PostgreSQL

Create database:

CREATE DATABASE book_notes;

Create tables:

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE books (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT,
  isbn TEXT,
  rating INT CHECK (rating >= 1 AND rating <= 10),
  date_read DATE,
  notes TEXT,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


4️⃣ Configure Database Connection

Update credentials in db.js:

const db = new pg.Pool({
  user: "postgres",
  host: "localhost",
  database: "book_notes",
  password: "YOUR_PASSWORD",
  port: 5432,
});


▶️ Running the Application
npm run dev


Open browser:
http://localhost:3000


🔐 Authentication Flow

Users must log in to access the app
Sessions persist across refresh
Logout securely clears session
All book routes are protected
Users cannot access other users’ data


📌 Design Decisions

Session-based authentication chosen for simplicity and clarity
No OAuth / JWT to keep scope focused and explainable
Server-side rendering (EJS) for straightforward data flow
Database-level sorting for correctness and performance
Minimal UI animations to maintain readability


🎯 Learning Outcomes

This project demonstrates:
Full CRUD with PostgreSQL
Database relationships & foreign keys
Secure authentication practices
Express middleware usage
Public API integration
Clean, maintainable project structure


🧑‍💻 Author
Raj Bhayal
Final Year Computer Science Engineering Student


📄 License
This project is for educational purposes.