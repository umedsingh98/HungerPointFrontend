import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { StoreContext } from "../../context/StoreContext";
import { menu_list } from "../../assets/frontend/assets";
import "./admin.css";

const statusTransitions = {
  "Food Processing": ["Confirmed", "Preparing"],
  Confirmed: ["Preparing"],
  Preparing: ["Out for Delivery"],
  "Out for Delivery": ["Delivered"],
  Delivered: [],
  "Payment Pending": [],
  "Cancellation Pending": [],
  Cancelled: [],
};
const emptyFoodForm = () => ({
  name: "",
  description: "",
  price: "",
  category: "",
  stock: "100",
  available: true,
  image: null,
});

const Admin = () => {
  const { url, token } = useContext(StoreContext);
  const navigate = useNavigate();
  const [authorized, setAuthorized] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [orders, setOrders] = useState([]);
  const [foods, setFoods] = useState([]);
  const [tab, setTab] = useState("overview");
  const [contactMessages, setContactMessages] = useState([]);
  const [contactError, setContactError] = useState("");
  const contactEndpointMissing = useRef(false);
  const [foodFormOpen, setFoodFormOpen] = useState(false);
  const [editingFoodId, setEditingFoodId] = useState(null);
  const [foodForm, setFoodForm] = useState(emptyFoodForm);
  const [foodMessage, setFoodMessage] = useState("");

  const headers = { "Content-Type": "application/json", token };

  const loadData = useCallback(async () => {
    try {
      const profileRes = await fetch(`${url}/api/user/profile`, {
        headers: { token },
      });
      const profile = await profileRes.json();
      if (!profile.success || profile.user?.role !== "admin") {
        setAuthorized(false);
        return;
      }
      setAuthorized(true);

      const [analyticsRes, ordersRes, foodsRes, contactRes] = await Promise.all(
        [
          fetch(`${url}/api/order/analytics`, { headers: { token } }),
          fetch(`${url}/api/order/list`, { headers: { token } }),
          fetch(`${url}/api/food/list?all=true`),
          contactEndpointMissing.current
            ? Promise.resolve(null)
            : fetch(`${url}/api/contact`, { headers: { token } }),
        ],
      );
      const [analyticsData, ordersData, foodsData] = await Promise.all([
        analyticsRes.json(),
        ordersRes.json(),
        foodsRes.json(),
      ]);
      if (analyticsData.success) setAnalytics(analyticsData.analytics);
      if (ordersData.success) setOrders(ordersData.orders);
      if (foodsData.success) setFoods(foodsData.data);

      if (contactRes) {
        try {
          if (!contactRes.ok) {
            if (contactRes.status === 404)
              contactEndpointMissing.current = true;
            throw new Error(
              contactRes.status === 404
                ? "The deployed backend is missing the contact-message list route. Redeploy the updated backend to enable Messages."
                : `Contact messages could not be loaded (HTTP ${contactRes.status}).`,
            );
          }
          const contactData = await contactRes.json();
          if (!contactData.success) {
            throw new Error(
              contactData.message || "Unable to load contact messages.",
            );
          }
          setContactMessages(contactData.messages || []);
          setContactError("");
        } catch (error) {
          setContactMessages([]);
          setContactError(error.message || "Unable to load contact messages.");
        }
      }
    } catch {
      setAuthorized(false);
    }
  }, [token, url]);

  useEffect(() => {
    if (!token) {
      setAuthorized(false);
      return;
    }
    loadData();
    const interval = window.setInterval(loadData, 15000);
    return () => window.clearInterval(interval);
  }, [loadData, token]);

  const updateStatus = async (orderId, status) => {
    try {
      const isCancellation = status === "Cancelled";
      const response = await fetch(
        isCancellation
          ? `${url}/api/order/${orderId}/cancel`
          : `${url}/api/order/status`,
        {
          method: "POST",
          headers,
          ...(isCancellation
            ? {}
            : { body: JSON.stringify({ orderId, status }) }),
        },
      );
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error(data.message || "Unable to update order.");
      setFoodMessage(
        isCancellation ? "Order cancelled." : "Order status updated.",
      );
      await loadData();
    } catch (error) {
      setFoodMessage(error.message || "Unable to update order.");
    }
  };

  const updateFood = async (foodId, updates) => {
    try {
      const response = await fetch(`${url}/api/food/update`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ id: foodId, ...updates }),
      });
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error(data.message || "Unable to update product.");
      setFoodMessage("Product updated.");
      await loadData();
    } catch (error) {
      setFoodMessage(error.message || "Unable to update product.");
    }
  };

  const openAddFood = () => {
    setEditingFoodId(null);
    setFoodForm(emptyFoodForm());
    setFoodMessage("");
    setFoodFormOpen(true);
  };

  const openEditFood = (food) => {
    setEditingFoodId(food._id);
    setFoodForm({
      name: food.name || "",
      description: food.description || "",
      price: String(food.price ?? ""),
      category: food.category || "",
      stock: String(food.stock ?? 100),
      available: food.available !== false,
      image: null,
    });
    setFoodMessage("");
    setFoodFormOpen(true);
  };

  const handleFoodFormChange = (event) => {
    const { name, value, type, checked, files } = event.target;
    setFoodForm((current) => ({
      ...current,
      [name]:
        type === "checkbox" ? checked : type === "file" ? files[0] : value,
    }));
  };

  const saveFood = async (event) => {
    event.preventDefault();
    const body = new FormData();
    ["name", "description", "price", "category", "stock", "available"].forEach(
      (field) => {
        body.append(field, String(foodForm[field]));
      },
    );
    if (foodForm.image) body.append("image", foodForm.image);

    try {
      const endpoint = editingFoodId ? "/api/food/update" : "/api/food/add";
      if (editingFoodId) body.append("id", editingFoodId);
      const response = await fetch(`${url}${endpoint}`, {
        method: editingFoodId ? "PUT" : "POST",
        headers: { token },
        body,
      });
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error(data.message || "Unable to save product.");
      setFoodFormOpen(false);
      setFoodMessage(data.message || "Product saved.");
      await loadData();
    } catch (error) {
      setFoodMessage(error.message || "Unable to save product.");
    }
  };

  const deleteFood = async (foodId) => {
    if (!window.confirm("Delete this product? This cannot be undone.")) return;
    try {
      const response = await fetch(`${url}/api/food/remove`, {
        method: "POST",
        headers,
        body: JSON.stringify({ id: foodId }),
      });
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error(data.message || "Unable to delete product.");
      setFoodMessage(data.message || "Product deleted.");
      await loadData();
    } catch (error) {
      setFoodMessage(error.message || "Unable to delete product.");
    }
  };

  if (authorized === null)
    return <div className="admin-loading">Loading dashboard...</div>;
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
        <button onClick={() => navigate("/")} className="admin-brand">
          Hunger<span>Point</span>
        </button>
        <nav>
          <button
            className={tab === "overview" ? "active" : ""}
            onClick={() => setTab("overview")}
          >
            Overview
          </button>
          <button
            className={tab === "orders" ? "active" : ""}
            onClick={() => setTab("orders")}
          >
            Orders
          </button>
          <button
            className={tab === "menu" ? "active" : ""}
            onClick={() => setTab("menu")}
          >
            Menu
          </button>
          <button
            className={tab === "contact" ? "active" : ""}
            onClick={() => setTab("contact")}
          >
            Messages
          </button>
        </nav>
      </aside>

      <section className="admin-content">
        <header className="admin-header">
          <div>
            <p>Administration</p>
            <h1>
              {tab === "overview"
                ? "Business overview"
                : tab === "orders"
                  ? "Order management"
                  : tab === "contact"
                    ? "Contact messages"
                    : "Menu management"}
            </h1>
          </div>
          <button onClick={() => navigate("/")}>View storefront</button>
        </header>
        {foodMessage && (
          <p className="admin-feedback" role="status">
            {foodMessage}
          </p>
        )}

        {tab === "overview" && analytics && (
          <>
            <div className="admin-metrics">
              <article>
                <span>Collected revenue</span>
                <strong>₹{analytics.revenue}</strong>
              </article>
              <article>
                <span>Ordering customers</span>
                <strong>{analytics.customers}</strong>
              </article>
              <article>
                <span>Active orders</span>
                <strong>{analytics.activeOrders}</strong>
              </article>
              <article>
                <span>Delivered</span>
                <strong>{analytics.deliveredOrders}</strong>
              </article>
            </div>
            <div className="admin-panels">
              <article>
                <h2>Top dishes</h2>
                {analytics.topFoods.map((food) => (
                  <div className="admin-top-food" key={food.name}>
                    <span>{food.name}</span>
                    <strong>{food.count} sold</strong>
                  </div>
                ))}
              </article>
              <article>
                <h2>Recent orders</h2>
                {orders.slice(0, 5).map((order) => (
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
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>
                    <td>#{order._id.slice(-6)}</td>
                    <td>
                      {order.address?.firstName || "Customer"}{" "}
                      {order.address?.lastName || ""}
                    </td>
                    <td>₹{order.amount}</td>
                    <td>
                      {order.paymentMethod === "card"
                        ? "Card"
                        : "Cash on delivery"}{" "}
                      ·{" "}
                      {order.paymentStatus === "paid"
                        ? "Paid"
                        : order.paymentStatus === "refunded"
                          ? "Refunded"
                          : order.paymentStatus === "pending"
                            ? "Pending"
                            : order.paymentStatus === "failed"
                              ? "Failed"
                              : "Not collected"}
                    </td>
                    <td>
                      <select
                        value={order.status}
                        onChange={(event) =>
                          updateStatus(order._id, event.target.value)
                        }
                        disabled={!statusTransitions[order.status]?.length}
                      >
                        {[
                          order.status,
                          ...(statusTransitions[order.status] || []),
                        ].map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button
                        className="admin-order-details"
                        style={{ marginRight: "10px" }}
                        onClick={() => navigate(`/orders/${order._id}`)}
                      >
                        View
                      </button>
                      {!["Out for Delivery", "Delivered", "Cancelled"].includes(
                        order.status,
                      ) && (
                        <button
                          className="admin-order-details"
                          onClick={() => updateStatus(order._id, "Cancelled")}
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "contact" && (
          <div className="admin-table-wrap">
            {contactError ? (
              <div className="admin-feedback" role="status">
                <p>{contactError}</p>
                {contactEndpointMissing.current && (
                  <button
                    type="button"
                    className="admin-contact-retry"
                    onClick={() => {
                      contactEndpointMissing.current = false;
                      loadData();
                    }}
                  >
                    Retry
                  </button>
                )}
              </div>
            ) : contactMessages.length === 0 ? (
              <p>No contact messages have been received.</p>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Subject</th>
                    <th>Message</th>
                    <th>Received</th>
                  </tr>
                </thead>
                <tbody>
                  {contactMessages.map((message) => (
                    <tr key={message._id}>
                      <td>{message.name}</td>
                      <td>{message.email}</td>
                      <td>{message.subject}</td>
                      <td>{message.message}</td>
                      <td>
                        {message.createdAt
                          ? new Date(message.createdAt).toLocaleString()
                          : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === "menu" && (
          <>
            <div className="admin-menu-toolbar">
              <p>Manage products, inventory, and storefront availability.</p>
              <button onClick={openAddFood}>Add product</button>
            </div>
            {foodFormOpen && (
              <form className="admin-product-form" onSubmit={saveFood}>
                <h2>{editingFoodId ? "Edit product" : "Add product"}</h2>
                <div className="admin-product-fields">
                  <label>
                    Product name
                    <input
                      name="name"
                      value={foodForm.name}
                      onChange={handleFoodFormChange}
                      required
                      maxLength="120"
                    />
                  </label>
                  <label>
                    Category
                    <select
                      name="category"
                      value={foodForm.category}
                      onChange={handleFoodFormChange}
                      required
                    >
                      <option value="" disabled>
                        Select a category
                      </option>
                      {menu_list.map((item) => (
                        <option key={item.menu_name} value={item.menu_name}>
                          {item.menu_name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Price
                    <input
                      name="price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={foodForm.price}
                      onChange={handleFoodFormChange}
                      required
                    />
                  </label>
                  <label>
                    Stock quantity
                    <input
                      name="stock"
                      type="number"
                      min="0"
                      step="1"
                      value={foodForm.stock}
                      onChange={handleFoodFormChange}
                      required
                    />
                  </label>
                  <label className="admin-product-description">
                    Description
                    <textarea
                      name="description"
                      value={foodForm.description}
                      onChange={handleFoodFormChange}
                      required
                      rows="3"
                    />
                  </label>
                  <label>
                    Product image {editingFoodId ? "(optional)" : ""}
                    <input
                      name="image"
                      type="file"
                      accept="image/*"
                      onChange={handleFoodFormChange}
                      required={!editingFoodId}
                    />
                  </label>
                </div>
                <label className="admin-availability-toggle">
                  <input
                    name="available"
                    type="checkbox"
                    checked={foodForm.available}
                    onChange={handleFoodFormChange}
                  />
                  Available for sale
                </label>
                <div className="admin-product-form-actions">
                  <button type="submit">
                    {editingFoodId ? "Save changes" : "Create product"}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setFoodFormOpen(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
            <div className="admin-menu-grid">
              {foods.map((food) => (
                <article key={food._id} className="admin-menu-card">
                  <img src={`${url}/images/${food.image}`} alt={food.name} />
                  <div>
                    <h2>{food.name}</h2>
                    <p>{food.category}</p>
                    <p>
                      ₹{food.price} · {food.stock ?? 100} in stock
                    </p>
                    <div className="admin-menu-actions">
                      <button onClick={() => openEditFood(food)}>Edit</button>
                      <button
                        className={food.available === false ? "inactive" : ""}
                        onClick={() =>
                          updateFood(food._id, {
                            available: food.available === false,
                          })
                        }
                      >
                        {food.available === false ? "Unavailable" : "Available"}
                      </button>
                      <button
                        className="delete"
                        onClick={() => deleteFood(food._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
};

export default Admin;
