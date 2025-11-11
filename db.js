const mysql = require('mysql');
require('dotenv').config();

// Create a MySQL connection pool
const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE, 
  connectionLimit: 10 
});


db.getConnection((err, connection) => {
  if (err) {
    console.error(' MySQL Connection Failed:', err.message);
  } else {
    console.log(' MySQL Connected Successfully to:', process.env.DB_DATABASE);
    connection.release();
  }
});

module.exports = db;
