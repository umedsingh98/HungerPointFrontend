import { useContext, useEffect, useRef, useState } from "react";
import "./navbar.css";
import { assets } from "../../assets/frontend/assets.js";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { StoreContext } from "../../context/StoreContext.jsx";
const Navbar = ({ setShowLogin, searchQuery, setSearchQuery }) => {
  const [menu, setMenu] = useState("home");
  const [searchOpen, setSearchOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const searchInputRef = useRef(null);
  const { getTotalCartAmount, token, setToken, setCartItems, url } =
    useContext(StoreContext);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.pathname === "/profile") setMenu("profile");
    if (location.pathname === "/contact") setMenu("contact-us");
    if (location.pathname === "/") setMenu("home");
  }, [location.pathname]);

  useEffect(() => {
    if (!token) {
      setIsAdmin(false);
      return;
    }
    fetch(`${url}/api/user/profile`, { headers: { token } })
      .then((response) => response.json())
      .then((data) => setIsAdmin(data.success && data.user?.role === "admin"))
      .catch(() => setIsAdmin(false));
  }, [token, url]);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  const scrollToSection = (targetId, menuName) => {
    setMenu(menuName);

    if (location.pathname !== "/") {
      navigate("/");
      window.setTimeout(() => {
        document
          .getElementById(targetId)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 180);
      return;
    }

    document
      .getElementById(targetId)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSearch = (event) => {
    event.preventDefault();
    if (location.pathname !== "/") navigate("/");
    window.setTimeout(() => {
      document
        .getElementById("food-section")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 180);
  };

  const openOrders = () => {
    navigate("/profile");
    window.setTimeout(() => {
      document
        .getElementById("order-history")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 180);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("hungerpoint_guest_cart");
    setCartItems({});
    setToken("");
    navigate("/");
  };
  return (
    <div className="navbar">
      <Link to="/" onClick={() => setMenu("home")}>
        <div className="logo">
          <img src={assets.logo} alt="logo" />
          <h2>
            Hunger<span id="point">Point</span>
          </h2>
        </div>
      </Link>
      <ul className="navbar-menu">
        <li
          className={menu === "home" ? "active" : ""}
          onClick={() => scrollToSection("home", "home")}
        >
          Home
        </li>
        <li
          className={menu === "menu" ? "active" : ""}
          onClick={() => scrollToSection("explore-menu", "menu")}
        >
          Menu
        </li>
        <li
          className={menu === "mobile-app" ? "active" : ""}
          onClick={() => scrollToSection("app-download", "mobile-app")}
        >
          Mobile App
        </li>
        <li
          className={menu === "contact-us" ? "active" : ""}
          onClick={() => navigate("/contact")}
        >
          Contact Us
        </li>
      </ul>
      <div className="navbar-right">
        <div className={`navbar-search ${searchOpen ? "open" : ""}`}>
          {searchOpen && (
            <form onSubmit={handleSearch} className="navbar-search-form">
              <input
                ref={searchInputRef}
                type="search"
                placeholder="Search dishes"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                aria-label="Search dishes"
              />
            </form>
          )}
          <button
            type="button"
            className="navbar-search-button"
            onClick={() => {
              if (searchOpen) setSearchQuery("");
              setSearchOpen((current) => !current);
            }}
            aria-label={searchOpen ? "Close search" : "Search dishes"}
          >
            <img src={assets.search_icon} className="img-fluid" alt="" />
          </button>
        </div>
        <div className="navbar-search-icon">
          <Link to="/cart">
            <img src={assets.basket_icon} alt="basket" />
          </Link>
          <div className={getTotalCartAmount() === 0 ? "" : "dot"}></div>
        </div>
        {!token ? (
          <button onClick={() => setShowLogin(true)} className="signIn">
            Sign In
          </button>
        ) : (
          <div className="navbar-profile">
            <img src={assets.profile_icon} alt="user" />
            <ul className="nav-profile-dropdown">
              <li>
                <Link
                  to="/profile"
                  style={{
                    display: "flex",
                    gap: "10px",
                    alignItems: "center",
                    textDecoration: "none",
                    color: "inherit",
                  }}
                >
                  <img src={assets.user_icon} alt="" />
                  <p>Profile</p>
                </Link>
              </li>
              <li onClick={openOrders}>
                <img src={assets.bag_icon} alt="" />
                <p>Orders</p>
              </li>
              {isAdmin && (
                <li onClick={() => navigate("/admin")}>
                  <img src={assets.dashboard} alt="" />
                  <p>Dashboard</p>
                </li>
              )}
              <hr />
              <li onClick={logout}>
                <img src={assets.logout_icon} alt="" />
                <p>Logout</p>
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default Navbar;
