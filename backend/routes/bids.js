const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

function createBidsRouter(io) {
  const router = express.Router();

  router.post('/bids', authenticateToken, async (req, res) => {
    const { item_id, bid_amount } = req.body;
    const bidder_id = req.user.userId;
    const numericBid = Number(bid_amount);

    if (!item_id || !Number.isFinite(numericBid) || numericBid <= 0) {
      return res.status(400).json({ message: 'Valid item_id and positive bid_amount are required' });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Lock the item row so concurrent bids cannot race on current_price.
      const [items] = await connection.execute(
        'SELECT * FROM items WHERE item_id = ? FOR UPDATE',
        [item_id]
      );

      if (items.length === 0 || items[0].status !== 'active') {
        await connection.rollback();
        return res.status(404).json({ message: 'Item not found or auction ended' });
      }

      const item = items[0];

      if (new Date(item.end_date) <= new Date()) {
        await connection.rollback();
        return res.status(400).json({ message: 'Auction has already expired' });
      }

      if (bidder_id === item.seller_id) {
        await connection.rollback();
        return res.status(400).json({ message: 'You cannot bid on your own item' });
      }

      if (numericBid <= Number(item.current_price)) {
        await connection.rollback();
        return res.status(400).json({ message: 'Bid must be higher than current price' });
      }

      const [bidResult] = await connection.execute(
        'INSERT INTO bids (item_id, bidder_id, bid_amount) VALUES (?, ?, ?)',
        [item_id, bidder_id, numericBid]
      );

      await connection.execute(
        'UPDATE items SET current_price = ? WHERE item_id = ?',
        [numericBid, item_id]
      );

      await connection.commit();

      if (io) {
        io.to(`item:${item_id}`).emit('bid_placed', {
          bid_id: bidResult.insertId,
          item_id: Number(item_id),
          bidder_id,
          bidder_name: req.user.username,
          bid_amount: numericBid,
          bid_time: new Date().toISOString(),
        });
      }

      return res.status(201).json({
        message: 'Bid placed successfully',
        bidId: bidResult.insertId,
      });
    } catch (error) {
      await connection.rollback();
      console.error('Error placing bid:', error);
      return res.status(500).json({ message: 'Server error' });
    } finally {
      connection.release();
    }
  });

  router.get('/user/bids', authenticateToken, async (req, res) => {
    try {
      const [bids] = await pool.execute(
        `SELECT b.*, i.title, i.current_price, i.end_date, i.status
         FROM bids b
         JOIN items i ON b.item_id = i.item_id
         WHERE b.bidder_id = ?
         ORDER BY b.bid_time DESC`,
        [req.user.userId]
      );

      return res.json(bids);
    } catch (error) {
      console.error('Error fetching user bids:', error);
      return res.status(500).json({ message: 'Server error' });
    }
  });

  return router;
}

module.exports = createBidsRouter;
