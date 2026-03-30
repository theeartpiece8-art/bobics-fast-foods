import { useEffect, useMemo, useState } from "react";
import Menu from "./components/Menu";
import OrderForm from "./components/OrderForm";
import FeedbackForm from "./components/FeedbackForm";
import AIAssistant from "./components/AIAssistant";
import InquiryForm from "./components/InquiryForm";
import SuggestionBox from "./components/SuggestionBox";
import MembershipPanel from "./components/MembershipPanel";
import AdminPage from "./components/AdminPage";
import AdminLogin from "./components/AdminLogin";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";
const ADMIN_STORAGE_KEY = "addictive-flavours-admin-session";

const FALLBACK_STORY = [
  "Smoked grill wraps",
  "Pepper-bright bowls",
  "Late-night bottled drinks"
];

const FALLBACK_CAMPAIGNS = [
  {
    id: "campaign-night",
    eyebrow: "Flash grill drop",
    title: "Night bites under 20k",
    detail: "Quick fire combos and bottled drinks for after-hours orders.",
    cta: "Shop low-price picks"
  },
  {
    id: "campaign-members",
    eyebrow: "Members first",
    title: "Unlock exclusive meal bundles",
    detail: "Sign in for loyalty pricing, early drops, and members-only pairings.",
    cta: "View member offers"
  }
];

const BACKGROUND_SCENES = ["scene-ember", "scene-citrus", "scene-night"];

function normalizeArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeOrder(order) {
  const legacyItems = [];

  if (order?.itemName || order?.itemId) {
    legacyItems.push({
      itemId: Number(order.itemId) || 0,
      itemName: order.itemName || "Dish",
      quantity: Number(order.quantity) || 1
    });
  }

  if (order?.item?.name) {
    legacyItems.push({
      itemId: Number(order.item.id) || 0,
      itemName: order.item.name,
      quantity: Number(order.quantity) || 1
    });
  }

  return {
    ...order,
    items: normalizeArray(order?.items).length > 0 ? order.items : legacyItems
  };
}

function getOrderItems(order) {
  return normalizeArray(order?.items);
}

function formatCurrency(value) {
  return `UGX ${Math.round(value || 0).toLocaleString()}`;
}

function buildThemeVariables(restaurant) {
  return {
    "--accent": restaurant?.themePrimary || "#f67e37",
    "--accent-soft": restaurant?.themeSecondary || "#ffc378",
    "--panel": restaurant?.themeSurface || "#241813",
    "--text": restaurant?.themeText || "#f7efe1",
    "--page-bg": restaurant?.themeBackground || "#150f0c",
    "--heading-glow": `${restaurant?.themePrimary || "#f67e37"}33`
  };
}

export default function App() {
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [members, setMembers] = useState([]);
  const [restaurant, setRestaurant] = useState(null);
  const [inquiries, setInquiries] = useState([]);
  const [memberOffers, setMemberOffers] = useState([]);
  const [activeMember, setActiveMember] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [selectionVersion, setSelectionVersion] = useState(0);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [adminSession, setAdminSession] = useState(() => {
    try {
      const stored = window.localStorage.getItem(ADMIN_STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [view, setView] = useState(
    window.location.hash === "#admin" ? "admin" : "customer"
  );
  const [status, setStatus] = useState("Loading menu...");

  async function loadMenu() {
    try {
      const [
        menuResponse,
        restaurantResponse,
        orderResponse,
        feedbackResponse,
        inquiryResponse,
        offerResponse,
        memberResponse
      ] = await Promise.all([
        fetch(`${API_BASE}/menu`),
        fetch(`${API_BASE}/restaurant`),
        fetch(`${API_BASE}/order`),
        fetch(`${API_BASE}/feedback`),
        fetch(`${API_BASE}/inquiry`),
        fetch(`${API_BASE}/member/offers`),
        fetch(`${API_BASE}/member`)
      ]);
      const menuData = await menuResponse.json();
      const restaurantData = await restaurantResponse.json();
      const orderData = await orderResponse.json();
      const feedbackData = await feedbackResponse.json();
      const inquiryData = await inquiryResponse.json();
      const offerData = await offerResponse.json();
      const memberData = await memberResponse.json();
      setMenuItems(normalizeArray(menuData));
      setRestaurant(restaurantData);
      setOrders(normalizeArray(orderData).map(normalizeOrder));
      setFeedback(normalizeArray(feedbackData));
      setInquiries(normalizeArray(inquiryData));
      setMemberOffers(normalizeArray(offerData));
      setMembers(normalizeArray(memberData));
      setStatus("Fresh menu and restaurant details loaded.");
    } catch (error) {
      setStatus("Backend unavailable. Showing local experience only.");
    }
  }

  useEffect(() => {
    loadMenu();
  }, []);

  useEffect(() => {
    async function verifySession() {
      if (!adminSession?.token) {
        return;
      }

      try {
        const response = await fetch(`${API_BASE}/admin/session`, {
          headers: {
            Authorization: `Bearer ${adminSession.token}`
          }
        });

        if (!response.ok) {
          throw new Error("Session expired");
        }

        const data = await response.json();
        setAdminSession((current) =>
          current
            ? {
                ...current,
                admin: data.admin
              }
            : current
        );
      } catch {
        window.localStorage.removeItem(ADMIN_STORAGE_KEY);
        setAdminSession(null);
      }
    }

    verifySession();
  }, [adminSession?.token]);

  useEffect(() => {
    function syncView() {
      setView(window.location.hash === "#admin" ? "admin" : "customer");
    }

    window.addEventListener("hashchange", syncView);
    return () => window.removeEventListener("hashchange", syncView);
  }, []);

  useEffect(() => {
    const liveItems = menuItems.filter((item) => item.inStock !== false);

    if (liveItems.length <= 1) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setSpotlightIndex((current) => (current + 1) % liveItems.length);
    }, 4200);

    return () => window.clearInterval(intervalId);
  }, [menuItems]);

  async function placeOrder(order) {
    const response = await fetch(`${API_BASE}/order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order)
    });
    const data = await response.json();
    setOrders((current) => [normalizeOrder(data), ...current]);
    setCartItems([]);
    return data;
  }

  async function submitFeedback(entry) {
    const response = await fetch(`${API_BASE}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry)
    });
    const data = await response.json();
    setFeedback((current) => [data, ...current]);
    return data;
  }

  async function submitSuggestion(entry) {
    const response = await fetch(`${API_BASE}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...entry,
        name: "Anonymous",
        anonymous: true,
        type: "suggestion"
      })
    });
    const data = await response.json();
    setFeedback((current) => [data, ...current]);
    return data;
  }

  async function uploadMenuItem(item) {
    const response = await fetch(`${API_BASE}/menu`, {
      method: "POST",
      headers: buildAdminHeaders(),
      body: JSON.stringify(item)
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to add menu item.");
    }

    setMenuItems((current) => [...current, data]);
    return data;
  }

  async function updateMenuItem(id, updates) {
    const response = await fetch(`${API_BASE}/menu/${id}`, {
      method: "PUT",
      headers: buildAdminHeaders(),
      body: JSON.stringify(updates)
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to update menu item.");
    }

    setMenuItems((current) =>
      current.map((item) => (item.id === id ? data : item))
    );
    return data;
  }

  async function deleteMenuItem(id) {
    const response = await fetch(`${API_BASE}/menu/${id}`, {
      method: "DELETE",
      headers: buildAdminHeaders(false)
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to remove menu item.");
    }

    setMenuItems((current) => current.filter((item) => item.id !== id));
    setCartItems((current) => current.filter((entry) => entry.itemId !== id));
    return data.item;
  }

  async function saveRestaurantProfile(profile) {
    const response = await fetch(`${API_BASE}/restaurant`, {
      method: "PUT",
      headers: buildAdminHeaders(),
      body: JSON.stringify(profile)
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to save restaurant details.");
    }

    setRestaurant(data);
    return data;
  }

  async function submitInquiry(entry) {
    const response = await fetch(`${API_BASE}/inquiry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry)
    });
    const data = await response.json();
    setInquiries((current) => [data, ...current]);
    return data;
  }

  async function signUpMember(entry) {
    const response = await fetch(`${API_BASE}/member/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry)
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to create membership account.");
    }

    setActiveMember(data.member);
    setMemberOffers(data.offers);
    setMembers((current) => [data.member, ...current]);
    return data;
  }

  async function signInMember(entry) {
    const response = await fetch(`${API_BASE}/member/signin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry)
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to sign in.");
    }

    setActiveMember(data.member);
    setMemberOffers(data.offers);
    return data;
  }

  function signOutMember() {
    setActiveMember(null);
  }

  async function signInAdmin(credentials) {
    const response = await fetch(`${API_BASE}/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials)
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to sign in as admin.");
    }

    setAdminSession(data);
    window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(data));
    return data;
  }

  function signOutAdmin() {
    window.localStorage.removeItem(ADMIN_STORAGE_KEY);
    setAdminSession(null);
  }

  function addToCart(item) {
    setCartItems((current) => {
      const existing = current.find((entry) => entry.itemId === item.id);

      if (existing) {
        return current.map((entry) =>
          entry.itemId === item.id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry
        );
      }

      return [
        ...current,
        {
          itemId: item.id,
          itemName: item.name,
          quantity: 1
        }
      ];
    });
    setSelectionVersion((current) => current + 1);
  }

  function updateCartItem(itemId, quantity) {
    if (!quantity || quantity < 1) {
      return;
    }

    setCartItems((current) =>
      current.map((entry) =>
        entry.itemId === itemId ? { ...entry, quantity } : entry
      )
    );
  }

  function removeCartItem(itemId) {
    setCartItems((current) => current.filter((entry) => entry.itemId !== itemId));
  }

  function decreaseCartItem(item) {
    setCartItems((current) => {
      const existing = current.find((entry) => entry.itemId === item.id);

      if (!existing) {
        return current;
      }

      if (existing.quantity <= 1) {
        return current.filter((entry) => entry.itemId !== item.id);
      }

      return current.map((entry) =>
        entry.itemId === item.id
          ? { ...entry, quantity: entry.quantity - 1 }
          : entry
      );
    });
  }

  const availableMenuItems = useMemo(
    () => menuItems.filter((item) => item.inStock !== false),
    [menuItems]
  );
  const featuredItems = useMemo(() => availableMenuItems.slice(0, 3), [availableMenuItems]);
  const spotlightItem =
    availableMenuItems[spotlightIndex] || featuredItems[0] || availableMenuItems[0] || null;
  const latestFeedback = feedback
    .filter((entry) => entry.type !== "suggestion")
    .slice(0, 2);
  const latestOrders = orders.slice(0, 3);
  const latestSuggestions = feedback
    .filter((entry) => entry.type === "suggestion")
    .slice(0, 3);
  const cartTotal = cartItems.reduce((sum, cartItem) => {
    const item = menuItems.find((entry) => entry.id === cartItem.itemId);
    return sum + (item ? item.price * cartItem.quantity : 0);
  }, 0);
  const categoryHighlights = useMemo(
    () => [...new Set(availableMenuItems.map((item) => item.category).filter(Boolean))].slice(0, 5),
    [availableMenuItems]
  );
  const budgetPicks = useMemo(
    () => [...availableMenuItems].sort((a, b) => a.price - b.price).slice(0, 4),
    [availableMenuItems]
  );
  const premiumPicks = useMemo(
    () => [...availableMenuItems].sort((a, b) => b.price - a.price).slice(0, 4),
    [availableMenuItems]
  );
  const memberPicks = useMemo(
    () =>
      memberOffers.length > 0
        ? memberOffers.slice(0, 3).map((offer, index) => ({
            id: `member-offer-${offer.id}`,
            name: offer.title,
            category: offer.badge,
            description: offer.description,
            price: premiumPicks[index]?.price || budgetPicks[index]?.price || 0,
            imageUrl: premiumPicks[index]?.imageUrl || budgetPicks[index]?.imageUrl || spotlightItem?.imageUrl || ""
          }))
        : [],
    [budgetPicks, memberOffers, premiumPicks, spotlightItem]
  );
  const campaignCards = useMemo(() => {
    if (availableMenuItems.length === 0) {
      return FALLBACK_CAMPAIGNS;
    }

    return [
      {
        id: "campaign-deals",
        eyebrow: "Hot deals",
        title: `${formatCurrency(budgetPicks[0]?.price)} starter picks`,
        detail: `Start with ${budgetPicks.map((item) => item.name).slice(0, 2).join(" and ") || "budget-friendly combos"}.`,
        cta: "Jump to menu"
      },
      {
        id: "campaign-member-live",
        eyebrow: "Member lane",
        title: memberOffers[0]?.title || "Exclusive bundle access",
        detail:
          memberOffers[0]?.description ||
          "Join membership to unlock better value bundles and preview-only specials.",
        cta: activeMember ? "Open offers" : "Join membership"
      },
      {
        id: "campaign-popular",
        eyebrow: "Popular now",
        title: premiumPicks[0]?.name || "Signature grill picks",
        detail:
          premiumPicks[0]?.description ||
          "Best-performing dishes, sharp flavor, and quick-add ordering.",
        cta: "Shop popular"
      }
    ];
  }, [activeMember, availableMenuItems.length, budgetPicks, memberOffers, premiumPicks]);
  const themeVariables = buildThemeVariables(restaurant);

  function buildAdminHeaders(includeJson = true) {
    const headers = {};

    if (includeJson) {
      headers["Content-Type"] = "application/json";
    }

    if (adminSession?.token) {
      headers.Authorization = `Bearer ${adminSession.token}`;
    }

    return headers;
  }

  if (view === "admin") {
    if (!adminSession?.token) {
      return (
        <AdminLogin
          themeStyle={themeVariables}
          onLogin={signInAdmin}
          onBack={() => {
            window.location.hash = "#customer";
          }}
        />
      );
    }

    return (
      <AdminPage
        themeStyle={themeVariables}
        adminUser={adminSession.admin}
        menuItems={menuItems}
        orders={orders}
        feedback={feedback}
        inquiries={inquiries}
        members={members}
        memberOffers={memberOffers}
        restaurant={restaurant}
        onUploadMenuItem={uploadMenuItem}
        onUpdateMenuItem={updateMenuItem}
        onDeleteMenuItem={deleteMenuItem}
        onSaveRestaurantProfile={saveRestaurantProfile}
        onSignOut={signOutAdmin}
      />
    );
  }

  return (
    <main className="page-shell" id="customer" style={themeVariables}>
      <a
        className="checkout-fab"
        href="#order"
        aria-label="Open cart and checkout"
        title="Open cart and checkout"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 5h14l-1.6 7.2a2 2 0 0 1-2 1.6H10a2 2 0 0 1-2-1.5L6.2 4.5H3V3h4l.6 2Zm2.7 7.3h7.7a.5.5 0 0 0 .5-.4l1.1-5.4H7.8l1.9 5.8ZM10 21a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm7 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" />
        </svg>
        {cartItems.length > 0 ? (
          <span className="checkout-fab__count">{cartItems.length}</span>
        ) : null}
      </a>

      <nav className="quick-nav" aria-label="Quick page navigation">
        <a className="quick-nav__item" href="#top" aria-label="Go to top of page">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 4.2 4.5 10.8l1 1.2 1.9-1.7V20h4.8v-5.1h2.6V20h4.8v-9.7l1.9 1.7 1-1.2L12 4.2Z" />
          </svg>
          <span>Home</span>
        </a>
        <a className="quick-nav__item" href="#menu" aria-label="Go to menu section">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 4h14v3H5V4Zm0 6h14v3H5v-3Zm0 6h9v3H5v-3Z" />
          </svg>
          <span>Menu</span>
        </a>
        <a
          className="quick-nav__item"
          href="#membership"
          aria-label="Go to membership section"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3.5 14.5 8l5 .7-3.6 3.5.8 5-4.7-2.5-4.6 2.5.8-5L4.6 8.7l5-.7L12 3.5Z" />
          </svg>
          <span>Offers</span>
        </a>
        <a className="quick-nav__item" href="#support" aria-label="Go to support section">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 4a8 8 0 0 0-8 8v5h4.5l2.2 2.2a1 1 0 0 0 1.7-.7V17h3.2a8 8 0 0 0 4.4-14.7A7.9 7.9 0 0 0 12 4Zm0 1.6a6.4 6.4 0 0 1 3.5 11.8H11v2.5L8.9 17H5.6v-5a6.4 6.4 0 0 1 6.4-6.4Zm-2.2 4.1h4.4v1.6H9.8V9.7Zm0 3h7v1.6h-7v-1.6Z" />
          </svg>
          <span>Support</span>
        </a>
        <a className="quick-nav__item" href="#visit" aria-label="Go to visit section">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3.5a6.6 6.6 0 0 0-6.6 6.6c0 4.7 6.6 10.4 6.6 10.4s6.6-5.7 6.6-10.4A6.6 6.6 0 0 0 12 3.5Zm0 8.9a2.3 2.3 0 1 1 0-4.7 2.3 2.3 0 0 1 0 4.7Z" />
          </svg>
          <span>Visit</span>
        </a>
      </nav>

      <section className="hero-band">
        <header className="topbar">
          <a className="brand-mark" href="#top">
            <span className="brand-mark__name">
              {restaurant?.name || "Addictive Flavours"}
            </span>
            <span className="brand-mark__meta">Kampala street kitchen</span>
          </a>
          <nav className="topbar-nav" aria-label="Page">
            <a href="#menu">Menu</a>
            <a href="#membership">Membership</a>
            <a href="#order">Order</a>
            <a href="#support">Support</a>
            <a href="#visit">Visit</a>
          </nav>
        </header>

        <div className="hero-band__image" aria-hidden="true" />

        <div className="hero-layout" id="top">
          <div className="hero-copy">
            <p className="hero-kicker">Street food, bottled lightning</p>
            <h1>{restaurant?.name || "Addictive Flavours"}</h1>
            <p className="hero-lead">
              {restaurant?.tagline ||
                "Fast fire-grilled plates, bright house drinks, and a pickup-to-delivery flow built for the late crowd."}
            </p>
            <div className="hero-actions">
              <a className="button-primary" href="#order">
                Start an order
              </a>
              <a className="button-secondary" href="#membership">
                Join membership
              </a>
            </div>
            <div className="hero-storyline">
              {(featuredItems.length > 0
                ? featuredItems.map((item) => item.name)
                : FALLBACK_STORY
              ).map((entry) => (
                <span key={entry}>{entry}</span>
              ))}
            </div>

            {spotlightItem ? (
              <div className="hero-spotlight">
                <p className="section-label">Now spotlighted</p>
                <strong>{spotlightItem.name}</strong>
                <p className="field-note">{spotlightItem.description}</p>
                <div className="hero-spotlight__actions">
                  <button type="button" onClick={() => addToCart(spotlightItem)}>
                    Add spotlight dish
                  </button>
                  <a className="inline-link" href="#menu">
                    Explore full menu
                  </a>
                </div>
              </div>
            ) : null}
          </div>

          <aside className="hero-aside" id="visit">
            <p className="section-label">Tonight at the pass</p>
            <h2>{restaurant?.address || "Restaurant location loads here."}</h2>
            <p className="hero-aside__meta">
              {restaurant?.openHours || "Opening hours coming soon."}
            </p>
            <p className="hero-aside__copy">
              {restaurant?.deliveryNotes ||
                "Drop your live pin at checkout for a cleaner handoff and faster routing."}
            </p>
            {restaurant ? (
              <a
                className="inline-link"
                href={`https://www.google.com/maps?q=${restaurant.latitude},${restaurant.longitude}`}
                target="_blank"
                rel="noreferrer"
              >
                Open map and route
              </a>
            ) : null}
            <span className="status-pill">{status}</span>
          </aside>
        </div>
      </section>

      {cartItems.length > 0 ? (
        <section className="cart-ribbon">
          <div>
            <p className="section-label">Live cart</p>
            <strong>
              {cartItems.length} dish lines / UGX {cartTotal.toLocaleString()}
            </strong>
          </div>
          <div className="cart-ribbon__actions">
            <span className="field-note">
              {cartItems
                .slice(0, 3)
                .map((item) => `${item.itemName} x${item.quantity}`)
                .join(", ")}
            </span>
            <a className="inline-link" href="#order">
              Jump to checkout
            </a>
          </div>
        </section>
      ) : null}

      <section className="commerce-stage">
        <div className="commerce-stage__header">
          <div className="section-intro">
            <p className="section-label">Shop the kitchen</p>
            <h2>Deals, popular picks, and member lanes in one scrolling storefront.</h2>
          </div>
          <div className="commerce-stage__meta">
            {categoryHighlights.map((category) => (
              <span className="chip" key={category}>
                {category}
              </span>
            ))}
          </div>
        </div>

        <div className="campaign-grid">
          {campaignCards.map((campaign) => (
            <article className="campaign-card" key={campaign.id}>
              <p className="section-label">{campaign.eyebrow}</p>
              <h3>{campaign.title}</h3>
              <p>{campaign.detail}</p>
              <a
                className="inline-link"
                href={
                  campaign.id === "campaign-member-live" ? "#membership" : "#menu"
                }
              >
                {campaign.cta}
              </a>
            </article>
          ))}
        </div>

        <div className="promo-strip">
          <div className="promo-strip__copy">
            <p className="section-label">Marketplace rhythm</p>
            <strong>{formatCurrency(cartTotal)} currently in cart</strong>
            <span>{orders.length} recent orders give the page live demand energy.</span>
          </div>
          <div className="promo-strip__actions">
            <a className="button-primary" href="#menu">
              Browse hot deals
            </a>
            <a className="button-secondary" href="#order">
              Open cart
            </a>
          </div>
        </div>
      </section>

      <section className="rail-stage">
        <div className="rail-shell">
          <div className="rail-header">
            <div>
              <p className="section-label">Hot deals</p>
              <h3>Budget-friendly fast picks</h3>
            </div>
            <a className="inline-link" href="#menu">
              Shop all
            </a>
          </div>
          <div className="shop-rail">
            {budgetPicks.map((item) => (
              <article
                className="shop-card"
                key={`budget-${item.id}`}
                style={{
                  backgroundImage: `linear-gradient(180deg, rgba(17, 10, 7, 0.18), rgba(17, 10, 7, 0.88)), url(${item.imageUrl || spotlightItem?.imageUrl || ""})`
                }}
              >
                <span className="status-pill">Save pick</span>
                <strong>{item.name}</strong>
                <p>{item.description}</p>
                <div className="shop-card__footer">
                  <span>{formatCurrency(item.price)}</span>
                  <button type="button" onClick={() => addToCart(item)}>
                    Quick add
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="rail-shell">
          <div className="rail-header">
            <div>
              <p className="section-label">Popular now</p>
              <h3>Higher-ticket signature plates</h3>
            </div>
            <a className="inline-link" href="#menu">
              Explore menu
            </a>
          </div>
          <div className="shop-rail">
            {premiumPicks.map((item) => (
              <article
                className="shop-card"
                key={`premium-${item.id}`}
                style={{
                  backgroundImage: `linear-gradient(180deg, rgba(17, 10, 7, 0.2), rgba(17, 10, 7, 0.88)), url(${item.imageUrl || spotlightItem?.imageUrl || ""})`
                }}
              >
                <span className="status-pill">Popular</span>
                <strong>{item.name}</strong>
                <p>{item.description}</p>
                <div className="shop-card__footer">
                  <span>{formatCurrency(item.price)}</span>
                  <button type="button" onClick={() => addToCart(item)}>
                    Add now
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        {memberPicks.length > 0 ? (
          <div className="rail-shell rail-shell--member">
            <div className="rail-header">
              <div>
                <p className="section-label">Member lane</p>
                <h3>Exclusive offer-led picks</h3>
              </div>
              <a className="inline-link" href="#membership">
                {activeMember ? "See perks" : "Join now"}
              </a>
            </div>
            <div className="shop-rail">
              {memberPicks.map((item) => (
                <article
                  className="shop-card shop-card--member"
                  key={item.id}
                  style={{
                    backgroundImage: `linear-gradient(180deg, rgba(17, 10, 7, 0.22), rgba(17, 10, 7, 0.9)), url(${item.imageUrl || spotlightItem?.imageUrl || ""})`
                  }}
                >
                  <span className="status-pill">{item.category}</span>
                  <strong>{item.name}</strong>
                  <p>{item.description}</p>
                  <div className="shop-card__footer">
                    <span>{formatCurrency(item.price)}</span>
                    <a className="inline-link" href="#membership">
                      Unlock
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <section className="feature-strip" id="menu">
        <div className="section-intro">
          <p className="section-label">Signature spread</p>
          <h2>Built around a short menu that hits fast, reads clearly, and now shows each dish with its own visual mood.</h2>
        </div>

        <div className="feature-strip__rail">
          {featuredItems.length > 0 ? (
            featuredItems.map((item, index) => (
              <article className="feature-dish" key={item.id}>
                <span className="feature-dish__index">0{index + 1}</span>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <span className="feature-dish__meta">
                  UGX {item.price.toLocaleString()} / {item.category}
                </span>
              </article>
            ))
          ) : (
            FALLBACK_STORY.map((entry, index) => (
              <article className="feature-dish" key={entry}>
                <span className="feature-dish__index">0{index + 1}</span>
                <h3>{entry}</h3>
                <p>Menu highlights appear here as soon as the API responds with live items.</p>
                <span className="feature-dish__meta">Live menu placeholder</span>
              </article>
            ))
          )}
        </div>

        <Menu
          items={menuItems}
          cartItems={cartItems}
          onSelectItem={addToCart}
          onDecreaseItem={decreaseCartItem}
        />
      </section>

      <section className="membership-stage" id="membership">
        <div className="section-intro">
          <p className="section-label">Exclusive access</p>
          <h2>Create a membership account so customers can unlock promotions, preview drops, and loyalty perks.</h2>
        </div>

        <MembershipPanel
          offers={memberOffers}
          member={activeMember}
          onSignUp={signUpMember}
          onSignIn={signInMember}
          onSignOut={signOutMember}
        />
      </section>

      <section className="service-stage">
        <div className="section-intro">
          <p className="section-label">Order flow</p>
          <h2>Place one order with several dishes, then share a live location for a smoother handoff.</h2>
        </div>

        <div className="service-stage__layout">
          <div className="service-stage__narrative">
            <p>
              The experience is tuned for motion: browse, save, add several dishes,
              then send one combined order instead of checking out item by item.
            </p>
            <div className="signal-list">
              <span>Multi-dish cart</span>
              <span>Fresh menu direct from the API</span>
              <span>Order and feedback activity on-page</span>
            </div>

            <div className="activity-ribbon">
              <div>
                <strong>{orders.length}</strong>
                <span>orders logged</span>
              </div>
              <div>
                <strong>{feedback.length}</strong>
                <span>feedback notes</span>
              </div>
              <div>
                <strong>{cartItems.length}</strong>
                <span>cart lines active</span>
              </div>
            </div>
          </div>

          <OrderForm
            cartItems={cartItems}
            items={menuItems}
            onSubmit={placeOrder}
            onUpdateCartItem={updateCartItem}
            onRemoveCartItem={removeCartItem}
            restaurant={restaurant}
            selectionVersion={selectionVersion}
          />
        </div>

        <div className="insight-grid">
          <FeedbackForm onSubmit={submitFeedback} />

          <section className="activity-panel">
            <div>
              <p className="section-label">Live pulse</p>
              <h3>Fresh activity from the floor</h3>
            </div>

            <div className="activity-list">
              <article>
                <h4>Recent orders</h4>
                {latestOrders.length === 0 ? (
                  <p>No orders yet. The first checkout will appear here.</p>
                ) : (
                  latestOrders.map((order) => (
                    <p key={order.id}>
                      {order.customerName} ordered{" "}
                      {getOrderItems(order)
                        .map((item) => `${item.itemName} x${item.quantity}`)
                        .join(", ")}
                      .
                    </p>
                  ))
                )}
              </article>

              <article>
                <h4>Latest feedback</h4>
                {latestFeedback.length === 0 ? (
                  <p>Customer notes will appear here after feedback is sent.</p>
                ) : (
                  latestFeedback.map((entry) => (
                    <p key={entry.id}>
                      {entry.name}: "{entry.message}"
                    </p>
                  ))
                )}
              </article>
            </div>
          </section>
        </div>
      </section>

      <section className="support-stage" id="support">
        <div className="section-intro">
          <p className="section-label">Help and ideas</p>
          <h2>Customers can now get instant guidance, send service inquiries, and drop anonymous suggestions in one dedicated section.</h2>
        </div>

        <div className="support-grid">
          <AIAssistant
            items={menuItems}
            restaurant={restaurant}
            offers={memberOffers}
            member={activeMember}
          />
          <InquiryForm onSubmit={submitInquiry} />
          <SuggestionBox onSubmit={submitSuggestion} />

          <section className="activity-panel">
            <div>
              <p className="section-label">Service desk</p>
              <h3>Recent inquiries and suggestions</h3>
            </div>

            <div className="activity-list activity-list--stack">
              <article>
                <h4>Customer service inquiries</h4>
                {inquiries.length === 0 ? (
                  <p>No customer service inquiries yet.</p>
                ) : (
                  inquiries.slice(0, 3).map((entry) => (
                    <p key={entry.id}>
                      {entry.name} / {entry.topic}: {entry.message}
                    </p>
                  ))
                )}
              </article>

              <article>
                <h4>Anonymous suggestions</h4>
                {latestSuggestions.length === 0 ? (
                  <p>Anonymous suggestions will appear here after submission.</p>
                ) : (
                  latestSuggestions.map((entry) => (
                    <p key={entry.id}>"{entry.message}"</p>
                  ))
                )}
              </article>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
