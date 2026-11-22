import React from 'react'
import './header.css'
const Header = () => {
  return (
    <div className='header' id="home">
        <div className='header-content'>
          <h2>Order your favourite food here.</h2>
          <p>Your one-stop solution for food and beverage ordering. Lorem ipsum dolor sit amet consectetur adipisicing elit. Praesentium, nam architecto quae molestiae unde eaque maiores, impedit sequi est.</p>
          <button onClick={() => document.getElementById("explore-menu")?.scrollIntoView({ behavior: "smooth" })}>Explore menu</button>
        </div>
    </div>
  )
}

export default Header