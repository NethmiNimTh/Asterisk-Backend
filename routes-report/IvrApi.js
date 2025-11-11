// IvrApi.js
const express = require("express");
const router = express.Router();
const db = require("../db");

// ✅ Format date helper
function formatDate(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const seconds = String(d.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

// ✅ API route
router.get("/", (req, res) => {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: "startDate and endDate are required" });
  }

  const formattedStartDate = formatDate(startDate);
  const formattedEndDate = formatDate(endDate);

  const sqlGet = `
    SELECT 
      C.calldate, 
      C.src, 
      C.dcontext,
      CONCAT_WS(' ', U.firstName, C.disposition) AS agent,
      C.duration, 
      C.disposition, 
      C.uniqueid AS destination_number, 
      C.dst AS userfiled 
    FROM asterisk.cdr C
    LEFT JOIN asterisk_cdr_rports.users U 
      ON SUBSTRING_INDEX(SUBSTRING_INDEX(C.dstchannel, '-', 1), '/', -1) = U.extension
    WHERE channel LIKE '%gw-oneaccess%' 
      AND (C.calldate BETWEEN ? AND ? )
    ORDER BY calldate DESC;
  `;

  db.query(sqlGet, [formattedStartDate, formattedEndDate], (err, result) => {
    if (err) {
      console.error("Error fetching data:", err);
      return res.status(500).json({ error: "Error fetching data" });
    }

    // ✅ Format response safely
    const data = result.map(entry => ({
      ...entry,
      calldate: formatDate(entry.calldate),
    }));

    res.status(200).json(data);
  });
});

module.exports = router;
