import axios from "axios";
import { createContext, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

export const StoreContext = createContext(null);

const StoreContextProvider = (prop) => {
  const [cartItems, setCartItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("hungerpoint_guest_cart") || "{}");
    } catch {
      return {};
    }
  });
  const url = import.meta.env.VITE_BACKEND_URL || "https://hungerpointbackend.onrender.com";
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const foodRequestId = useRef(0);
  const [food_list, setFoodList] = useState([]);
  const [cart_food_list, setCartFoodList] = useState([]);
  const [cartFoodListStatus, setCartFoodListStatus] = useState("loading");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const addToCart = async (itemId, amount = 1) => {
    if (!Number.isInteger(amount) || amount < 1 || amount > 10) {
      toast.error("Choose between 1 and 10 items.");
      return false;
    }
    const food = food_list.find((item) => item._id === itemId)
      || cart_food_list.find((item) => item._id === itemId);
    const currentQuantity = Number(cartItems[itemId]) || 0;
    if (food && (food.available === false || currentQuantity + amount > Number(food.stock ?? Infinity))) {
      toast.error(
        food.available === false
          ? "This food item is currently unavailable."
          : `Only ${food.stock} item(s) are available.`,
      );
      return false;
    }

    let addedCount = 0;
    try {
      if (token) {
        for (let index = 0; index < amount; index += 1) {
          const response = await axios.post(url + "/api/cart/add", { itemId }, { headers: { token } });
          if (!response.data.success) {
            throw new Error(response.data.message || "Unable to update your cart.");
          }
          addedCount += 1;
        }
      } else {
        addedCount = amount;
      }
    } catch (error) {
      console.error("Failed to add item to cart:", error);
      toast.error(error.response?.data?.message || error.message || "Unable to update your cart.");
    } finally {
      if (addedCount > 0) {
        setCartItems((prev) => ({
          ...(prev || {}),
          [itemId]: ((prev || {})[itemId] || 0) + addedCount,
        }));
      }
    }
    return addedCount === amount;
  };


  const removeFromCart = async (itemId) => {
    setCartItems((prev) => {
      const current = prev || {};
      const newCount = (current[itemId] || 0) - 1;
      if (newCount > 0) {
        return { ...current, [itemId]: newCount };
      } else {
        // Remove item if count drops to 0 or below
        const rest = { ...current };
        delete rest[itemId];
        return rest;
      }
    });
    if (token) {
      try {
        const response = await axios.post(url + "/api/cart/remove", { itemId }, { headers: { token } });
        if (!response.data.success) throw new Error(response.data.message || "Unable to update your cart.");
      } catch (error) {
        await loadCartData(token);
        toast.error(error.response?.data?.message || error.message || "Unable to update your cart.");
      }
    }
  };

  const removeCartLine = async (itemId) => {
    setCartItems((prev) => {
      const rest = { ...(prev || {}) };
      delete rest[itemId];
      return rest;
    });
    if (token) {
      try {
        const response = await axios.post(url + "/api/cart/remove-line", { itemId }, { headers: { token } });
        if (!response.data.success) throw new Error(response.data.message || "Unable to update your cart.");
      } catch (error) {
        await loadCartData(token);
        toast.error(error.response?.data?.message || error.message || "Unable to update your cart.");
      }
    }
  };

  const mergeGuestCart = async (guestCart, authToken) => {
    const entries = guestCart && typeof guestCart === "object" ? guestCart : {};
    if (!Object.keys(entries).length) return null;
    if (!authToken) throw new Error("Sign in again to merge your saved cart.");

    const headers = { token: authToken };
    try {
      const response = await axios.post(
        url + "/api/cart/merge",
        { items: entries },
        { headers },
      );
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.message || "Unable to merge your saved cart.");
      }
      localStorage.removeItem("hungerpoint_guest_cart");
      return { items: response.data.data, warning: "" };
    } catch (error) {
      if (error.response?.status !== 404) throw error;
    }

    const cartResponse = await axios.post(url + "/api/cart/get", {}, { headers });
    if (!cartResponse.data.success || !cartResponse.data.data) {
      throw new Error(cartResponse.data.message || "Unable to load your account cart.");
    }

    const mergedCart = { ...cartResponse.data.data };
    const remainingItems = { ...entries };
    let skippedItems = false;
    localStorage.setItem("hungerpoint_guest_cart", JSON.stringify(remainingItems));

    for (const [itemId, rawQuantity] of Object.entries(entries)) {
      const quantity = Number(rawQuantity);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        delete remainingItems[itemId];
        skippedItems = true;
        localStorage.setItem("hungerpoint_guest_cart", JSON.stringify(remainingItems));
        continue;
      }

      for (let index = 0; index < quantity; index += 1) {
        let response;
        try {
          response = await axios.post(url + "/api/cart/add", { itemId }, { headers });
        } catch (error) {
          if ([404, 409].includes(error.response?.status)) {
            delete remainingItems[itemId];
            skippedItems = true;
            localStorage.setItem("hungerpoint_guest_cart", JSON.stringify(remainingItems));
            break;
          }
          throw error;
        }
        if (!response.data.success) {
          throw new Error(response.data.message || "Unable to transfer your saved cart.");
        }

        mergedCart[itemId] = (Number(mergedCart[itemId]) || 0) + 1;
        const remainingQuantity = quantity - index - 1;
        if (remainingQuantity > 0) remainingItems[itemId] = remainingQuantity;
        else delete remainingItems[itemId];
        localStorage.setItem("hungerpoint_guest_cart", JSON.stringify(remainingItems));
      }
    }

    if (Object.keys(remainingItems).length === 0) {
      localStorage.removeItem("hungerpoint_guest_cart");
    }
    return {
      items: mergedCart,
      warning: skippedItems ? "Some saved cart items were unavailable and could not be added." : "",
    };
  };


  const getTotalCartAmount = () => {
    let totalAmount = 0;
    const currentCart = cartItems || {};
    for (const item of Object.keys(currentCart)) {
      const qty = currentCart[item];
      if (qty > 0) {
        const itemInfo = cart_food_list.find((product) => product._id === item);
        if (itemInfo) {
          totalAmount += itemInfo.price * qty;
        }
      }
    }
    return totalAmount;
  };

  const fetchFoodList = useCallback(async (opts = {}) => {
    const requestId = ++foodRequestId.current;
    try{
      const currentPage = opts.page ?? 1;
      const category = opts.category;
      const showAll = opts.all;
      const search = typeof opts.search === "string" ? opts.search.trim() : "";
      const fetchAll = Boolean(showAll || search);
      let query = `?page=${currentPage}&limit=${limit}`;
      if (fetchAll) query += `&all=true`;
      if (search) query += `&search=${encodeURIComponent(search)}`;
      // don't send a category filter for "All" (client uses "All" to show everything)
      if (category && category !== "All") query += `&category=${encodeURIComponent(category)}`;

      const items = await axios.get(url + "/api/food/list" + query);
      if (requestId !== foodRequestId.current) return;
      if (!items.data.success || !Array.isArray(items.data.data)) {
        throw new Error(items.data.message || "Invalid food list response.");
      }

      // Normalize the returned array
      const all = items.data.data;

      // Apply client-side filtering by category if requested (helps when server doesn't filter)
      let filtered = all;
      if (category && category !== "All") {
        filtered = all.filter((it) => (it.category || "").toString() === category.toString());
      }
      if (search) {
        const normalizedSearch = search.toLowerCase();
        filtered = filtered.filter((item) =>
          item.name?.toLowerCase().includes(normalizedSearch) ||
          item.category?.toLowerCase().includes(normalizedSearch)
        );
      }

      // If client requested all items, return the full filtered list (no slicing)
      if (showAll) {
        setFoodList(filtered);
        setTotalItems(filtered.length);
        setTotalPages(1);
        setPage(1);
        return;
      }

      if (search) {
        const searchTotalPages = Math.max(1, Math.ceil(filtered.length / limit));
        const searchPage = Math.min(Math.max(1, currentPage), searchTotalPages);
        const start = (searchPage - 1) * limit;
        setFoodList(filtered.slice(start, start + limit));
        setTotalItems(filtered.length);
        setTotalPages(searchTotalPages);
        setPage(searchPage);
        return;
      }

      const pagination = items.data.pagination;
      const total = pagination?.total ?? filtered.length;
      const tp = Math.max(
        1,
        pagination?.totalPages ?? Math.ceil(total / limit),
      );
      const clampedPage = Math.min(Math.max(1, pagination?.page ?? currentPage), tp);

      setTotalPages(tp);
      setTotalItems(total);
      setPage(clampedPage);
      setFoodList(filtered);
    }catch(err){
      if (requestId !== foodRequestId.current || axios.isCancel(err)) return;
      console.error('Failed to fetch food list', err);
      toast.error("Unable to load food items. Please try again.");
      setFoodList([]);
      setTotalPages(1);
      setTotalItems(0);
    }
  }, [limit, url]);

  const fetchCartFoodList = useCallback(async () => {
    setCartFoodListStatus("loading");
    try {
      const response = await axios.get(url + "/api/food/list?all=true");
      if (!response.data.success || !Array.isArray(response.data.data)) {
        throw new Error(response.data.message || "Invalid product list response.");
      }
      setCartFoodList(response.data.data);
      setCartFoodListStatus("ready");
    } catch (error) {
      console.error("Failed to fetch cart product details:", error);
      toast.error("Unable to load product details for your cart.");
      setCartFoodList([]);
      setCartFoodListStatus("error");
    }
  }, [url]);

  const loadCartData = useCallback(async (token) => {
    try {
      const response = await axios.post(url + "/api/cart/get", {}, { headers: { token } });
      setCartItems(response.data.data || {});
    } catch (error) {
      console.error("Failed to load cart:", error);
    }
  }, [url]);

  useEffect(() => {
    if (!token) {
      localStorage.setItem("hungerpoint_guest_cart", JSON.stringify(cartItems || {}));
    }
  }, [cartItems, token]);

  useEffect(() => {
    async function loadData() {
      await Promise.all([fetchFoodList({ page: 1 }), fetchCartFoodList()]);
      const storedToken = localStorage.getItem("token");
      if (storedToken) {
        setToken(storedToken);
        await loadCartData(storedToken);
      }
    }
    loadData();
  }, [fetchCartFoodList, fetchFoodList, loadCartData]);

  useEffect(() => {
    if (token) {
      loadCartData(token);
    }
  }, [token, loadCartData]);

  const contextValue = {
    //The data in contextValue Object can be used anywhere in project just by using useContext() state.
    food_list,
    cart_food_list,
    cartFoodListStatus,
    cartItems,
    setCartItems,
    addToCart,
    removeFromCart,
    removeCartLine,
    mergeGuestCart,
    getTotalCartAmount,
    url,
    token,
    setToken,
    // Pagination
    page,
    setPage,
    totalPages,
    totalItems,
    limit,
    fetchFoodList,
    fetchCartFoodList
  };

  return (
    <StoreContext.Provider value={contextValue}>
      {prop.children}
    </StoreContext.Provider>
  );
};

export default StoreContextProvider;
