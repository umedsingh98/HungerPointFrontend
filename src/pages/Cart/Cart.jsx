import { useContext, useEffect, useState } from "react";
import "./cart.css";
import { StoreContext } from "../../context/StoreContext";
import { useNavigate } from "react-router-dom";
import trash from "../../assets/frontend/trash.webp";
const Cart = () => {
  const {
    url,
    cart_food_list,
    cartFoodListStatus,
    cartItems,
    addToCart,
    removeFromCart,
    removeCartLine,
    getTotalCartAmount,
    fetchCartFoodList,
  } = useContext(StoreContext);

  const navigate = useNavigate();
  useEffect(() => {
    fetchCartFoodList();
  }, [fetchCartFoodList]);

  const savedPromo = localStorage.getItem("hungerpoint_promo") || "";
  const [promoCode, setPromoCode] = useState(savedPromo);
  const [promoApplied, setPromoApplied] = useState(savedPromo === "HUNGER10");
  const [promoMessage, setPromoMessage] = useState(
    savedPromo === "HUNGER10" ? "HUNGER10 applied: 10% off" : "",
  );
  const subtotal = getTotalCartAmount();
  const delivery = subtotal === 0 ? 0 : subtotal >= 500 ? 0 : 30;
  const discount = promoApplied ? Math.round(subtotal * 0.1) : 0;
  const total = subtotal + delivery - discount;
  const knownFoodIds = new Set(cart_food_list.map((foodItem) => foodItem._id));
  const staleCartItems = cartFoodListStatus === "ready"
    ? Object.entries(cartItems).filter(
        ([itemId, quantity]) => quantity > 0 && !knownFoodIds.has(itemId),
      )
    : [];
  const checkoutBlocked = cartFoodListStatus !== "ready" || staleCartItems.length > 0 || subtotal <= 0;

  const handlePromoChange = (event) => {
    setPromoCode(event.target.value);
    setPromoApplied(false);
    setPromoMessage("");
    localStorage.removeItem("hungerpoint_promo");
  };

  const applyPromo = () => {
    if (promoCode.trim().toUpperCase() === "HUNGER10") {
      setPromoApplied(true);
      setPromoCode("HUNGER10");
      localStorage.setItem("hungerpoint_promo", "HUNGER10");
      setPromoMessage("HUNGER10 applied: 10% off");
    } else {
      setPromoApplied(false);
      localStorage.removeItem("hungerpoint_promo");
      setPromoMessage("Invalid promo code");
    }
  };

  return (
    <div className="cart">
      <div className="cart-items">
        <div className="cart-items-title">
          <p>Items</p>
          <p>Title</p>
          <p>Price</p>
          <p>Qty.</p>
          <p>Total</p>
          <p>Remove</p>
        </div>
        <br />
        <hr />
        {cart_food_list.map((foodItem) => {
          if (cartItems[foodItem._id] > 0) {
            return (
              <div key={foodItem._id}>
                <div className="cart-items-item">
                  <img
                    src={url + "/images/" + foodItem.image}
                    alt={foodItem.name}
                  />
                  <p>{foodItem.name}</p>
                  <p>Rs. {foodItem.price}</p>
                  <div className="cart-quantity">
                    <button
                      type="button"
                      aria-label={`Decrease ${foodItem.name} quantity`}
                      onClick={() => removeFromCart(foodItem._id)}
                    >
                      -
                    </button>
                    <span>{cartItems[foodItem._id]}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${foodItem.name} quantity`}
                      onClick={() => addToCart(foodItem._id)}
                    >
                      +
                    </button>
                  </div>
                  <p>Rs. {cartItems[foodItem._id] * foodItem.price}</p>
                  <button
                    type="button"
                    onClick={() => removeCartLine(foodItem._id)}
                    className="cross"
                    aria-label={`Remove ${foodItem.name} from cart`}
                  >
                    <img
                      style={{ width: "25px", height: "25px" }}
                      src={trash}
                      alt="Remove item"
                    />
                  </button>
                </div>
                <hr />
              </div>
            );
          }
        })}
        {staleCartItems.map(([itemId, quantity]) => (
          <div className="cart-stale-item" key={itemId}>
            <div className="cart-item-placeholder" aria-hidden="true">!</div>
            <div>
              <strong>Unavailable item</strong>
              <small>This item is no longer in the menu.</small>
            </div>
            <span>Qty. {quantity}</span>
            <button
              type="button"
              onClick={() => removeCartLine(itemId)}
              className="cart-stale-remove"
              aria-label={`Remove unavailable item ${itemId} from cart`}
            >
              Remove
            </button>
          </div>
        ))}
        {cartFoodListStatus === "error" && (
          <div className="cart-catalog-error" role="alert">
            <p>We couldn&apos;t verify the items in your cart.</p>
            <button type="button" onClick={fetchCartFoodList}>Retry</button>
          </div>
        )}
      </div>
      <div className="cart-bottom">
        <div className="cart-total">
          <h2>Cart Total</h2>
          <div>
            <div className="cart-total-detail">
              <p>Subtotal</p>
              <p>₹{subtotal}</p>
            </div>
            {discount > 0 && (
              <div className="cart-total-detail">
                <p>Promo discount</p>
                <p>-₹{discount}</p>
              </div>
            )}
            <hr />
            <div className="cart-total-detail">
              <p>Delivery</p>
              <p>{delivery === 0 ? "Free" : `₹${delivery}`}</p>
            </div>
            <hr />
            <div className="cart-total-detail">
              <b>Total</b>
              <b>₹{total}</b>
            </div>
          </div>
          <button disabled={checkoutBlocked} onClick={() => navigate("/order")}>
            Proceed To Checkout
          </button>
          {staleCartItems.length > 0 && (
            <p className="cart-checkout-note">Remove unavailable items before checkout.</p>
          )}
        </div>
        <div className="cart-promocode">
          <p>Have a Promocode?</p>
          <form
            className="cart-promocode-input"
            onSubmit={(event) => {
              event.preventDefault();
              applyPromo();
            }}
          >
            <input
              type="text"
              value={promoCode}
              onChange={handlePromoChange}
              placeholder="Promo code"
              aria-label="Promo code"
            />
            <button
              type="submit"
              style={{ backgroundColor: promoApplied ? "green" : "black" }}
            >
              {promoApplied ? "Applied" : "Apply"}
            </button>
          </form>
          {promoMessage && (
            <p
              className={`promo-message ${promoApplied ? "success" : ""}`}
              role="status"
            >
              {promoMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Cart;
