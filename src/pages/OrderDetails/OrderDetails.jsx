import { useContext, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { StoreContext } from "../../context/StoreContext";
import "./orderDetails.css";

const OrderDetails = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { url } = useContext(StoreContext);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelError, setCancelError] = useState("");
  const token = localStorage.getItem("token");
  const [cancelling, setCancelling] = useState(false);

  const cancelOrder = async () => {
    if (!window.confirm("Cancel this order?")) return;
    setCancelling(true);
    setCancelError("");
    try {
      const response = await fetch(`${url}/api/order/${orderId}/cancel`, {
        method: "POST",
        headers: { token },
      });
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error(data.message || "Unable to cancel order.");
      setOrder(data.order);
    } catch (requestError) {
      setCancelError(requestError.message || "Unable to cancel order.");
    } finally {
      setCancelling(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    let initialLoad = true;
    const loadOrder = async () => {
      try {
        const response = await fetch(`${url}/api/order/${orderId}`, {
          headers: { token },
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load order details.");
        }
        setOrder(data.order);
        setError("");
      } catch (requestError) {
        if (requestError.name !== "AbortError" && initialLoad) {
          setError(requestError.message || "Unable to load order details.");
        }
      } finally {
        if (!controller.signal.aborted && initialLoad) setLoading(false);
      }
    };

    loadOrder();
    const interval = window.setInterval(() => {
      initialLoad = false;
      loadOrder();
    }, 5000);
    return () => {
      window.clearInterval(interval);
      controller.abort();
    };
  }, [orderId, token, url]);

  if (loading) {
    return (
      <main className="order-details-page">
        <p>Loading order details...</p>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="order-details-page">
        <button className="order-details-back" onClick={() => navigate(-1)}>
          Back
        </button>
        <p className="order-details-error">{error || "Order not found."}</p>
      </main>
    );
  }

  const items = (order.items || []).map((item) => ({
    ...item,
    quantity: Number(item.quantity ?? item.qty ?? 1),
  }));
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * item.quantity,
    0,
  );
  const delivery = subtotal === 0 || subtotal >= 500 ? 0 : 30;
  const discount = Math.max(0, subtotal + delivery - Number(order.amount || 0));
  const address = order.address || {};

  return (
    <main className="order-details-page">
      <button className="order-details-back" onClick={() => navigate(-1)}>
        ← Back
      </button>
      <header className="order-details-header">
        <div>
          <p>Order summary</p>
          <h1>Order #{order._id.slice(-8).toUpperCase()}</h1>
          <span>
            {new Date(order.createdAt || order.date).toLocaleString()}
          </span>
        </div>
        <strong
          className={`order-details-status ${order.status === "Cancelled" ? "cancelled" : ""}`}
        >
          {order.status}
        </strong>
        {!["Delivered", "Cancelled", "Out for Delivery"].includes(
          order.status,
        ) && (
          <button
            type="button"
            onClick={cancelOrder}
            disabled={cancelling}
            style={{
              marginLeft: "12px",
              padding: "4px 8px",
              borderRadius: "15px",
              border: "none",
              cursor: cancelling ? "not-allowed" : "pointer",
              backgroundColor: cancelling ? "#9e9e9e" : "#ff0000",
              color: "#fff",
            }}
          >
            {cancelling ? "Cancelling..." : "Cancel order"}
          </button>
        )}
      </header>
      {cancelError && (
        <p className="order-details-error" role="alert">
          {cancelError}
        </p>
      )}

      <div className="order-details-grid">
        <section className="order-details-card">
          <h2>Items</h2>
          <div className="order-details-items">
            {items.map((item, index) => (
              <div
                className="order-details-item"
                key={`${item._id || item.name}-${index}`}
              >
                <div>
                  <strong>{item.name || "Food item"}</strong>
                  <span>
                    {item.quantity} × ₹{item.price}
                  </span>
                </div>
                <strong>₹{Number(item.price || 0) * item.quantity}</strong>
              </div>
            ))}
            {items.length === 0 && (
              <p>No item details are available for this order.</p>
            )}
          </div>
          <div className="order-details-totals">
            <div>
              <span>Subtotal</span>
              <span>₹{subtotal}</span>
            </div>
            <div>
              <span>Delivery</span>
              <span>{delivery === 0 ? "Free" : `₹${delivery}`}</span>
            </div>
            {discount > 0 && (
              <div>
                <span>Discount</span>
                <span>-₹{discount}</span>
              </div>
            )}
            <div className="order-details-grand-total">
              <strong>Order total</strong>
              <strong>₹{order.amount}</strong>
            </div>
          </div>
        </section>

        <aside className="order-details-side">
          <section className="order-details-card">
            <h2>Delivery details</h2>
            <strong>
              {[address.firstName, address.lastName]
                .filter(Boolean)
                .join(" ") || "Customer"}
            </strong>
            <p>
              {[address.house, address.area, address.city, address.state]
                .filter(Boolean)
                .join(", ") || "No address provided"}
            </p>
            {address.email && <p>{address.email}</p>}
            {address.phone && <p>{address.phone}</p>}
          </section>
          <section className="order-details-card">
            <h2>Payment</h2>
            <p>
              {order.paymentMethod === "card" ? "Card" : "Cash on delivery"}
            </p>
            <strong>
              {order.paymentStatus === "paid"
                ? "Paid"
                : order.paymentStatus === "refunded"
                  ? "Refunded"
                  : order.paymentStatus === "failed"
                    ? "Payment failed"
                    : order.paymentStatus === "pending"
                      ? "Payment pending"
                      : order.paymentMethod === "card"
                        ? "Payment status unverified"
                        : "Pay on delivery"}
            </strong>
          </section>
        </aside>
      </div>
    </main>
  );
};

export default OrderDetails;
