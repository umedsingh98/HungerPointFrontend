import { useContext, useState } from "react";
import "./loginPopup.css";
import { assets } from "../../assets/frontend/assets";
import { StoreContext } from "../../context/StoreContext";
import axios from "axios";
import { toast } from "react-toastify";

const LoginPopup = ({ setShowLogin }) => {
  const { url, setToken, setCartItems, mergeGuestCart } = useContext(StoreContext);
  const [currentState, setCurrentState] = useState("Login");
  const [data, setData] = useState({
    name: "",
    email: "",
    password: ""
 });
  const onChangeHandler = (event) => {
    const name = event.target.name;
    const value = event.target.value;
    setData(data => ({ ...data, [name]: value })); //(data) 'previous data', ...data,[name]: value 'add new data
  }; //with name & value to previous data array using spread operator'

  const onLogin = async (event) => {
    event.preventDefault();
    const newUrl = url + (currentState === "Login" ? "/api/user/login" : "/api/user/signup");

    try {
      const response = await axios.post(newUrl, data);
      if (response.data.success) {
        let guestCart = {};
        try {
          guestCart = JSON.parse(localStorage.getItem("hungerpoint_guest_cart") || "{}");
        } catch {
          guestCart = {};
        }
        const mergeResult = await mergeGuestCart(guestCart, response.data.token);
        if (mergeResult) setCartItems(mergeResult.items);
        localStorage.setItem("token", response.data.token);
        setToken(response.data.token);
        setShowLogin(false);
        if (mergeResult?.warning) toast.warn(mergeResult.warning);
        else toast.success(response.data.message);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Unable to connect to the server.");
    }
  };

  return (
    <div className="login-popup">
      <form onSubmit={onLogin} action="" className="login-popup-container">
        <div className="login-popup-title">
          <h2>{currentState}</h2>
          <img
            onClick={() => setShowLogin(false)}
            src={assets.cross_icon}
            alt="X"
          />
        </div>
        <div className="login-popup-input">
          {currentState === "Login" ? (
            <></>
          ) : (
            <input
              type="text"
              name="name"
              onChange={onChangeHandler}
              value={data.name}
              placeholder="Your name..."
              required
            />
          )}

          <input
            type="email"
            name="email"
            onChange={onChangeHandler}
            value={data.email} 
            placeholder="Your email..."
            required
          />
          <input
            type="password"
            name="password"
            onChange={onChangeHandler}
            value={data.password}
            placeholder="Your password..."
            minLength={currentState === "Sign Up" ? 8 : undefined}
            required
          />
        </div>
        <button type="submit">
          {currentState === "Sign Up" ? "Create account" : "Login"}
        </button>
        <div className="login-popup-condition">
          <input type="checkbox" required />
          <p>I agree to the <a href="/terms" target="_blank" rel="noreferrer">terms and conditions</a></p>
        </div>
        {currentState === "Login" ? (
          <p>
            Don&apos;t have a account?{" "}
            <span onClick={() => setCurrentState("Sign Up")}>Sign Up</span>
          </p>
        ) : (
          <p>
            Already have an account?{" "}
            <span onClick={() => setCurrentState("Login")}>Log In</span>
          </p>
        )}
      </form>
    </div>
  );
};

export default LoginPopup;
