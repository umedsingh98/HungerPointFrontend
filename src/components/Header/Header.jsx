import "./header.css";
import headerImg from "../../assets/frontend/header_img.webp";
const Header = () => {
  return (
    <div className="header" id="home">
      <img
        className="header-image"
        src={headerImg}
        alt="Delicious food from HungerPoint"
        {...{ fetchpriority: "high" }}
        loading="eager"
        decoding="async"
      />
      <div className="header-content">
        <h2>Order your favourite food here.</h2>
        <p>
          Your one-stop solution for food and beverage ordering. Lorem ipsum
          dolor sit amet consectetur adipisicing elit. Praesentium, nam
          architecto quae molestiae unde eaque maiores, impedit sequi est.
        </p>
        <button
          onClick={() =>
            document
              .getElementById("explore-menu")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        >
          Explore menu
        </button>
      </div>
    </div>
  );
};

export default Header;
