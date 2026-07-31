const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/categories', async (req, res) => {
  try {
    const [categories] = await pool.execute('SELECT * FROM categories ORDER BY name ASC');
    return res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

router.post('/items', authenticateToken, async (req, res) => {
  try {
    const { title, description, category_id, starting_price, end_date } = req.body;
    const seller_id = req.user.userId;

    if (!title || !description || !category_id || !starting_price || !end_date) {
      return res.status(400).json({ message: 'All item fields are required' });
    }

    const [result] = await pool.execute(
      'INSERT INTO items (seller_id, category_id, title, description, starting_price, current_price, end_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [seller_id, category_id, title, description, starting_price, starting_price, end_date]
    );

    return res.status(201).json({
      message: 'Item listed successfully',
      itemId: result.insertId,
    });
  } catch (error) {
    console.error('Error creating item:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

router.get('/items', async (req, res) => {
  try {
    const { category, search } = req.query;

    let query = `
      SELECT i.*, c.name as category_name, u.username as seller_name
      FROM items i
      JOIN categories c ON i.category_id = c.category_id
      JOIN users u ON i.seller_id = u.user_id
      WHERE i.status = 'active'
    `;
    const params = [];

    if (category) {
      query += ' AND i.category_id = ?';
      params.push(category);
    }

    if (search) {
      query += ' AND (i.title LIKE ? OR i.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY i.end_date ASC';

    const [items] = await pool.execute(query, params);
    return res.json(items);
  } catch (error) {
    console.error('Error fetching items:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

router.get('/items/:id', async (req, res) => {
  try {
    const [items] = await pool.execute(
      `SELECT i.*, c.name as category_name, u.username as seller_name
       FROM items i
       JOIN categories c ON i.category_id = c.category_id
       JOIN users u ON i.seller_id = u.user_id
       WHERE i.item_id = ?`,
      [req.params.id]
    );

    if (items.length === 0) {
      return res.status(404).json({ message: 'Item not found' });
    }

    const [bids] = await pool.execute(
      `SELECT b.*, u.username as bidder_name
       FROM bids b
       JOIN users u ON b.bidder_id = u.user_id
       WHERE b.item_id = ?
       ORDER BY b.bid_amount DESC`,
      [req.params.id]
    );

    return res.json({ ...items[0], bids });
  } catch (error) {
    console.error('Error fetching item details:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

router.get('/user/items', authenticateToken, async (req, res) => {
  try {
    const [items] = await pool.execute(
      `SELECT i.*, c.name as category_name
       FROM items i
       JOIN categories c ON i.category_id = c.category_id
       WHERE i.seller_id = ?`,
      [req.user.userId]
    );

    return res.json(items);
  } catch (error) {
    console.error('Error fetching user items:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
