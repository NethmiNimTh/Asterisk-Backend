const express = require("express");
const db = require("../db");

const router = express.Router();

router.get("/", (req, res) => {
  const sql = "SELECT * FROM service_level ORDER BY updated_at DESC";

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching service level:", err);
      return res.status(500).json({ error: "Database query error" });
    }
    res.json(results);
  });
});

module.exports = router;
