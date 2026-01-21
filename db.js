import pg from "pg";

const db = new pg.Pool({
    user: "postgres",
    host: "localhost",
    database: "book_notes",
    password: "Pain@2004",
    port: 5432
});

export default db;