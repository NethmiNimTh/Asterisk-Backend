const express = require("express");
const db = require("../db");

const router = express.Router();

router.get("/", (req, res) => {
  const sql = "SELECT * FROM wallboard_summary ORDER BY updated_at DESC LIMIT 1";

  db.query(sql, (err, result) => {
    if (err) {
      console.error("Error fetching summary:", err);
      return res.status(500).json({ error: "Database query error" });
    }
    res.json(result[0] || {});
  });
});

module.exports = router;
