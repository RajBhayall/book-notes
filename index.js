import express from "express";
import session from "express-session";
import bcrypt from "bcrypt";
import db from "./db.js";

const app = express();
const port = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  next();
}

function redirectIfLoggenIn(req, res, next){
  if(req.session.user){
    return res.redirect("/");
  }
  next();
}

app.use(
  session({
    secret: "super-secret-key-change-this",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24, // 1 day
    },
  })
);

app.get("/session-test", (req, res) => {
  if (!req.session.views) {
    req.session.views = 1;
  } else {
    req.session.views++;
  }
  res.send(`session views: ${req.session.views}`);
});

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

app.set("view engine", "ejs");

app.get("/register", redirectIfLoggenIn, (req, res) => {
  res.render("register");
});

app.post("/register", async (req, res) => {
  const { email, password } = req.body;

  try {
    const existingUser = await db.query(
      "SELECT FROM users WHERE email = $1", [email]
    );

    if (existingUser.rows.length > 0) {
      return res.render("error", {
        message: "Email already registered."
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await db.query(
      `INSERT INTO users (email, password_hash)
    VALUES ($1, $2)
    RETURNING id, email`,
      [email, passwordHash]
    );

    req.session.user = {
      id: result.rows[0].id,
      email: result.rows[0].email,
    };

    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.render("error", {
      message: "Registration failed! Please try again.",
    });
  }
});

app.get("/login", redirectIfLoggenIn, (req, res) => {
  res.render("login");
})

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await db.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (result.rows.length === 0) {
      return res.render("error", {
        message: "Invalid email or password.",
      });
    }

    const user = result.rows[0];

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.render("error", {
        message: "Invalid email or password.",
      });
    }

    // Login successful → create session
    req.session.user = {
      id: user.id,
      email: user.email,
    };

    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.render("error", {
      message: "Login failed. Please try again.",
    });
  }
});

app.post("/logout", (req, res) =>{
  req.session.destroy( err => {
    if(err){
      console.error(err);
      return res.render("error", {
        message: "Could not log out! Please try again."
      });
    }
    res.clearCookie("connect.sid");
    res.redirect("/login");
  }); 
});


app.get("/db-test", async (req, res) => {
  try {
    const result = await db.query("SELECT NOW()");
    res.send(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Database error");
  }
});

app.get("/", requireLogin, async (req, res) => {
  const sort = req.query.sort;

  let orderBy = "created_at DESC";

  if (sort === "rating") {
    orderBy = "Rating DESC NULLS LAST";
  } else if (sort === "date") {
    orderBy = "date_read DESC NULLS LAST";
  }

  try {
    const result = await db.query(`SELECT * FROM books WHERE 
      user_id = $1
      ORDER BY ${orderBy}`,
    [req.session.user.id]
  );
    res.render("index", { books: result.rows, sort });
  } catch (err) {
    console.error(err);
    res.status(500).send("Database error");
  }
});

app.get("/books/new", requireLogin, (req, res) => {
  res.render("new");
});

app.post("/books", requireLogin, async (req, res) => {
  const { title, author, isbn, rating, date_read, notes } = req.body;

  try {
    await db.query(
      `INSERT INTO books (title, author, isbn, rating, date_read, notes, user_id)
   VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        title,
        author,
        isbn,
        rating || null,
        date_read || null,
        notes,
        req.session.user.id,
      ]
    );

    res.redirect("/");
  } catch (err) {
    console.err(err);
    res.status(500).send("Error saving Book");
  }
});

app.get("/books/:id/edit", requireLogin, async (req, res) => {
  const id = req.params.id;

  try {
    const result = await db.query(
      "SELECT * FROM books WHERE id = $1 AND user_id = $2",
      [id, req.session.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).send("Book not found");
    }

    res.render("edit", { book: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).render("error", {
      message: "Database error. Please try again later.",
    });
  }
});


app.post("/books/:id/edit", requireLogin, async (req, res) => {
  const id = req.params.id;
  const { title, author, isbn, rating, date_read, notes } = req.body;

  try {
    await db.query(
      `UPDATE books
       SET title = $1,
           author = $2,
           isbn = $3,
           rating = $4,
           date_read = $5,
           notes = $6
       WHERE id = $7`,
      [
        title,
        author,
        isbn,
        rating || null,
        date_read || null,
        notes,
        id,
      ]
    );

    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error updating book");
  }
});

app.post("/books/:id/delete", requireLogin, async (req, res) => {
  const id = req.params.id;

  try {
    await db.query("DELETE FROM books WHERE id = $1 AND user_id = $2", [id, req.session.user.id]);
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error deleting book");
  }
});



app.listen(port, () => {
  console.log(`PAIN | Server running on http://localhost:${port}`);
});