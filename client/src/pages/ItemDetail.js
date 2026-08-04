import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { fetchAPI, SOCKET_URL } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ItemDetail() {
  const { id: itemId } = useParams();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [bidAmount, setBidAmount] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItemDetails = async () => {
      setLoading(true);
      try {
        const data = await fetchAPI(`/items/${itemId}`);
        setItem(data);
        setBidAmount((parseFloat(data.current_price) + 1).toFixed(2));
      } catch (err) {
        console.error('Error fetching item details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchItemDetails();

    const socket = io(SOCKET_URL);
    socket.emit('join_item', itemId);
    socket.on('bid_placed', (newBid) => {
      if (String(newBid.item_id) !== String(itemId)) return;
      setItem((prev) => {
        if (!prev) return prev;
        const alreadyExists = (prev.bids || []).some((b) => b.bid_id === newBid.bid_id);
        const updatedBids = alreadyExists ? prev.bids : [newBid, ...(prev.bids || [])];
        return {
          ...prev,
          current_price: newBid.bid_amount,
          bids: updatedBids,
        };
      });
      setBidAmount((parseFloat(newBid.bid_amount) + 1).toFixed(2));
    });

    return () => {
      socket.emit('leave_item', itemId);
      socket.disconnect();
    };
  }, [itemId]);

  const handleBidSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!user) {
      setError('You must be logged in to place a bid');
      return;
    }

    if (parseFloat(bidAmount) <= parseFloat(item.current_price)) {
      setError('Bid must be higher than the current price');
      return;
    }

    try {
      await fetchAPI('/bids', {
        method: 'POST',
        body: JSON.stringify({
          item_id: item.item_id,
          bid_amount: parseFloat(bidAmount),
        }),
      });

      setSuccess('Bid placed successfully!');
      const updatedItem = await fetchAPI(`/items/${itemId}`);
      setItem(updatedItem);
      setBidAmount((parseFloat(updatedItem.current_price) + 1).toFixed(2));
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!item) {
    return <div>Item not found</div>;
  }

  const isAuctionEnded = new Date(item.end_date) < new Date();
  const isSellerOwner = user && user.userId === item.seller_id;

  return (
    <div className="item-detail">
      <h1>{item.title}</h1>

      <div className="item-info">
        <div className="info-group">
          <span>Category:</span>
          <span>{item.category_name}</span>
        </div>

        <div className="info-group">
          <span>Seller:</span>
          <span>{item.seller_name}</span>
        </div>

        <div className="info-group">
          <span>Current Bid:</span>
          <span className="current-price">${item.current_price}</span>
        </div>

        <div className="info-group">
          <span>Starting Price:</span>
          <span>${item.starting_price}</span>
        </div>

        <div className="info-group">
          <span>Auction Ends:</span>
          <span className={isAuctionEnded ? 'ended' : ''}>
            {new Date(item.end_date).toLocaleString()}
            {isAuctionEnded && ' (Ended)'}
          </span>
        </div>

        <div className="item-description">
          <h3>Description</h3>
          <p>{item.description}</p>
        </div>
      </div>

      <div className="bidding-section">
        <h2>Bidding</h2>

        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        {!isAuctionEnded && !isSellerOwner && user && (
          <form onSubmit={handleBidSubmit} className="bid-form">
            <div className="form-group">
              <label>Your Bid ($)</label>
              <input
                type="number"
                step="0.01"
                min={parseFloat(item.current_price) + 0.01}
                value={bidAmount}
                onChange={(e) => setBidAmount(e.target.value)}
                required
              />
            </div>

            <button type="submit">Place Bid</button>
          </form>
        )}

        {isSellerOwner && (
          <div className="seller-message">You cannot bid on your own item.</div>
        )}

        {!user && (
          <div className="login-message">
            <Link to="/login">Login</Link> to place a bid.
          </div>
        )}

        {isAuctionEnded && (
          <div className="auction-ended-message">This auction has ended.</div>
        )}

        <div className="bid-history">
          <h3>Bid History</h3>

          {item.bids && item.bids.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>Bidder</th>
                  <th>Amount</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {item.bids.map((bid) => (
                  <tr key={bid.bid_id}>
                    <td>{bid.bidder_name}</td>
                    <td>${bid.bid_amount}</td>
                    <td>{new Date(bid.bid_time).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No bids yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
