import { useEffect, useState } from "react";

const THEME_PRESETS = [
  {
    id: "warm-grill",
    label: "Warm Grill",
    themePrimary: "#f67e37",
    themeSecondary: "#ffc378",
    themeSurface: "#241813",
    themeText: "#f7efe1",
    themeBackground: "#150f0c"
  },
  {
    id: "luxury-black",
    label: "Luxury Black",
    themePrimary: "#d4a34f",
    themeSecondary: "#f3d39b",
    themeSurface: "#161616",
    themeText: "#f8f3ea",
    themeBackground: "#080808"
  },
  {
    id: "fresh-green",
    label: "Fresh Green",
    themePrimary: "#3ca86b",
    themeSecondary: "#9fe2ae",
    themeSurface: "#153126",
    themeText: "#eefaf1",
    themeBackground: "#081a13"
  },
  {
    id: "sunset-orange",
    label: "Sunset Orange",
    themePrimary: "#ff7a18",
    themeSecondary: "#ffd166",
    themeSurface: "#3b1f12",
    themeText: "#fff4e8",
    themeBackground: "#1a0f0a"
  }
];

export default function ManagerUpload({
  items,
  onSubmit,
  onUpdateItem,
  onDeleteItem,
  restaurant,
  onSaveRestaurant
}) {
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "",
    price: "",
    imageUrl: "",
    recipeNotes: "",
    youtubeUrl: ""
  });
  const [imageForms, setImageForms] = useState({});
  const [restaurantForm, setRestaurantForm] = useState({
    name: restaurant?.name || "Addictive Flavours",
    tagline: restaurant?.tagline || "",
    address: restaurant?.address || "",
    openHours: restaurant?.openHours || "",
    latitude: restaurant?.latitude || "",
    longitude: restaurant?.longitude || "",
    deliveryNotes: restaurant?.deliveryNotes || "",
    themePrimary: restaurant?.themePrimary || "#f67e37",
    themeSecondary: restaurant?.themeSecondary || "#ffc378",
    themeSurface: restaurant?.themeSurface || "#241813",
    themeText: restaurant?.themeText || "#f7efe1",
    themeBackground: restaurant?.themeBackground || "#150f0c"
  });
  const [message, setMessage] = useState("");
  const [imageMessage, setImageMessage] = useState("");
  const [stockMessage, setStockMessage] = useState("");
  const [restaurantMessage, setRestaurantMessage] = useState("");
  const [restaurantError, setRestaurantError] = useState("");

  useEffect(() => {
    if (!restaurant) {
      return;
    }

    setRestaurantForm({
      name: restaurant.name || "Addictive Flavours",
      tagline: restaurant.tagline || "",
      address: restaurant.address || "",
      openHours: restaurant.openHours || "",
      latitude: restaurant.latitude || "",
      longitude: restaurant.longitude || "",
      deliveryNotes: restaurant.deliveryNotes || "",
      themePrimary: restaurant.themePrimary || "#f67e37",
      themeSecondary: restaurant.themeSecondary || "#ffc378",
      themeSurface: restaurant.themeSurface || "#241813",
      themeText: restaurant.themeText || "#f7efe1",
      themeBackground: restaurant.themeBackground || "#150f0c"
    });
  }, [restaurant]);

  useEffect(() => {
    const nextForms = {};
    items.forEach((item) => {
      nextForms[item.id] = {
        imageUrl: imageForms[item.id]?.imageUrl ?? item.imageUrl ?? "",
        recipeNotes: imageForms[item.id]?.recipeNotes ?? item.recipeNotes ?? "",
        youtubeUrl: imageForms[item.id]?.youtubeUrl ?? item.youtubeUrl ?? "",
        inStock: imageForms[item.id]?.inStock ?? item.inStock ?? true
      };
    });
    setImageForms(nextForms);
  }, [items]);

  async function handleSubmit(event) {
    event.preventDefault();
    const result = await onSubmit({
      ...form,
      price: Number(form.price)
    });
    setMessage(`${result.name} added to the menu.`);
    setForm({
      name: "",
      description: "",
      category: "",
      price: "",
      imageUrl: "",
      recipeNotes: "",
      youtubeUrl: ""
    });
  }

  async function handleImageSubmit(event, item) {
    event.preventDefault();
    const result = await onUpdateItem(item.id, {
      imageUrl: imageForms[item.id]?.imageUrl || "",
      recipeNotes: imageForms[item.id]?.recipeNotes || "",
      youtubeUrl: imageForms[item.id]?.youtubeUrl || "",
      inStock: imageForms[item.id]?.inStock !== false
    });
    setImageMessage(`Updated recipe media for ${result.name}.`);
  }

  async function handleToggleStock(item) {
    const result = await onUpdateItem(item.id, {
      inStock: !(imageForms[item.id]?.inStock ?? item.inStock ?? true)
    });
    setImageForms((current) => ({
      ...current,
      [item.id]: {
        ...current[item.id],
        inStock: result.inStock
      }
    }));
    setStockMessage(
      `${result.name} is now ${result.inStock ? "back in stock" : "marked out of stock"}.`
    );
  }

  async function handleDeleteItem(item) {
    const confirmed = window.confirm(`Remove ${item.name} from the menu?`);

    if (!confirmed) {
      return;
    }

    const result = await onDeleteItem(item.id);
    setStockMessage(`${result.name} was removed from the menu.`);
  }

  async function handleRestaurantSubmit(event) {
    event.preventDefault();
    setRestaurantError("");
    setRestaurantMessage("");

    try {
      const result = await onSaveRestaurant({
        ...restaurantForm,
        latitude: Number(restaurantForm.latitude),
        longitude: Number(restaurantForm.longitude)
      });
      setRestaurantMessage(`${result.name} location details and theme updated.`);
    } catch (error) {
      setRestaurantError(error.message || "Unable to save restaurant details.");
    }
  }

  function applyThemePreset(preset) {
    setRestaurantForm((current) => ({
      ...current,
      themePrimary: preset.themePrimary,
      themeSecondary: preset.themeSecondary,
      themeSurface: preset.themeSurface,
      themeText: preset.themeText,
      themeBackground: preset.themeBackground
    }));
    setRestaurantMessage(`Preset "${preset.label}" loaded. Click save to apply it.`);
    setRestaurantError("");
  }

  return (
    <section className="manager-panel">
      <p className="section-label">Manager controls</p>
      <h2>Update the live experience</h2>
      <p className="field-note">
        Add dishes, revise the venue profile, and update dish imagery without leaving
        the customer-facing surface.
      </p>

      <div className="manager-grid">
        <div className="manager-section">
          <h3>Add a menu item</h3>
          <form className="manager-form" onSubmit={handleSubmit}>
            <input
              placeholder="Dish name"
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              required
            />
            <textarea
              placeholder="Description"
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              required
            />
            <input
              placeholder="Category"
              value={form.category}
              onChange={(event) =>
                setForm((current) => ({ ...current, category: event.target.value }))
              }
              required
            />
            <input
              type="number"
              min="0"
              placeholder="Price"
              value={form.price}
              onChange={(event) =>
                setForm((current) => ({ ...current, price: event.target.value }))
              }
              required
            />
            <input
              placeholder="Optional dish image URL"
              value={form.imageUrl}
              onChange={(event) =>
                setForm((current) => ({ ...current, imageUrl: event.target.value }))
              }
            />
            <textarea
              placeholder="Optional recipe notes or preparation summary"
              value={form.recipeNotes}
              onChange={(event) =>
                setForm((current) => ({ ...current, recipeNotes: event.target.value }))
              }
            />
            <input
              placeholder="Optional YouTube recipe link"
              value={form.youtubeUrl}
              onChange={(event) =>
                setForm((current) => ({ ...current, youtubeUrl: event.target.value }))
              }
            />
            <button type="submit">Add item</button>
          </form>
          {message ? <p className="field-note">{message}</p> : null}
        </div>

        <div className="manager-section">
          <h3>Update dish recipe media</h3>
          <div className="manager-menu-list">
            {items.map((item) => (
              <form
                className="manager-menu-item"
                key={item.id}
                onSubmit={(event) => handleImageSubmit(event, item)}
              >
                <div>
                  <strong>{item.name}</strong>
                  <p className="field-note">{item.category}</p>
                  <p className="field-note">
                    {imageForms[item.id]?.inStock ?? item.inStock ? "In stock" : "Out of stock"}
                  </p>
                </div>
                <input
                  placeholder="Dish image URL"
                  value={imageForms[item.id]?.imageUrl || ""}
                  onChange={(event) =>
                    setImageForms((current) => ({
                      ...current,
                      [item.id]: {
                        ...current[item.id],
                        imageUrl: event.target.value
                      }
                    }))
                  }
                />
                <textarea
                  placeholder="Recipe notes"
                  value={imageForms[item.id]?.recipeNotes || ""}
                  onChange={(event) =>
                    setImageForms((current) => ({
                      ...current,
                      [item.id]: {
                        ...current[item.id],
                        recipeNotes: event.target.value
                      }
                    }))
                  }
                />
                <input
                  placeholder="YouTube recipe link"
                  value={imageForms[item.id]?.youtubeUrl || ""}
                  onChange={(event) =>
                    setImageForms((current) => ({
                      ...current,
                      [item.id]: {
                        ...current[item.id],
                        youtubeUrl: event.target.value
                      }
                    }))
                  }
                />
                <div className="form-actions">
                  <button type="submit">Save recipe media</button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => handleToggleStock(item)}
                  >
                    {imageForms[item.id]?.inStock ?? item.inStock ? "Mark out of stock" : "Mark back in stock"}
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => handleDeleteItem(item)}
                  >
                    Remove from menu
                  </button>
                </div>
              </form>
            ))}
          </div>
          {imageMessage ? <p className="field-note">{imageMessage}</p> : null}
          {stockMessage ? <p className="field-note">{stockMessage}</p> : null}
        </div>

        <div className="manager-section manager-section--full">
          <h3>Save restaurant details</h3>
          <form className="restaurant-form" onSubmit={handleRestaurantSubmit}>
            <input
              placeholder="Restaurant name"
              value={restaurantForm.name}
              onChange={(event) =>
                setRestaurantForm((current) => ({ ...current, name: event.target.value }))
              }
              required
            />
            <input
              placeholder="Tagline"
              value={restaurantForm.tagline}
              onChange={(event) =>
                setRestaurantForm((current) => ({ ...current, tagline: event.target.value }))
              }
              required
            />
            <textarea
              placeholder="Physical address"
              value={restaurantForm.address}
              onChange={(event) =>
                setRestaurantForm((current) => ({ ...current, address: event.target.value }))
              }
              required
            />
            <input
              placeholder="Opening hours"
              value={restaurantForm.openHours}
              onChange={(event) =>
                setRestaurantForm((current) => ({ ...current, openHours: event.target.value }))
              }
              required
            />
            <input
              type="number"
              step="any"
              placeholder="Latitude"
              value={restaurantForm.latitude}
              onChange={(event) =>
                setRestaurantForm((current) => ({ ...current, latitude: event.target.value }))
              }
              required
            />
            <input
              type="number"
              step="any"
              placeholder="Longitude"
              value={restaurantForm.longitude}
              onChange={(event) =>
                setRestaurantForm((current) => ({ ...current, longitude: event.target.value }))
              }
              required
            />
            <textarea
              placeholder="Delivery notes for customers"
              value={restaurantForm.deliveryNotes}
              onChange={(event) =>
                setRestaurantForm((current) => ({
                  ...current,
                  deliveryNotes: event.target.value
                }))
              }
              required
            />
            <div className="theme-grid">
              <label className="theme-field">
                <span>Primary color</span>
                <input
                  type="color"
                  value={restaurantForm.themePrimary}
                  onChange={(event) =>
                    setRestaurantForm((current) => ({
                      ...current,
                      themePrimary: event.target.value
                    }))
                  }
                />
              </label>
              <label className="theme-field">
                <span>Secondary color</span>
                <input
                  type="color"
                  value={restaurantForm.themeSecondary}
                  onChange={(event) =>
                    setRestaurantForm((current) => ({
                      ...current,
                      themeSecondary: event.target.value
                    }))
                  }
                />
              </label>
              <label className="theme-field">
                <span>Surface color</span>
                <input
                  type="color"
                  value={restaurantForm.themeSurface}
                  onChange={(event) =>
                    setRestaurantForm((current) => ({
                      ...current,
                      themeSurface: event.target.value
                    }))
                  }
                />
              </label>
              <label className="theme-field">
                <span>Text color</span>
                <input
                  type="color"
                  value={restaurantForm.themeText}
                  onChange={(event) =>
                    setRestaurantForm((current) => ({
                      ...current,
                      themeText: event.target.value
                    }))
                  }
                />
              </label>
              <label className="theme-field">
                <span>Background color</span>
                <input
                  type="color"
                  value={restaurantForm.themeBackground}
                  onChange={(event) =>
                    setRestaurantForm((current) => ({
                      ...current,
                      themeBackground: event.target.value
                    }))
                  }
                />
              </label>
            </div>
            <div className="theme-presets">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="secondary-button"
                  onClick={() => applyThemePreset(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <button type="submit">Save restaurant location</button>
          </form>
          {restaurantMessage ? <p className="field-note">{restaurantMessage}</p> : null}
          {restaurantError ? <p className="field-note">{restaurantError}</p> : null}
        </div>
      </div>
    </section>
  );
}
