import { useState, Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { useContext } from "react";
import { StoreContext } from "./context/StoreContext";

import Navbar from "./components/navbar/Navbar";
import Footer from "./components/footer/Footer";
import Assistant from "./components/Assistant/Assistant";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const Home = lazy(() => import("./pages/Home/Home"));
const Cart = lazy(() => import("./pages/Cart/Cart"));
const PlaceOrder = lazy(() => import("./pages/Place Order/PlaceOrder"));
const Profile = lazy(() => import("./pages/Profile/Profile"));
const Admin = lazy(() => import("./pages/Admin/Admin"));
const Contact = lazy(() => import("./pages/Contact/Contact"));
const OrderDetails = lazy(() => import("./pages/OrderDetails/OrderDetails"));
const InfoPage = lazy(() => import("./pages/Info/InfoPage"));
const PaymentResult = lazy(() => import("./pages/PaymentResult/PaymentResult"));

const LoginPopup = lazy(() =>
  import("./components/LoginPopup/LoginPopup")
);

const App = () => {
  const [showLogin, setShowLogin] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { token } = useContext(StoreContext);
  
  const ProtectedRoute = ({ children }) => token ? children : (
    <section className="auth-required">
      <p className="auth-required-eyebrow">One quick step</p>
      <h1>Sign in to continue</h1>
      <p>Your cart is saved. Sign in or create an account to continue securely.</p>
      <button type="button" onClick={() => setShowLogin(true)}>Sign in or create account</button>
    </section>
  );

  return (
    <>
      <ToastContainer />

      <Navbar setShowLogin={setShowLogin} searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

      {/* Login Popup */}
      {showLogin && (
        <Suspense fallback={null}>
          <LoginPopup setShowLogin={setShowLogin} />
        </Suspense>
      )}

      <div className="app">
        <Suspense fallback={<div>Loading...</div>}>
          <Routes>
            <Route path="/" element={<Home searchQuery={searchQuery} />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/order" element={<PlaceOrder setShowLogin={setShowLogin} />} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/orders/:orderId" element={<ProtectedRoute><OrderDetails /></ProtectedRoute>} />
            <Route path="/payment/result" element={<ProtectedRoute><PaymentResult /></ProtectedRoute>} />
            <Route path="/privacy" element={<InfoPage title="Privacy Policy" kind="privacy" />} />
            <Route path="/terms" element={<InfoPage title="Terms and Conditions" kind="terms" />} />
          </Routes>
        </Suspense>
      </div>

      <Footer />
      <Assistant />
    </>
  );
};

export default App;