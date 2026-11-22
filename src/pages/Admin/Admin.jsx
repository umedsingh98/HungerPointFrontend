import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { StoreContext } from "../../context/StoreContext";
import "./admin.css";

const statusOptions = ["Food Processing", "Confirmed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"];

const Admin = () => {
  const { url, token } = useContext(StoreContext);
  const navigate = useNavigate();
  const [authorized, setAuthorized] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [orders, setOrders] = useState([]);
  const [foods, setFoods] = useState([]);
  const [tab, setTab] = useState("overview");

  const headers = { "Content-Type": "application/json", token };

  const loadData = async () => {
    try {
      const profileRes = await fetch(`${url}/api/user/profile`, { headers: { token } });
      const profile = await profileRes.json();
      if (!profile.success || profile.user?.role !== "admin") {
        setAuthorized(false);
        return;
      }
      setAuthorized(true);

      const [analyticsRes, ordersRes, foodsRes] = await Promise.all([
        fetch(`${url}/api/order/analytics`, { headers: { token } }),
        fetch(`${url}/api/order/list`, { headers: { token } }),
        fetch(`${url}/api/food/list?all=true`)
      ]);
      const [analyticsData, ordersData, foodsData] = await Promise.all([
        analyticsRes.json(), ordersRes.json(), foodsRes.json()
      ]);
      if (analyticsData.success) setAnalytics(analyticsData.analytics);
      if (ordersData.success) setOrders(ordersData.orders);
      if (foodsData.success) setFoods(foodsData.data);
    } catch {
      setAuthorized(false);
    }
  };

  useEffect(() => {
    if (!token) {
      setAuthorized(false);
      return;
    }
    loadData();
    const interval = window.setInterval(loadData, 15000);
    return () => window.clearInterval(interval);
  }, [token, url]);

  const updateStatus = async (orderId, status) => {
    const response = await fetch(`${url}/api/order/status`, {
      method: "POST", headers, body: JSON.stringify({ orderId, status })
    });
    const data = await response.json();
    if (data.success) loadData();
  };

  const updateFood = async (foodId, updates) => {
    await fetch(`${url}/api/food/update`, {
      method: "PUT", headers, body: JSON.stringify({ id: foodId, ...updates })
    });
    loadData();
  };

  if (authorized === null) return <div className="admin-loading">Loading dashboard...</div>;
  if (!authorized) {
    return (
      <div className="admin-denied">
        <h1>Admin access required</h1>
        <p>Sign in with an administrator account to continue.</p>
        <button onClick={() => navigate("/")}>Back to store</button>
      </div>
    );
  }

  return (
    <main className="admin-page">
      <aside className="admin-sidebar">
        <button onClick={() => navigate("/")} className="admin-brand">Hunger<span>Point</span></button>
        <nav>
          <button className={tab === "overview" ? "active" : ""} onClick={() => setTab("overview")}>Overview</button>
          <button className={tab === "orders" ? "active" : ""} onClick={() => setTab("orders")}>Orders</button>
          <button className={tab === "menu" ? "active" : ""} onClick={() => setTab("menu")}>Menu</button>
        </nav>
      </aside>

      <section className="admin-content">
        <header className="admin-header">
          <div>
            <p>Administration</p>
            <h1>{tab === "overview" ? "Business overview" : tab === "orders" ? "Order management" : "Menu management"}</h1>
          </div>
          <button onClick={() => navigate("/")}>View storefront</button>
        </header>

        {tab === "overview" && analytics && (
          <>
            <div className="admin-metrics">
              <article><span>Revenue</span><strong>₹{analytics.revenue}</strong></article>
              <article><span>Customers</span><strong>{analytics.customers}</strong></article>
              <article><span>Active orders</span><strong>{analytics.activeOrders}</strong></article>
              <article><span>Delivered</span><strong>{analytics.deliveredOrders}</strong></article>
            </div>
            <div className="admin-panels">
              <article>
                <h2>Top dishes</h2>
                {analytics.topFoods.map(food => (
                  <div className="admin-top-food" key={food.name}>
                    <span>{food.name}</span><strong>{food.count} sold</strong>
                  </div>
                ))}
              </article>
              <article>
                <h2>Recent orders</h2>
                {orders.slice(0, 5).map(order => (
                  <div className="admin-recent-order" key={order._id}>
                    <span>#{order._id.slice(-6)}</span>
                    <strong>₹{order.amount}</strong>
                    <small>{order.status}</small>
                  </div>
                ))}
              </article>
            </div>
          </>
        )}

        {tab === "orders" && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Payment</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order._id}>
                    <td>#{order._id.slice(-6)}</td>
                    <td>{order.address?.firstName || "Customer"} {order.address?.lastName || ""}</td>
                    <td>₹{order.amount}</td>
                    <td>{order.paymentMethod === "card" ? (order.payment ? "Paid" : "COD") : "COD"}</td>
                    <td>
                      <select value={order.status} onChange={event => updateStatus(order._id, event.target.value)}>
                        {statusOptions.map(status => <option key={status}>{status}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "menu" && (
          <div className="admin-menu-grid">
            {foods.map(food => (
              <article key={food._id} className="admin-menu-card">
                <img src={`${url}/images/${food.image}`} alt={food.name} />
                <div>
                  <h2>{food.name}</h2>
                  <p>{food.category}</p>
                  <div className="admin-menu-actions">
                    <label>Price <input type="number" defaultValue={food.price} onBlur={event => updateFood(food._id, { price: Number(event.target.value) })} /></label>
                    <label>Stock <input type="number" defaultValue={food.stock ?? 100} onBlur={event => updateFood(food._id, { stock: Number(event.target.value) })} /></label>
                    <button className={food.available === false ? "inactive" : ""} onClick={() => updateFood(food._id, { available: food.available === false })}>
                      {food.available === false ? "Unavailable" : "Available"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default Admin;
