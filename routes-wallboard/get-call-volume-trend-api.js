const express = require("express");
const db = require("../db");

const router = express.Router();

router.get("/", (req, res) => {
  const sql = "SELECT * FROM call_volume_trend ORDER BY created_at DESC LIMIT 10";

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching call volume trend:", err);
      return res.status(500).json({ error: "Database query error" });
    }
    res.json(results);
  });
});

module.exports = router;
