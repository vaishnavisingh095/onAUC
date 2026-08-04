import React, { useState, useEffect } from 'react';
import { fetchAPI } from '../api/client';

export default function CreateAuction() {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category_id: '',
    starting_price: '',
    end_date: '',
  });
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await fetchAPI('/categories');
        setCategories(data);
        if (data.length > 0) {
          setFormData((prev) => ({ ...prev, category_id: data[0].category_id }));
        }
      } catch (err) {
        console.error('Error fetching categories:', err);
        setError('Failed to load categories');
      }
    };

    fetchCategories();

    const defaultEndDate = new Date();
    defaultEndDate.setDate(defaultEndDate.getDate() + 7);
    setFormData((prev) => ({
      ...prev,
      end_date: defaultEndDate.toISOString().split('T')[0] + 'T' + new Date().toTimeString().slice(0, 8),
    }));
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await fetchAPI('/items', {
        method: 'POST',
        body: JSON.stringify(formData),
      });

      setSuccess('Auction created successfully!');
      setFormData({
        title: '',
        description: '',
        category_id: categories.length > 0 ? categories[0].category_id : '',
        starting_price: '',
        end_date: formData.end_date,
      });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="create-auction">
      <h1>Create New Auction</h1>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Title</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
            rows="5"
          />
        </div>

        <div className="form-group">
          <label>Category</label>
          <select
            name="category_id"
            value={formData.category_id}
            onChange={handleChange}
            required
          >
            {categories.map((category) => (
              <option key={category.category_id} value={category.category_id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Starting Price ($)</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            name="starting_price"
            value={formData.starting_price}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>End Date & Time</label>
          <input
            type="datetime-local"
            name="end_date"
            value={formData.end_date}
            onChange={handleChange}
            required
          />
        </div>

        <button type="submit">Create Auction</button>
      </form>
    </div>
  );
}
