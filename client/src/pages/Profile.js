import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user } = useAuth();
  const [userItems, setUserItems] = useState([]);
  const [userBids, setUserBids] = useState([]);
  const [activeTab, setActiveTab] = useState('items');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserData = async () => {
      setLoading(true);
      try {
        const [items, bids] = await Promise.all([
          fetchAPI('/user/items'),
          fetchAPI('/user/bids'),
        ]);
        setUserItems(items);
        setUserBids(bids);
      } catch (err) {
        console.error('Error fetching user data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  return (
    <div className="profile-container">
      <h1>My Profile</h1>
      <div className="user-info">
        <p><strong>Username:</strong> {user.username}</p>
      </div>

      <div className="profile-tabs">
        <button
          className={activeTab === 'items' ? 'active' : ''}
          onClick={() => setActiveTab('items')}
        >
          My Auctions
        </button>
        <button
          className={activeTab === 'bids' ? 'active' : ''}
          onClick={() => setActiveTab('bids')}
        >
          My Bids
        </button>
      </div>

      {loading ? (
        <div>Loading...</div>
      ) : activeTab === 'items' ? (
        <div className="user-items">
          <h2>My Auctions</h2>

          {userItems.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Current Price</th>
                  <th>End Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {userItems.map((item) => (
                  <tr key={item.item_id}>
                    <td>{item.title}</td>
                    <td>{item.category_name}</td>
                    <td>${item.current_price}</td>
                    <td>{new Date(item.end_date).toLocaleString()}</td>
                    <td>{item.status}</td>
                    <td>
                      <Link to={`/item/${item.item_id}`}>View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>You haven't created any auctions yet.</p>
          )}
        </div>
      ) : (
        <div className="user-bids">
          <h2>My Bids</h2>

          {userBids.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Bid Amount</th>
                  <th>Current Price</th>
                  <th>Bid Time</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {userBids.map((bid) => (
                  <tr key={bid.bid_id}>
                    <td>{bid.title}</td>
                    <td>${bid.bid_amount}</td>
                    <td>${bid.current_price}</td>
                    <td>{new Date(bid.bid_time).toLocaleString()}</td>
                    <td>
                      {bid.status === 'active'
                        ? bid.bid_amount >= bid.current_price ? 'Winning' : 'Outbid'
                        : bid.status}
                    </td>
                    <td>
                      <Link to={`/item/${bid.item_id}`}>View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>You haven't placed any bids yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
