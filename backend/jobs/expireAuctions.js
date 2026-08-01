const pool = require('../config/db');

async function checkExpiredAuctions() {
  try {
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const [expiredItems] = await pool.execute(
      'SELECT * FROM items WHERE status = "active" AND end_date < ?',
      [now]
    );

    for (const item of expiredItems) {
      const connection = await pool.getConnection();
      await connection.beginTransaction();

      try {
        const [highestBids] = await connection.execute(
          'SELECT * FROM bids WHERE item_id = ? ORDER BY bid_amount DESC, bid_id ASC LIMIT 1',
          [item.item_id]
        );

        const hasBids = highestBids.length > 0;
        const nextStatus = hasBids ? 'sold' : 'expired';

        await connection.execute(
          'UPDATE items SET status = ? WHERE item_id = ?',
          [nextStatus, item.item_id]
        );

        if (hasBids) {
          const highestBid = highestBids[0];
          await connection.execute(
            'INSERT INTO transactions (item_id, buyer_id, amount) VALUES (?, ?, ?)',
            [item.item_id, highestBid.bidder_id, highestBid.bid_amount]
          );
        }

        await connection.commit();
      } catch (error) {
        await connection.rollback();
        console.error('Error processing expired auction:', error);
      } finally {
        connection.release();
      }
    }
  } catch (error) {
    console.error('Error checking expired auctions:', error);
  }
}

module.exports = { checkExpiredAuctions };
