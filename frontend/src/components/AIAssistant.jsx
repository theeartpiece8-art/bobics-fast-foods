import { useMemo, useState } from "react";

function currency(value) {
  return `UGX ${value.toLocaleString()}`;
}

function findNamedItems(question, items) {
  const normalized = question.toLowerCase();

  return items.filter((item) => {
    const name = item.name.toLowerCase();
    const words = name.split(" ");
    return (
      normalized.includes(name) ||
      words.some((word) => word.length > 3 && normalized.includes(word))
    );
  });
}

function recommendItem(question, items) {
  const normalized = question.toLowerCase();
  const sortedByPrice = [...items].sort((a, b) => a.price - b.price);

  if (
    normalized.includes("cheap") ||
    normalized.includes("budget") ||
    normalized.includes("affordable") ||
    normalized.includes("lowest")
  ) {
    return sortedByPrice[0];
  }

  if (
    normalized.includes("premium") ||
    normalized.includes("special") ||
    normalized.includes("best") ||
    normalized.includes("signature")
  ) {
    return items.find((item) => item.category.toLowerCase().includes("signature")) || sortedByPrice.at(-1);
  }

  if (
    normalized.includes("drink") ||
    normalized.includes("juice") ||
    normalized.includes("fizz")
  ) {
    return items.find((item) => item.category.toLowerCase().includes("drink"));
  }

  if (
    normalized.includes("hot") ||
    normalized.includes("spicy") ||
    normalized.includes("wings")
  ) {
    return items.find((item) => item.name.toLowerCase().includes("wing"));
  }

  return items[0];
}

function buildReply({ question, items, restaurant, offers, member }) {
  const normalized = question.toLowerCase();
  const matchedItems = findNamedItems(question, items);

  if (matchedItems.length >= 2) {
    const comparison = matchedItems
      .slice(0, 2)
      .map(
        (item) =>
          `${item.name} is ${currency(item.price)} and sits in ${item.category.toLowerCase()}`
      )
      .join(". ");
    return `${comparison}. If you want, I can also recommend which one fits a lighter, hotter, or better-value order.`;
  }

  if (matchedItems.length === 1) {
    const item = matchedItems[0];
    if (
      normalized.includes("recipe") ||
      normalized.includes("prepare") ||
      normalized.includes("youtube") ||
      normalized.includes("cook")
    ) {
      return item.youtubeUrl
        ? `${item.name} is prepared like this: ${item.recipeNotes || item.description} You can open the YouTube recipe link directly from the menu card.`
        : `${item.name} is prepared like this: ${item.recipeNotes || item.description} A YouTube recipe link has not been attached yet.`;
    }

    return `${item.name} is on the menu for ${currency(item.price)}. ${item.description} It sits in our ${item.category.toLowerCase()} lineup.`;
  }

  if (
    normalized.includes("recommend") ||
    normalized.includes("what should i order") ||
    normalized.includes("best item") ||
    normalized.includes("suggest")
  ) {
    if (items.length === 0) {
      return "The live menu is still loading, so I can't recommend a dish just yet.";
    }

    const recommendation = recommendItem(question, items);
    const backup = items.find((item) => item.id !== recommendation?.id);

    if (!recommendation) {
      return "The menu is still loading, but I can help as soon as the dishes appear.";
    }

    return backup
      ? `Start with ${recommendation.name} at ${currency(recommendation.price)}. ${recommendation.description} If you want a second option, try ${backup.name}.`
      : `Start with ${recommendation.name} at ${currency(recommendation.price)}. ${recommendation.description}`;
  }

  if (
    normalized.includes("member") ||
    normalized.includes("membership") ||
    normalized.includes("promotion") ||
    normalized.includes("offer") ||
    normalized.includes("discount")
  ) {
    if (member) {
      const topOffers = offers.slice(0, 2).map((offer) => offer.title).join(" and ");
      return topOffers
        ? `You're signed in as ${member.name}, so your live member perks include ${topOffers}. Head to the membership section to view the full offer list.`
        : `You're signed in as ${member.name}. Member promotions are loading now.`;
    }

    const teaser = offers[0];
    return teaser
      ? `You can create a Flavour Club account to unlock offers like "${teaser.title}". Use the membership section and you'll get the full members-only list after signup.`
      : "You can create a membership account to unlock exclusive promotions and loyalty pricing.";
  }

  if (
    normalized.includes("where") ||
    normalized.includes("location") ||
    normalized.includes("find")
  ) {
    return restaurant?.address
      ? `You can find us at ${restaurant.address}. ${restaurant.openHours || ""}`.trim()
      : "The restaurant address is still loading. Check back in a moment.";
  }

  if (
    normalized.includes("open") ||
    normalized.includes("hours") ||
    normalized.includes("time")
  ) {
    return restaurant?.openHours
      ? `We're currently running on ${restaurant.openHours}.`
      : "Opening hours are still loading from the restaurant profile.";
  }

  if (
    normalized.includes("deliver") ||
    normalized.includes("delivery") ||
    normalized.includes("location pin") ||
    normalized.includes("route")
  ) {
    return restaurant?.deliveryNotes
      ? `${restaurant.deliveryNotes} You can also share your live pin during checkout to speed up routing.`
      : "Share your live location during checkout so the team can route your order faster.";
  }

  if (
    normalized.includes("menu") ||
    normalized.includes("what do you have") ||
    normalized.includes("available")
  ) {
    if (items.length === 0) {
      return "The live menu is still loading right now.";
    }

    const summary = items
      .slice(0, 4)
      .map((item) => `${item.name} (${currency(item.price)})`)
      .join(", ");
    return `Right now the live menu includes ${summary}. Ask me for a recommendation, a cheaper option, drinks, or signature picks.`;
  }

  if (
    normalized.includes("recipe") ||
    normalized.includes("how is it made") ||
    normalized.includes("how do you prepare")
  ) {
    const withRecipes = items.filter((item) => item.recipeNotes || item.youtubeUrl);

    if (withRecipes.length === 0) {
      return "Recipe notes are still being added. Once they are attached, you can open them from each menu card.";
    }

    return `You can open recipe details directly from each menu card. Right now recipe-guided dishes include ${withRecipes
      .slice(0, 3)
      .map((item) => item.name)
      .join(", ")}.`;
  }

  if (items.length > 0) {
    const topItems = items.slice(0, 3).map((item) => item.name).join(", ");
    return `Tonight's quick picks are ${topItems}. I can help with recommendations, member perks, prices, delivery, location, and opening hours.`;
  }

  return "The live menu is still loading, but I can help with location, ordering, membership offers, and service questions once it appears.";
}

export default function AIAssistant({ items, restaurant, offers, member }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Ask about dishes, recommendations, membership offers, delivery, or where to find the kitchen."
    }
  ]);

  const quickPrompts = useMemo(
    () => [
      "What should I order first?",
      "Which dish is best on a budget?",
      "What do members get?"
    ],
    []
  );

  function askAssistant(rawQuestion) {
    const trimmed = rawQuestion.trim();

    if (!trimmed) {
      return;
    }

    const answer = buildReply({
      question: trimmed,
      items,
      restaurant,
      offers,
      member
    });

    setMessages((current) => [
      ...current,
      { role: "user", text: trimmed },
      { role: "assistant", text: answer }
    ]);
    setQuestion("");
  }

  return (
    <section className="assistant-panel">
      <div>
        <p className="section-label">AI assistant</p>
        <h2>Ask the kitchen desk</h2>
        <p className="field-note">
          A smarter concierge that answers from the live menu, restaurant profile,
          and membership offers.
        </p>
      </div>

      <div className="assistant-thread">
        {messages.map((message, index) => (
          <article
            className={`assistant-bubble assistant-bubble--${message.role}`}
            key={`${message.role}-${index}`}
          >
            <span>{message.text}</span>
          </article>
        ))}
      </div>

      <div className="assistant-prompts">
        {quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="secondary-button"
            onClick={() => askAssistant(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>

      <form
        className="assistant-form"
        onSubmit={(event) => {
          event.preventDefault();
          askAssistant(question);
        }}
      >
        <textarea
          placeholder="Ask about dishes, value picks, member perks, delivery, or location"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <button type="submit">Ask assistant</button>
      </form>
    </section>
  );
}
