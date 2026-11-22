import { useContext } from 'react'
import '../Food Item/foodItem.css';
import { assets } from '../../assets/frontend/assets';
import { StoreContext } from '../../context/StoreContext';
const FoodItem = ({id,name,price,description,image,stock,available}) => {
 
 const { url, cartItems, addToCart, removeFromCart} = useContext(StoreContext);
 const quantity = cartItems?.[id] || 0;
 const stockCount = Number(stock);
 const hasStockLimit = Number.isFinite(stockCount);
 const isUnavailable = available === false || (hasStockLimit && stockCount <= 0);
 const reachedStockLimit = hasStockLimit && quantity >= stockCount;
 const availabilityLabel = available === false
   ? "Unavailable"
   : hasStockLimit
     ? stockCount > 0 ? `${stockCount} in stock` : "Out of stock"
     : "Available";

    return (
    <div className='food-item'>
     <div className="food-item-img-container">
      <img loading="lazy" className='food-item-img' src={url + "/images/" + image} alt={name} />
        {isUnavailable && quantity === 0 ? (
          <span className="food-item-unavailable">
            {available === false ? "Unavailable" : "Out of stock"}
          </span>
        ) : !quantity ? (
          <button
            type="button"
            className="food-item-add"
            onClick={() => addToCart(id)}
            aria-label={`Add ${name} to cart`}
            disabled={isUnavailable}
          >
            <img src={assets.add_icon_white} alt="" />
          </button>
        ) : (
          <div className='food-item-counter'>
            <button type="button" onClick={() => removeFromCart(id)} aria-label={`Remove one ${name}`}>
              <img src={assets.remove_icon_red} alt="" />
            </button>
            <p aria-live="polite">{quantity}</p>
            <button
              type="button"
              onClick={() => addToCart(id)}
              aria-label={`Add one ${name}`}
              disabled={isUnavailable || reachedStockLimit}
            >
              <img src={assets.add_icon_green} alt="" />
            </button>
          </div>
        )}
     </div>
     <div className="food-item-info">
        <div className="food-item-name-rating">
            <p>{name}</p>
            <img src={assets.rating_starts} alt="" />
        </div>
        <p className="food-item-desc">{description}</p>
        <p className='food-item-price'>Rs. {price}</p>
        <p className={`food-item-stock ${isUnavailable ? "unavailable" : ""}`}>
          {availabilityLabel}
        </p>
     </div>
    </div>
  )
}

export default FoodItem;
