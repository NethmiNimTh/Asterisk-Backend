const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');


router.post('/AddCommentCDR', (req, res) => {
    const { method, user_id, destination_number, comment } = req.body;
    console.log('Received query parameters:', { method, user_id, destination_number, comment });

    const sqlCreateTable = `
        CREATE TABLE IF NOT EXISTS asterisk_cdr_rports.comments (
            id INT AUTO_INCREMENT PRIMARY KEY,
            destination_number VARCHAR(255) NOT NULL,
            comment TEXT NOT NULL,
            user_id INT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );`;

    const sqlAddComment = `INSERT INTO asterisk_cdr_rports.comments (destination_number, comment, user_id ) VALUES (?,?,?);`;

    // 🛠 First ensure table exists
    db.query(sqlCreateTable, (err) => {
        if (err) {
            console.error('Error creating comments table:', err);
            return res.status(500).json({ message: 'Failed to create comments table' });
        }

        if (method === 'COMMENT') {
            db.query(sqlAddComment, [destination_number, comment, user_id], (err, result) => {
                if (err) {
                    console.error('Error adding comment:', err);
                    return res.status(500).json({ message: 'Failed to add comment' });
                }

                console.log('Comment added successfully:', result);
                return res.status(200).json({ message: 'Comment added successfully' });
            });
            return;
        }
    });
});

router.delete('/DeleteCommentCDR', (req, res) => {
    const { method, destination_number } = req.query;
    console.log('Received query parameters:', { method, destination_number });

    const sqlDeleteComment = `DELETE FROM asterisk_cdr_rports.comments WHERE destination_number = ?;`;

    if (method === 'DELETE' && destination_number) {
        const sqlDeleteComment = `DELETE FROM asterisk_cdr_rports.comments WHERE destination_number = ?;`;
        db.query(sqlDeleteComment, [destination_number], (err, result) => {
            if (err) {
                console.error('Error deleting comment:', err);
                return res.status(500).json({ message: 'Failed to delete comment' });
            }

            console.log('Comment deleted successfully:', result);
            return res.status(200).json({ message: 'Comment deleted successfully' });
        });
    } else {
        return res.status(400).json({ message: 'Invalid request parameters' });
    }
});

router.put('/UpdateCommentCDR', (req, res) => {
    const { method, destination_number, comment } = req.body;
    console.log('Received query parameters:', { method, destination_number, comment });

    const sqlUpdateComment = `UPDATE asterisk_cdr_rports.comments SET comment = ? WHERE destination_number = ?;`;

    if (method === 'UPDATE' && destination_number && comment) {
        db.query(sqlUpdateComment, [comment, destination_number], (err, result) => {
            if (err) {
                console.error('Error updating comment:', err);
                return res.status(500).json({ message: 'Failed to update comment' });
            }

            console.log('Comment updated successfully:', result);
            return res.status(200).json({ message: 'Comment updated successfully' });
        });
    } else {
        return res.status(400).json({ message: 'Invalid request parameters' });
    }
}); 





module.exports = router;