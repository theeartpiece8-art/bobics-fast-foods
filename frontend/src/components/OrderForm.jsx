import { useEffect, useMemo, useState } from "react";

export default function OrderForm({
  cartItems,
  items,
  onSubmit,
  onUpdateCartItem,
  onRemoveCartItem,
  restaurant,
  selectionVersion
}) {
  const [form, setForm] = useState({
    customerName: "",
    deliveryNotes: ""
  });
  const [location, setLocation] = useState(null);
  const [message, setMessage] = useState("");
  const [locationMessage, setLocationMessage] = useState(
    "Share your live location for faster delivery."
  );

  const orderTotal = useMemo(
    () =>
      cartItems.reduce((sum, cartItem) => {
        const item = items.find((entry) => entry.id === cartItem.itemId);
        return sum + (item ? item.price * cartItem.quantity : 0);
      }, 0),
    [cartItems, items]
  );

  useEffect(() => {
    if (selectionVersion === 0) {
      return;
    }

    setMessage("Dish added to your cart.");
  }, [selectionVersion]);

  function captureLocation() {
    if (!navigator.geolocation) {
      setLocationMessage("This browser does not support live geolocation.");
      return;
    }

    setLocationMessage("Fetching your live location...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
        setLocation(coords);
        setLocationMessage("Live location captured and ready to send.");
      },
      () => {
        setLocationMessage("Location request was denied or unavailable.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (cartItems.length === 0) {
      setMessage("Add at least one dish to your cart before placing the order.");
      return;
    }

    const payload = {
      customerName: form.customerName,
      deliveryNotes: form.deliveryNotes,
      customerLocation: location,
      items: cartItems
    };

    const result = await onSubmit(payload);
    setMessage(`Order received for ${result.customerName}.`);
    setForm({ customerName: "", deliveryNotes: "" });
    setLocation(null);
    setLocationMessage("Share your live location for faster delivery.");
  }

  return (
    <section className="form-panel" id="order">
      <p className="section-label">Checkout</p>
      <h2>Place an order</h2>
      <p className="field-note">
        Build a cart with multiple dishes, adjust quantities, then send one order at
        once.
      </p>

      <div className="cart-panel">
        {cartItems.length === 0 ? (
          <p className="field-note">Your cart is empty. Add dishes from the menu.</p>
        ) : (
          cartItems.map((cartItem) => {
            const item = items.find((entry) => entry.id === cartItem.itemId);

            if (!item) {
              return null;
            }

            return (
              <article className="cart-item" key={cartItem.itemId}>
                <div>
                  <strong>{item.name}</strong>
                  <p className="field-note">
                    UGX {item.price.toLocaleString()} each / {item.category}
                  </p>
                </div>
                <div className="cart-item__controls">
                  <input
                    type="number"
                    min="1"
                    value={cartItem.quantity}
                    onChange={(event) =>
                      onUpdateCartItem(cartItem.itemId, Number(event.target.value))
                    }
                  />
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => onRemoveCartItem(cartItem.itemId)}
                  >
                    Remove
                  </button>
                </div>
              </article>
            );
          })
        )}
        <div className="cart-total">
          <strong>Estimated total</strong>
          <span>UGX {orderTotal.toLocaleString()}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <input
          placeholder="Customer name"
          value={form.customerName}
          onChange={(event) =>
            setForm((current) => ({ ...current, customerName: event.target.value }))
          }
          required
        />
        <textarea
          placeholder="Delivery landmark or extra instructions"
          value={form.deliveryNotes}
          onChange={(event) =>
            setForm((current) => ({ ...current, deliveryNotes: event.target.value }))
          }
        />

        <div className="form-actions">
          <button type="button" className="secondary-button" onClick={captureLocation}>
            Share live location
          </button>
          <button type="submit">Submit order</button>
        </div>
      </form>

      <p className="field-note">{locationMessage}</p>
      {location ? (
        <a
          className="inline-link"
          href={`https://www.google.com/maps/dir/${location.latitude},${location.longitude}/${restaurant?.latitude || ""},${restaurant?.longitude || ""}`}
          target="_blank"
          rel="noreferrer"
        >
          Preview route to the restaurant
        </a>
      ) : null}
      {message ? <p className="field-note">{message}</p> : null}
    </section>
  );
}
