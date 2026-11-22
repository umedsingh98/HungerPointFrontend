import React, { useEffect, useState, useContext } from 'react';
import './profile.css';
import { StoreContext } from '../../context/StoreContext';
import user_icon from '../../assets/frontend/user_icon.png';

const Profile = () => {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({ name: '', address: '', phone: '', avatar: '' });

  const token = localStorage.getItem('token');
  const { url } = useContext(StoreContext);


  useEffect(() => {
    fetch(url + '/api/user/profile', {
      headers: { token },
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setUser(data.user);
            console.log("User profile: ", data.user);
          setForm({
            name: data.user.name || '',
            address: data.user.address || '',
            phone: data.user.phone || '',
            avatar: data.user.avatar || '',
          });
        }
      });
    fetch(url + '/api/user/orders/history', {
      headers: { token },
    })
      .then(res => res.json())
      .then(data => {
        console.log("Order history response:", data);
        if (data.success) setOrders(data.orders);
      })
      .catch(err => {
        console.error("Error fetching order history:", err);
      });

    const interval = window.setInterval(() => {
      fetch(url + '/api/user/orders/history', {
        headers: { token },
      })
        .then(res => res.json())
        .then(data => {
          if (data.success) setOrders(data.orders);
        })
        .catch(() => {});
    }, 10000);

    return () => window.clearInterval(interval);
  }, [token, url]);

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSave = e => {
    e.preventDefault();
    fetch(url + '/api/user/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', token },
      body: JSON.stringify(form),
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setUser(data.user);
          setEditMode(false);
        } else {
          alert(data.message);
        }
      });
  };

  if (!user) return <div className="profile-loading">Loading your profile...</div>;

  const initials = (user.name || 'User')
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const getStatusClass = status => {
    const value = (status || 'processing').toLowerCase();
    if (value.includes('deliver') || value.includes('complete')) return 'delivered';
    if (value.includes('cancel')) return 'cancelled';
    return 'processing';
  };

  const orderSteps = ["Confirmed", "Preparing", "Out for Delivery", "Delivered"];
  const getOrderStep = status => {
    if (status === "Cancelled") return -1;
    if (status === "Out for Delivery") return 2;
    if (status === "Delivered") return 3;
    if (status === "Preparing") return 1;
    return 0;
  };

  return (
    <div className="profile-container">
      <div className="profile-heading">
        <div>
          <p className="profile-eyebrow">Account settings</p>
          <h1>My Profile</h1>
        </div>
      </div>

      <div className="profile-layout">
        <aside className="profile-card">
          <div className="profile-avatar-wrap">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name || 'Profile'} className="profile-avatar" />
            ) : (
              <span className="profile-avatar profile-avatar-fallback">{initials}</span>
            )}
          </div>
          <h2>{user.name || 'HungerPoint Customer'}</h2>
          <p className="profile-email">{user.email}</p>

          {editMode ? (
            <form className="profile-form" onSubmit={handleSave}>
              <label>
                Full name
                <input name="name" value={form.name} onChange={handleChange} required />
              </label>
              <label>
                Address
                <input name="address" value={form.address} onChange={handleChange} />
              </label>
              <label>
                Phone number
                <input name="phone" type="tel" value={form.phone} onChange={handleChange} />
              </label>
              <label>
                Avatar URL
                <input name="avatar" type="url" value={form.avatar} onChange={handleChange} />
              </label>
              <div className="profile-form-actions">
                <button type="submit" className="profile-save-button">Save changes</button>
                <button type="button" className="profile-cancel-button" onClick={() => setEditMode(false)}>Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <div className="profile-details">
                <div className="profile-detail">
                  <span>Email</span>
                  <strong>{user.email || '-'}</strong>
                </div>
                <div className="profile-detail">
                  <span>Phone</span>
                  <strong>{user.phone || '-'}</strong>
                </div>
                <div className="profile-detail">
                  <span>Address</span>
                  <strong>{user.address || '-'}</strong>
                </div>
              </div>
              <button className="profile-edit-button" onClick={() => setEditMode(true)}>Edit profile</button>
            </>
          )}
        </aside>

        <section className="order-history" id="order-history">
          <div className="order-history-heading">
            <div>
              <p className="profile-eyebrow">Recent activity</p>
              <h2>Order History</h2>
            </div>
            <span className="order-count">{orders.length} {orders.length === 1 ? 'order' : 'orders'}</span>
          </div>

          {orders.length === 0 ? (
            <div className="order-empty">
              <img src={user_icon} alt="" />
              <h3>No orders yet</h3>
              <p>Your completed and active orders will appear here.</p>
            </div>
          ) : (
            <div className="order-list">
              {orders.map(order => (
                <article key={order._id} className="order-item">
                  <div className="order-item-main">
                    <div>
                      <span className="order-label">Order date</span>
                      <strong>{new Date(order.createdAt || order.date).toLocaleDateString(undefined, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}</strong>
                    </div>
                    <span className={`order-status ${getStatusClass(order.status)}`}>
                      {order.status || 'Processing'}
                    </span>
                  </div>
                  <div className="order-item-details">
                    <div>
                      <span className="order-label">Items</span>
                      <strong>{order.items?.map(item => {
                        if (typeof item === 'string') return item;
                        if (item.name) return item.qty ? `${item.name} x${item.qty}` : item.name;
                        if (item._id) return `Item ${item._id}`;
                        return 'Unknown item';
                      }).join(', ') || 'No items'}</strong>
                    </div>
                    <div className="order-amount">
                      <span className="order-label">Total</span>
                      <strong>₹{order.amount}</strong>
                    </div>
                  </div>
                  {order.status !== "Cancelled" && (
                    <div className="order-tracker" aria-label={`Order status: ${order.status}`}>
                      {orderSteps.map((step, index) => (
                        <div key={step} className={`order-step ${index <= getOrderStep(order.status) ? "active" : ""}`}>
                          <span>{index + 1}</span>
                          <small>{step}</small>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Profile; 