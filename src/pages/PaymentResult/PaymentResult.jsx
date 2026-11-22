import { useContext, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { StoreContext } from "../../context/StoreContext";
import "./paymentResult.css";

const PaymentResult = () => {
  const { url, token, setCartItems } = useContext(StoreContext);
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("order_id");
  const wasCancelled = searchParams.get("cancelled") === "1";
  const [state, setState] = useState("checking");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token || !orderId) {
      setState("error");
      setMessage("We could not verify this order. Check your order history or sign in again.");
      return undefined;
    }

    let active = true;
    let timer;
    let attempts = 0;

    const fetchOrder = async () => {
      if (!token || !orderId) {
        setState("error");
        setMessage("We could not verify this order. Check your order history or sign in again.");
        return null;
      }
      const response = await fetch(`${url}/api/order/${orderId}`, { headers: { token } });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to verify payment status.");
      }
      return data.order;
    };

    const syncCart = async () => {
      const response = await fetch(`${url}/api/cart/get`, { method: "POST", headers: { token } });
      const data = await response.json();
      if (response.ok && data.success) setCartItems(data.data || {});
    };

    const checkPayment = async () => {
      try {
        const order = await fetchOrder();
        if (!active || !order) return;
        if (order.paymentStatus === "paid") {
          setState("success");
          setMessage("Payment confirmed. Your order is being prepared.");
          window.clearInterval(timer);
          return;
        }
        if (["failed", "refunded"].includes(order.paymentStatus) || order.status === "Cancelled") {
          setState("cancelled");
          setMessage("Payment was not completed. You have not been charged.");
          window.clearInterval(timer);
          await syncCart();
          return;
        }
        attempts += 1;
        if (attempts === 24) {
          setState("pending");
          setMessage("We are still waiting for payment confirmation. Your order status will update automatically.");
        }
      } catch (error) {
        if (!active) return;
        setState("error");
        setMessage(error.message || "Unable to verify payment status.");
        window.clearInterval(timer);
      }
    };

    const cancelCheckout = async () => {
      try {
        const response = await fetch(`${url}/api/order/${orderId}/cancel`, {
          method: "POST",
          headers: { token },
        });
        const data = await response.json();
        let cancelledOrder = data.order;
        if (!response.ok) {
          if (response.status !== 409) {
            throw new Error(data.message || "Unable to cancel the checkout.");
          }
          cancelledOrder = await fetchOrder();
        }
        if (cancelledOrder?.status !== "Cancelled") {
          throw new Error(data.message || "Unable to cancel the checkout.");
        }
        await syncCart();
        if (active) {
          setState("cancelled");
          setMessage(cancelledOrder.paymentStatus === "refunded"
            ? "The order was cancelled and your payment has been refunded."
            : "Checkout cancelled. Your cart has been restored and you have not been charged.");
        }
      } catch (error) {
        if (!active) return;
        setState("error");
        setMessage(error.message || "Unable to cancel the checkout.");
      }
    };

    if (wasCancelled) {
      cancelCheckout();
    } else {
      checkPayment();
      timer = window.setInterval(checkPayment, 2500);
    }

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [orderId, token, url, wasCancelled, setCartItems]);

  const title = state === "success"
    ? "Payment successful"
    : state === "cancelled"
      ? "Checkout cancelled"
      : state === "error"
        ? "Payment status unavailable"
        : state === "pending"
          ? "Payment confirmation pending"
          : "Confirming your payment";

  return (
    <main className="payment-result">
      <div className={`payment-result-card ${state}`}>
        <span className="payment-result-icon" aria-hidden="true">
          {state === "success" ? "✓" : state === "cancelled" || state === "error" ? "!" : "…"}
        </span>
        <p>HungerPoint checkout</p>
        <h1>{title}</h1>
        <span>{message || "Please wait while we securely verify your payment."}</span>
        {state === "success" ? (
          <Link to={`/orders/${orderId}`}>View order</Link>
        ) : state === "cancelled" ? (
          <Link to="/cart">Return to cart</Link>
        ) : (
          <Link to="/profile">Go to my orders</Link>
        )}
      </div>
    </main>
  );
};

export default PaymentResult;
