import { useContext, useEffect, useState } from "react";
import { StoreContext } from "../../context/StoreContext";
import { useNavigate } from "react-router-dom";
import "./placeOrder.css";

const PlaceOrder = ({ setShowLogin }) => {
  const { getTotalCartAmount, cartItems, url, token, setCartItems, fetchCartFoodList } = useContext(StoreContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    house: "",
    area: "",
    city: "",
    state: "",
    phone: ""
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  useEffect(() => {
    fetchCartFoodList();
  }, [fetchCartFoodList]);

  const subtotal = getTotalCartAmount();
  const promoCode = localStorage.getItem("hungerpoint_promo");
  const discount = promoCode === "HUNGER10" ? Math.round(subtotal * 0.1) : 0;
  const delivery = subtotal === 0 ? 0 : subtotal >= 500 ? 0 : 30;
  const total = subtotal + delivery - discount;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setMessageType("error");

    if (!token) {
      setMessage("Sign in to place your order. Your delivery details will stay on this page.");
      setLoading(false);
      setShowLogin(true);
      return;
    }
    
    // Prepare items array
    const items = Object.entries(cartItems)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => ({ _id: id, qty }));
    
    const amount = total;
    const address = Object.fromEntries(
      Object.entries(form).map(([field, value]) => [field, value.trim()]),
    );
    if (Object.values(address).some((value) => !value)) {
      setMessage("Please complete all delivery information fields.");
      setLoading(false);
      return;
    }
    
    if (!items.length) {
      setMessage("Cart is empty.");
      setLoading(false);
      return;
    }
    
    try {
      const res = await fetch(url + "/api/order/place", {
        method: "POST",
        headers: { "Content-Type": "application/json", token },
        body: JSON.stringify({ items, amount, address, paymentMethod, promoCode })
      });
      
      const data = await res.json();

      if (res.ok && data.success) {
        if (data.checkoutRequired && data.checkoutUrl) {
          setCartItems({});
          localStorage.removeItem("hungerpoint_promo");
          window.location.assign(data.checkoutUrl);
          return;
        }
        setMessageType("success");
        setMessage("Order placed successfully!");
        setCartItems({});
        localStorage.removeItem("hungerpoint_promo");
        // Navigate to profile page after 2 seconds
        setTimeout(() => {
          navigate('/profile');
        }, 2000);
      } else {
        setMessage(data.message || "Order failed.");
      }
    } catch (err) {
      console.error("Order error:", err);
      setMessage("Order failed. Please try again.");
    }
    setLoading(false);
  };

  return (
    <form className="place-order" onSubmit={handleSubmit}>
      <div className="place-order-left">
        <p className="title">Delivery Information</p>
        <div className="multi-fields">
          <input type="text" placeholder="First name" name="firstName" value={form.firstName} onChange={handleChange} required />
          <input type="text" placeholder="Last name" name="lastName" value={form.lastName} onChange={handleChange} required />
        </div>
        <input type="email" placeholder="Email address" name="email" value={form.email} onChange={handleChange} required />
        <input type="text" placeholder="House no." name="house" value={form.house} onChange={handleChange} required />
        <div className="multi-fields">
          <input type="text" placeholder="Area" name="area" value={form.area} onChange={handleChange} required />
          <input type="text" placeholder="City" name="city" value={form.city} onChange={handleChange} required />
        </div>
        <div className="multi-fields">
          <input type="text" placeholder="State" name="state" value={form.state} onChange={handleChange} required />
          <input
            type="tel"
            placeholder="Phone number"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            inputMode="numeric"
            pattern="[+]?[0-9 ()-]{7,20}"
            title="Enter a valid phone number."
            required
          />
        </div>
      </div>
      <div className="place-order-right">
        <div className="cart-total">
          <h2>Cart Total</h2>
          <div>
            <div className="cart-total-detail">
              <p>Subtotal</p>
              <p>₹{subtotal}</p>
            </div>
            <hr />
            <div className="cart-total-detail">
              <p>Delivery</p>
              <p>{delivery === 0 ? "Free" : `₹${delivery}`}</p>
            </div>
            {discount > 0 && (
              <>
                <hr />
                <div className="cart-total-detail">
                  <p>Promo discount ({promoCode})</p>
                  <p>-₹{discount}</p>
                </div>
              </>
            )}
            <hr />
            <div className="cart-total-detail">
              <b>Total</b>
              <b>₹{total}</b>
            </div>
          </div>
          <div className="payment-options">
            <h3>Payment method</h3>
            <label className={paymentMethod === "cod" ? "selected" : ""}>
              <input type="radio" name="payment" value="cod" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} />
              <span><strong>Cash on Delivery</strong><small>Pay when your order arrives</small></span>
            </label>
            <label className={paymentMethod === "card" ? "selected" : ""}>
              <input type="radio" name="payment" value="card" checked={paymentMethod === "card"} onChange={() => setPaymentMethod("card")} />
              <span><strong>Credit or debit card</strong><small>Secure checkout powered by Stripe</small></span>
            </label>
          </div>
          <button id="proceed-payment" type="submit" disabled={loading}>
            {loading ? "Preparing secure checkout..." : paymentMethod === "card" ? "Continue to secure payment" : "Place order"}
          </button>
          {message && <div className={`order-message ${messageType}`} role="status">{message}</div>}
        </div>
      </div>
    </form>
  );
};

export default PlaceOrder;
