import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchAPI } from '../api/client';

export default function Home() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    category: '',
    search: '',
  });

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await fetchAPI('/categories');
        setCategories(data);
      } catch (err) {
        console.error('Error fetching categories:', err);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true);
      try {
        let endpoint = '/items';
        const params = new URLSearchParams();
        if (filter.category) params.append('category', filter.category);
        if (filter.search) params.append('search', filter.search);
        const queryString = params.toString();
        if (queryString) endpoint += `?${queryString}`;
        const data = await fetchAPI(endpoint);
        setItems(data);
      } catch (err) {
        console.error('Error fetching items:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
  }, [filter]);

  const handleFilterChange = (e) => {
    setFilter({ ...filter, [e.target.name]: e.target.value });
  };

  return (
    <div className="home-container">
      <h1>Active Auctions</h1>

      <div className="filters">
        <div className="filter-group">
          <label>Category:</label>
          <select name="category" value={filter.category} onChange={handleFilterChange}>
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category.category_id} value={category.category_id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Search:</label>
          <input
            type="text"
            name="search"
            value={filter.search}
            onChange={handleFilterChange}
            placeholder="Search items..."
          />
        </div>
      </div>

      {loading ? (
        <div>Loading...</div>
      ) : items.length > 0 ? (
        <div className="items-grid">
          {items.map((item) => (
            <div key={item.item_id} className="item-card">
              <h3>{item.title}</h3>
              <p className="item-category">{item.category_name}</p>
              <p className="item-seller">Seller: {item.seller_name}</p>
              <p className="item-price">Current Bid: ${item.current_price}</p>
              <p className="item-end-date">Ends at: {new Date(item.end_date).toLocaleString()}</p>
              <Link to={`/item/${item.item_id}`} className="view-button">
                View Details
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div>No active auctions found</div>
      )}
    </div>
  );
}
