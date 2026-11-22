import { Link } from "react-router-dom";
import "../footer/footer.css";
import { assets } from "../../assets/frontend/assets";

const Footer = () => {
  return (
    <div className="footer" id="footer">
      <div className="footer-content">
        <div className="footer-content-left">
        <div className="logo">
        <img src={assets.logo} alt="logo" />
        <h2>
          Hunger<span id="point">Point</span>
        </h2>
      </div>
            <p>Fresh meals, quick delivery, and a seamless dining experience delivered to your doorstep.</p>
             <div className="footer-social-icons">
                <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook"><img src={assets.facebook_icon} alt="" /></a>
                <a href="https://twitter.com/" target="_blank" rel="noreferrer" aria-label="Twitter"><img src={assets.twitter_icon} alt="" /></a>
                <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer" aria-label="LinkedIn"><img src={assets.linkedin_icon} alt="" /></a>
             </div>
        </div>
        <div className="footer-content-center">
            <h2>COMPANY</h2>
            <ul>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/cart">Delivery</Link></li>
            <li><Link to="/profile">My account</Link></li>
            <li><Link to="/privacy">Privacy Policy</Link></li>
            </ul>
        </div>
        <div className="footer-content-right">
            <h2>GET IN TOUCH</h2>
            <ul>
                <li>+91 999 888 6666</li>
                <li>contact@abc.com</li>
                <li><Link to="/contact">Contact us</Link></li>
            </ul>
        </div>
      </div>
      <hr />
      <p className="footer-copyright">
       Copyright@2024 HungerPoint. All rights reserved.
      </p>
    </div>
  );
};

export default Footer;
