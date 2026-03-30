import { useMemo, useState } from "react";
import ManagerUpload from "./ManagerUpload";

const WINDOWS = {
  day: { label: "Today", days: 1, bucketCount: 6 },
  week: { label: "Last 7 days", days: 7, bucketCount: 7 },
  month: { label: "Last 30 days", days: 30, bucketCount: 6 }
};

function formatCurrency(value) {
  return `UGX ${Math.round(value).toLocaleString()}`;
}

function formatTimestamp(value) {
  if (!value) {
    return "Just now";
  }

  return new Intl.DateTimeFormat("en-UG", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function formatRelativeTime(value) {
  if (!value) {
    return "just now";
  }

  const minutes = Math.max(
    1,
    Math.round((Date.now() - new Date(value).getTime()) / 60000)
  );

  if (minutes < 60) {
    return `${minutes} min ago`;
  }

  const hours = Math.round(minutes / 60);

  if (hours < 24) {
    return `${hours} hr ago`;
  }

  return `${Math.round(hours / 24)} day(s) ago`;
}

function isWithinWindow(value, days) {
  if (!value) {
    return false;
  }

  const time = new Date(value).getTime();

  if (Number.isNaN(time)) {
    return false;
  }

  const rangeStart = Date.now() - days * 24 * 60 * 60 * 1000;
  return time >= rangeStart;
}

function buildSeries(entries, bucketCount, valueGetter) {
  if (bucketCount <= 0) {
    return [];
  }

  const now = Date.now();
  const rangeStart = now - 30 * 24 * 60 * 60 * 1000;
  const bucketSize = (now - rangeStart) / bucketCount;
  const buckets = Array.from({ length: bucketCount }, (_, index) => ({
    label: `P${index + 1}`,
    value: 0
  }));

  entries.forEach((entry) => {
    const timestamp = new Date(entry.createdAt || entry.joinedAt || 0).getTime();

    if (Number.isNaN(timestamp) || timestamp < rangeStart || timestamp > now) {
      return;
    }

    const rawIndex = Math.floor((timestamp - rangeStart) / bucketSize);
    const bucketIndex = Math.min(bucketCount - 1, Math.max(0, rawIndex));
    buckets[bucketIndex].value += valueGetter(entry);
  });

  return buckets.map((bucket, index) => ({ ...bucket, label: `${index + 1}` }));
}

function buildWindowSeries(entries, days, bucketCount, valueGetter) {
  if (bucketCount <= 0) {
    return [];
  }

  const now = Date.now();
  const rangeStart = now - days * 24 * 60 * 60 * 1000;
  const bucketSize = (now - rangeStart) / bucketCount;
  const buckets = Array.from({ length: bucketCount }, (_, index) => ({
    label: `${index + 1}`,
    value: 0
  }));

  entries.forEach((entry) => {
    const timestamp = new Date(entry.createdAt || entry.joinedAt || 0).getTime();

    if (Number.isNaN(timestamp) || timestamp < rangeStart || timestamp > now) {
      return;
    }

    const rawIndex = Math.floor((timestamp - rangeStart) / bucketSize);
    const bucketIndex = Math.min(bucketCount - 1, Math.max(0, rawIndex));
    buckets[bucketIndex].value += valueGetter(entry);
  });

  return buckets;
}

function buildChange(current, previous) {
  if (current === 0 && previous === 0) {
    return "No change";
  }

  if (previous === 0) {
    return `+${current} from prior window`;
  }

  const delta = current - previous;
  const percent = Math.round((Math.abs(delta) / previous) * 100);

  if (delta === 0) {
    return "Flat vs prior window";
  }

  return `${delta > 0 ? "+" : "-"}${percent}% vs prior window`;
}

function getOrderItems(order) {
  return Array.isArray(order?.items) ? order.items : [];
}

export default function AdminPage({
  themeStyle,
  adminUser,
  menuItems,
  orders,
  feedback,
  inquiries,
  members,
  memberOffers,
  restaurant,
  onUploadMenuItem,
  onUpdateMenuItem,
  onDeleteMenuItem,
  onSaveRestaurantProfile,
  onSignOut
}) {
  const [windowKey, setWindowKey] = useState("week");
  const selectedWindow = WINDOWS[windowKey];

  const dashboard = useMemo(() => {
    const suggestionEntries = feedback.filter((entry) => entry.type === "suggestion");
    const reviewEntries = feedback.filter((entry) => entry.type !== "suggestion");
    const activeOrders = orders.filter((entry) =>
      isWithinWindow(entry.createdAt, selectedWindow.days)
    );
    const previousOrders = orders.filter(
      (entry) =>
        isWithinWindow(entry.createdAt, selectedWindow.days * 2) &&
        !isWithinWindow(entry.createdAt, selectedWindow.days)
    );
    const activeInquiries = inquiries.filter((entry) =>
      isWithinWindow(entry.createdAt, selectedWindow.days)
    );
    const activeSuggestions = suggestionEntries.filter((entry) =>
      isWithinWindow(entry.createdAt, selectedWindow.days)
    );
    const activeReviews = reviewEntries.filter((entry) =>
      isWithinWindow(entry.createdAt, selectedWindow.days)
    );
    const activeMembers = members.filter((entry) =>
      isWithinWindow(entry.joinedAt, selectedWindow.days)
    );
    const previousMembers = members.filter(
      (entry) =>
        isWithinWindow(entry.joinedAt, selectedWindow.days * 2) &&
        !isWithinWindow(entry.joinedAt, selectedWindow.days)
    );

    const activeRatings = activeReviews
      .map((entry) => Number(entry.rating))
      .filter((rating) => !Number.isNaN(rating));
    const averageRating =
      activeRatings.length > 0
        ? (activeRatings.reduce((sum, rating) => sum + rating, 0) / activeRatings.length).toFixed(1)
        : null;

    const itemDemand = new Map();
    const estimatedRevenue = activeOrders.reduce((sum, order) => {
      return (
        sum +
        getOrderItems(order).reduce((orderSum, item) => {
          const menuItem = menuItems.find((entry) => entry.id === item.itemId);
          const lineTotal = (menuItem?.price || 0) * item.quantity;
          const existing = itemDemand.get(item.itemId) || {
            itemId: item.itemId,
            name: item.itemName,
            quantity: 0,
            revenue: 0
          };

          itemDemand.set(item.itemId, {
            ...existing,
            quantity: existing.quantity + item.quantity,
            revenue: existing.revenue + lineTotal
          });

          return orderSum + lineTotal;
        }, 0)
      );
    }, 0);

    const previousRevenue = previousOrders.reduce((sum, order) => {
      return (
        sum +
        getOrderItems(order).reduce((orderSum, item) => {
          const menuItem = menuItems.find((entry) => entry.id === item.itemId);
          return orderSum + (menuItem?.price || 0) * item.quantity;
        }, 0)
      );
    }, 0);

    const topItems = Array.from(itemDemand.values())
      .sort((left, right) => {
        if (right.quantity !== left.quantity) {
          return right.quantity - left.quantity;
        }

        return right.revenue - left.revenue;
      })
      .slice(0, 4);

    const latestActivity = [
      ...activeOrders.slice(0, 4).map((order) => ({
        id: `order-${order.id}`,
        type: "Order",
        title: order.customerName,
        summary: getOrderItems(order)
          .map((item) => `${item.itemName} x${item.quantity}`)
          .join(", "),
        createdAt: order.createdAt
      })),
      ...activeInquiries.slice(0, 3).map((entry) => ({
        id: `inquiry-${entry.id}`,
        type: "Inquiry",
        title: entry.topic,
        summary: `${entry.name} via ${entry.contact}`,
        createdAt: entry.createdAt
      })),
      ...activeSuggestions.slice(0, 3).map((entry) => ({
        id: `suggestion-${entry.id}`,
        type: "Suggestion",
        title: "Anonymous note",
        summary: entry.message,
        createdAt: entry.createdAt
      })),
      ...activeMembers.slice(0, 2).map((entry) => ({
        id: `member-${entry.id}`,
        type: "Member",
        title: entry.name,
        summary: `${entry.email} joined ${entry.tier}`,
        createdAt: entry.joinedAt
      }))
    ]
      .sort(
        (left, right) =>
          new Date(right.createdAt || 0).getTime() - new Date(left.createdAt || 0).getTime()
      )
      .slice(0, 7);

    const mostRecentSignal =
      latestActivity[0]?.createdAt ||
      activeMembers[0]?.joinedAt ||
      restaurant?.updatedAt ||
      null;

    const chartSeries = {
      orders: buildWindowSeries(activeOrders, selectedWindow.days, selectedWindow.bucketCount, () => 1),
      revenue: buildWindowSeries(activeOrders, selectedWindow.days, selectedWindow.bucketCount, (order) =>
        getOrderItems(order).reduce((sum, item) => {
          const menuItem = menuItems.find((entry) => entry.id === item.itemId);
          return sum + (menuItem?.price || 0) * item.quantity;
        }, 0)
      ),
      members: buildWindowSeries(activeMembers, selectedWindow.days, selectedWindow.bucketCount, () => 1),
      satisfaction: buildWindowSeries(activeReviews, selectedWindow.days, selectedWindow.bucketCount, (entry) =>
        Number(entry.rating) || 0
      )
    };

    return {
      activeInquiries,
      activeMembers,
      activeReviews,
      activeSuggestions,
      averageRating,
      chartSeries,
      estimatedRevenue,
      latestActivity,
      mostRecentSignal,
      reviewEntries,
      topItems,
      changes: {
        orders: buildChange(activeOrders.length, previousOrders.length),
        revenue: buildChange(estimatedRevenue, previousRevenue),
        members: buildChange(activeMembers.length, previousMembers.length),
        satisfaction: averageRating
          ? `${activeReviews.length} rated visits`
          : "Waiting for ratings"
      }
    };
  }, [feedback, inquiries, members, menuItems, orders, restaurant, selectedWindow]);

  const openInquiries = dashboard.activeInquiries.filter((entry) => entry.status === "Open");

  return (
    <main className="admin-shell" style={themeStyle}>
      <section className="admin-hero">
        <div className="admin-hero__copy">
          <p className="section-label">Manager dashboard</p>
          <h1>Customer activity and kitchen signals</h1>
          <p className="field-note">
            Monitor what customers are ordering, asking for, praising, and suggesting
            across {selectedWindow.label.toLowerCase()} before you update dishes or venue details.
          </p>
        </div>

        <div className="admin-hero__meta">
          <span className="admin-badge" aria-label="Manager analytics dashboard">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 19h16v1.5H2.5V4H4v15Zm3-2V9h2.5v8H7Zm4.5 0V5h2.5v12h-2.5Zm4.5 0v-6H18v6h-2Z" />
            </svg>
            <span>Dashboard</span>
          </span>
          <span className="status-pill">
            Latest signal {formatRelativeTime(dashboard.mostRecentSignal)}
          </span>
          <span className="status-pill">
            Signed in as {adminUser?.username || "manager"}
          </span>
          <button type="button" className="chip" onClick={onSignOut}>
            Sign out
          </button>
          <a className="inline-link" href="#customer">
            Return to customer view
          </a>
        </div>
      </section>

      <section className="admin-panel admin-panel--filters">
        <div className="admin-panel__header">
          <div>
            <p className="section-label">Assessment window</p>
            <h2>Filter dashboard period</h2>
          </div>
          <p className="field-note">
            Switch between day, week, and month to compare activity velocity and demand shifts.
          </p>
        </div>

        <div className="admin-filter-row">
          {Object.entries(WINDOWS).map(([key, option]) => (
            <button
              key={key}
              type="button"
              className={`chip ${windowKey === key ? "chip--active" : ""}`}
              onClick={() => setWindowKey(key)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      <section className="admin-snapshot">
        <article className="admin-stat">
          <span className="section-label">Orders</span>
          <strong>{dashboard.chartSeries.orders.reduce((sum, entry) => sum + entry.value, 0)}</strong>
          <p>{dashboard.changes.orders}</p>
        </article>

        <article className="admin-stat">
          <span className="section-label">Revenue estimate</span>
          <strong>{formatCurrency(dashboard.estimatedRevenue)}</strong>
          <p>{dashboard.changes.revenue}</p>
        </article>

        <article className="admin-stat">
          <span className="section-label">New members</span>
          <strong>{dashboard.activeMembers.length}</strong>
          <p>{dashboard.changes.members}</p>
        </article>

        <article className="admin-stat">
          <span className="section-label">Average rating</span>
          <strong>{dashboard.averageRating ? `${dashboard.averageRating}/5` : "No ratings"}</strong>
          <p>{dashboard.changes.satisfaction}</p>
        </article>
      </section>

      <section className="admin-workspace">
        <div className="admin-main-column">
          <section className="admin-panel admin-panel--wide">
            <div className="admin-panel__header">
              <div>
                <p className="section-label">Trend charts</p>
                <h2>Activity over time</h2>
              </div>
              <p className="field-note">
                Each chart reflects the selected assessment window and helps expose spikes or drop-offs.
              </p>
            </div>

            <div className="admin-chart-grid">
              <article className="admin-chart">
                <div className="admin-chart__header">
                  <span className="section-label">Orders</span>
                  <strong>{dashboard.chartSeries.orders.reduce((sum, entry) => sum + entry.value, 0)}</strong>
                </div>
                <div className="admin-bars" aria-label="Orders trend">
                  {dashboard.chartSeries.orders.map((entry) => (
                    <div className="admin-bar" key={`orders-${entry.label}`}>
                      <span
                        className="admin-bar__fill"
                        style={{
                          height: `${Math.max(
                            12,
                            (entry.value / Math.max(1, ...dashboard.chartSeries.orders.map((item) => item.value))) *
                              100
                          )}%`
                        }}
                      />
                      <small>{entry.label}</small>
                    </div>
                  ))}
                </div>
              </article>

              <article className="admin-chart">
                <div className="admin-chart__header">
                  <span className="section-label">Revenue</span>
                  <strong>{formatCurrency(dashboard.estimatedRevenue)}</strong>
                </div>
                <div className="admin-bars" aria-label="Revenue trend">
                  {dashboard.chartSeries.revenue.map((entry) => (
                    <div className="admin-bar" key={`revenue-${entry.label}`}>
                      <span
                        className="admin-bar__fill admin-bar__fill--accent"
                        style={{
                          height: `${Math.max(
                            12,
                            (entry.value / Math.max(1, ...dashboard.chartSeries.revenue.map((item) => item.value))) *
                              100
                          )}%`
                        }}
                      />
                      <small>{entry.label}</small>
                    </div>
                  ))}
                </div>
              </article>

              <article className="admin-chart">
                <div className="admin-chart__header">
                  <span className="section-label">Members</span>
                  <strong>{dashboard.activeMembers.length}</strong>
                </div>
                <div className="admin-bars" aria-label="Member signups trend">
                  {dashboard.chartSeries.members.map((entry) => (
                    <div className="admin-bar" key={`members-${entry.label}`}>
                      <span
                        className="admin-bar__fill admin-bar__fill--soft"
                        style={{
                          height: `${Math.max(
                            12,
                            (entry.value / Math.max(1, ...dashboard.chartSeries.members.map((item) => item.value))) *
                              100
                          )}%`
                        }}
                      />
                      <small>{entry.label}</small>
                    </div>
                  ))}
                </div>
              </article>

              <article className="admin-chart">
                <div className="admin-chart__header">
                  <span className="section-label">Satisfaction</span>
                  <strong>{dashboard.averageRating ? `${dashboard.averageRating}/5` : "No data"}</strong>
                </div>
                <div className="admin-bars" aria-label="Rating trend">
                  {dashboard.chartSeries.satisfaction.map((entry) => (
                    <div className="admin-bar" key={`satisfaction-${entry.label}`}>
                      <span
                        className="admin-bar__fill admin-bar__fill--muted"
                        style={{
                          height: `${Math.max(
                            12,
                            (entry.value / Math.max(5, ...dashboard.chartSeries.satisfaction.map((item) => item.value))) *
                              100
                          )}%`
                        }}
                      />
                      <small>{entry.label}</small>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          </section>

          <section className="admin-panel admin-panel--wide">
            <div className="admin-panel__header">
              <div>
                <p className="section-label">Signals overview</p>
                <h2>Current customer activity</h2>
              </div>
              <p className="field-note">
                Use this view to assess demand, service pressure, and customer sentiment at
                a glance.
              </p>
            </div>

            <div className="admin-insight-grid">
              <article className="admin-insight">
                <span>Open inquiries</span>
                <strong>{openInquiries.length}</strong>
                <p>Customer service requests still waiting for follow-up.</p>
              </article>

              <article className="admin-insight">
                <span>Suggestions</span>
                <strong>{dashboard.activeSuggestions.length}</strong>
                <p>Anonymous improvement notes submitted during this period.</p>
              </article>

              <article className="admin-insight">
                <span>Menu coverage</span>
                <strong>{menuItems.length}</strong>
                <p>Live dishes published for browsing, recipes, and ordering.</p>
              </article>

              <article className="admin-insight">
                <span>Member offers</span>
                <strong>{memberOffers.length}</strong>
                <p>Exclusive promotions currently visible to signed-in members.</p>
              </article>
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__header">
              <div>
                <p className="section-label">Top demand</p>
                <h2>Most ordered dishes</h2>
              </div>
            </div>

            <div className="admin-list">
              {dashboard.topItems.length === 0 ? (
                <p className="field-note">
                  Top dishes will appear here as soon as customers place orders in this window.
                </p>
              ) : (
                dashboard.topItems.map((item, index) => (
                  <article className="admin-list-item" key={item.itemId}>
                    <div>
                      <span className="section-label">0{index + 1}</span>
                      <h3>{item.name}</h3>
                    </div>
                    <div className="admin-list-item__meta">
                      <strong>{item.quantity} sold</strong>
                      <span>{formatCurrency(item.revenue)}</span>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__header">
              <div>
                <p className="section-label">Live feed</p>
                <h2>Recent customer activity</h2>
              </div>
            </div>

            <div className="admin-feed">
              {dashboard.latestActivity.length === 0 ? (
                <p className="field-note">
                  Orders, inquiries, suggestions, and member joins will stream into this feed.
                </p>
              ) : (
                dashboard.latestActivity.map((entry) => (
                  <article className="admin-feed-item" key={entry.id}>
                    <div className="admin-feed-item__marker">{entry.type}</div>
                    <div className="admin-feed-item__content">
                      <strong>{entry.title}</strong>
                      <p>{entry.summary}</p>
                    </div>
                    <time dateTime={entry.createdAt}>{formatRelativeTime(entry.createdAt)}</time>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>

        <aside className="admin-side-column">
          <section className="admin-panel">
            <div className="admin-panel__header">
              <div>
                <p className="section-label">Recent orders</p>
                <h2>Checkout log</h2>
              </div>
            </div>

            <div className="admin-stack">
              {dashboard.chartSeries.orders.reduce((sum, entry) => sum + entry.value, 0) === 0 ? (
                <p className="field-note">Customer orders in this period will appear here.</p>
              ) : (
                orders
                  .filter((order) => isWithinWindow(order.createdAt, selectedWindow.days))
                  .slice(0, 5)
                  .map((order) => (
                    <article className="admin-note" key={order.id}>
                      <strong>{order.customerName}</strong>
                      <p>
                        {getOrderItems(order)
                          .map((item) => `${item.itemName} x${item.quantity}`)
                          .join(", ")}
                      </p>
                      <span>{formatTimestamp(order.createdAt)}</span>
                    </article>
                  ))
              )}
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__header">
              <div>
                <p className="section-label">Service desk</p>
                <h2>Inquiries and feedback</h2>
              </div>
            </div>

            <div className="admin-stack">
              {dashboard.activeInquiries.slice(0, 3).map((entry) => (
                <article className="admin-note" key={`inquiry-${entry.id}`}>
                  <strong>{entry.topic}</strong>
                  <p>
                    {entry.name}: {entry.message}
                  </p>
                  <span>{entry.status || "Open"}</span>
                </article>
              ))}

              {dashboard.reviewEntries
                .filter((entry) => isWithinWindow(entry.createdAt, selectedWindow.days))
                .slice(0, 2)
                .map((entry) => (
                  <article className="admin-note" key={`feedback-${entry.id}`}>
                    <strong>{entry.name || "Customer"} rated {entry.rating}/5</strong>
                    <p>{entry.message}</p>
                    <span>{formatRelativeTime(entry.createdAt)}</span>
                  </article>
                ))}

              {dashboard.activeInquiries.length === 0 &&
              dashboard.reviewEntries.filter((entry) => isWithinWindow(entry.createdAt, selectedWindow.days)).length === 0 ? (
                <p className="field-note">Service and feedback notes will land here for this window.</p>
              ) : null}
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__header">
              <div>
                <p className="section-label">Membership</p>
                <h2>Newest members</h2>
              </div>
            </div>

            <div className="admin-stack">
              {dashboard.activeMembers.length === 0 ? (
                <p className="field-note">New member accounts in this period will appear here.</p>
              ) : (
                dashboard.activeMembers.slice(0, 4).map((member) => (
                  <article className="admin-note" key={member.id}>
                    <strong>{member.name}</strong>
                    <p>{member.email}</p>
                    <span>{member.tier} - joined {formatTimestamp(member.joinedAt)}</span>
                  </article>
                ))
              )}
            </div>
          </section>
        </aside>
      </section>

      <ManagerUpload
        items={menuItems}
        onSubmit={onUploadMenuItem}
        onUpdateItem={onUpdateMenuItem}
        onDeleteItem={onDeleteMenuItem}
        restaurant={restaurant}
        onSaveRestaurant={onSaveRestaurantProfile}
      />
    </main>
  );
}
