(() => {
  const grid = document.querySelector("[data-insights-grid]");
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll("[data-insight-card]"));
  const filters = Array.from(document.querySelectorAll("[data-insights-filter]"));
  const count = document.querySelector("[data-insights-count]");
  const loadMore = document.querySelector("[data-insights-load-more]");
  const pageSize = 9;
  let activeCategory = "all";
  let visibleLimit = pageSize;

  function updateArticles() {
    const matchingCards = cards.filter(card =>
      activeCategory === "all" || card.dataset.category === activeCategory
    );

    cards.forEach(card => {
      const matchIndex = matchingCards.indexOf(card);
      card.hidden = matchIndex < 0 || matchIndex >= visibleLimit;
    });

    if (count) {
      const visibleCount = Math.min(matchingCards.length, visibleLimit);
      const total = matchingCards.length;
      count.textContent = visibleCount === total
        ? `Showing ${total} ${total === 1 ? "guide" : "guides"}`
        : `Showing ${visibleCount} of ${total} guides`;
    }

    if (loadMore) loadMore.hidden = matchingCards.length <= visibleLimit;
  }

  filters.forEach(button => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.insightsFilter || "all";
      visibleLimit = pageSize;
      filters.forEach(filter => {
        const isActive = filter === button;
        filter.classList.toggle("is-active", isActive);
        filter.setAttribute("aria-pressed", String(isActive));
      });
      updateArticles();
    });
  });

  if (loadMore) {
    loadMore.addEventListener("click", () => {
      visibleLimit += pageSize;
      updateArticles();
    });
  }

  updateArticles();
})();
