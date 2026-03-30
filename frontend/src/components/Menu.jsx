import { useEffect, useMemo, useState } from "react";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80";

export default function Menu({ items, cartItems, onSelectItem, onDecreaseItem }) {
  const [openItemId, setOpenItemId] = useState(null);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [sortMode, setSortMode] = useState("featured");
  const [favoriteIds, setFavoriteIds] = useState([]);

  useEffect(() => {
    const stored = window.localStorage.getItem("addictive-flavours-favorites");
    if (stored) {
      setFavoriteIds(JSON.parse(stored));
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(
      "addictive-flavours-favorites",
      JSON.stringify(favoriteIds)
    );
  }, [favoriteIds]);

  const categories = useMemo(
    () => ["All", ...new Set(items.map((item) => item.category))],
    [items]
  );

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    let result = items.filter((item) => {
      const matchesQuery =
        !normalizedQuery ||
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery);

      const matchesCategory =
        activeCategory === "All" || item.category === activeCategory;

      return matchesQuery && matchesCategory;
    });

    if (sortMode === "price-asc") {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sortMode === "price-desc") {
      result = [...result].sort((a, b) => b.price - a.price);
    } else if (sortMode === "favorites") {
      result = result.filter((item) => favoriteIds.includes(item.id));
    }

    return result;
  }, [items, query, activeCategory, sortMode, favoriteIds]);

  const surprisePick = useMemo(() => {
    if (filteredItems.length === 0) {
      return null;
    }

    return filteredItems[Math.floor(filteredItems.length / 2)];
  }, [filteredItems]);

  function toggleFavorite(id) {
    setFavoriteIds((current) =>
      current.includes(id)
        ? current.filter((entry) => entry !== id)
        : [...current, id]
    );
  }

  return (
    <section className="menu-section">
      <div className="menu-section__intro">
        <p className="section-label">Full menu</p>
        <h2>Short, bold, and easy to scan.</h2>
        <p className="meta-copy">
          Search, filter, save favorites, and jump straight from discovery into
          checkout.
        </p>

        <div className="menu-tools">
          <input
            placeholder="Search dishes, categories, or ingredients"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select value={sortMode} onChange={(event) => setSortMode(event.target.value)}>
            <option value="featured">Sort: featured</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="favorites">Favorites only</option>
          </select>
        </div>

        <div className="menu-chips">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={category === activeCategory ? "chip chip--active" : "chip"}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {surprisePick ? (
          <div className="menu-surprise">
            <p className="section-label">Surprise pick</p>
            <strong>{surprisePick.name}</strong>
            <p className="field-note">{surprisePick.description}</p>
            <button type="button" onClick={() => onSelectItem?.(surprisePick)}>
              Add surprise pick to order
            </button>
          </div>
        ) : null}
      </div>

      <div className="menu-list">
        {filteredItems.length === 0 ? (
          <p className="meta-copy">No menu items match that filter yet.</p>
        ) : (
          filteredItems.map((item) => {
            const isOpen = openItemId === item.id;
            const isFavorite = favoriteIds.includes(item.id);
            const isAvailable = item.inStock !== false;
            const quantityInCart =
              cartItems.find((cartItem) => cartItem.itemId === item.id)?.quantity || 0;

            return (
              <article
                className={`menu-item menu-item--image${isAvailable ? "" : " menu-item--sold-out"}`}
                key={item.id}
                style={{
                  backgroundImage: `linear-gradient(0deg, rgba(18, 11, 8, 0.82), rgba(18, 11, 8, 0.34)), url(${item.imageUrl || FALLBACK_IMAGE})`
                }}
              >
                <div className="menu-item__content">
                  <div className="menu-item__topline">
                    <strong>{item.name}</strong>
                    <div className="menu-item__badges">
                      {!isAvailable ? (
                        <span className="chip chip--sold-out">Out of stock</span>
                      ) : null}
                      {quantityInCart > 0 ? (
                        <span className="chip chip--active">In cart x{quantityInCart}</span>
                      ) : null}
                      <button
                        type="button"
                        className={isFavorite ? "chip chip--active" : "chip"}
                        onClick={() => toggleFavorite(item.id)}
                      >
                        {isFavorite ? "Saved" : "Save"}
                      </button>
                    </div>
                  </div>
                  <p>{item.description}</p>
                  <p className="menu-meta">
                    UGX {item.price.toLocaleString()} / {item.category}
                  </p>
                  <div className="menu-item__actions">
                    <button
                      type="button"
                      className="secondary-button"
                      disabled={!isAvailable}
                      onClick={() => onSelectItem?.(item)}
                    >
                      {isAvailable ? "Add to order" : "Unavailable"}
                    </button>
                    {isAvailable ? (
                      <div className="menu-quantity">
                        <button
                          type="button"
                          className="secondary-button"
                          disabled={quantityInCart === 0}
                          onClick={() => onDecreaseItem?.(item)}
                          aria-label={`Reduce ${item.name} quantity`}
                        >
                          -
                        </button>
                        <span>{quantityInCart}</span>
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => onSelectItem?.(item)}
                          aria-label={`Increase ${item.name} quantity`}
                        >
                          +
                        </button>
                      </div>
                    ) : null}
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => setOpenItemId(isOpen ? null : item.id)}
                    >
                      {isOpen ? "Hide recipe details" : "View recipe details"}
                    </button>
                    {item.youtubeUrl ? (
                      <a
                        className="inline-link"
                        href={item.youtubeUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Watch on YouTube
                      </a>
                    ) : null}
                  </div>
                </div>

                {isOpen ? (
                  <div className="recipe-panel">
                    <p className="section-label">Preparation notes</p>
                    <p>
                      {item.recipeNotes ||
                        "Recipe notes have not been added yet, but the manager can update them from the control panel."}
                    </p>
                    {item.youtubeUrl ? (
                      <a
                        className="inline-link"
                        href={item.youtubeUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open recipe video
                      </a>
                    ) : (
                      <p className="field-note">
                        No YouTube recipe link has been attached yet.
                      </p>
                    )}
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
