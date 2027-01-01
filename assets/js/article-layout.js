(() => {
  const layout = document.querySelector("[data-article-layout]");
  if (!layout) return;

  const tocLists = layout.querySelectorAll("[data-article-toc-list]");
  const tocDetails = layout.querySelector(".article-toc-mobile");
  let headingObserver;
  let headings = [];
  let intersectingHeadings = new Set();

  const getContent = () => (
    layout.querySelector(".gh-language-content:not([hidden])")
    || layout.querySelector("[data-article-toc-source]")
    || layout.querySelector(".article-layout-main")
  );

  const setActiveHeading = (heading) => {
    tocLists.forEach((list) => {
      list.querySelectorAll("a").forEach((link) => {
        const active = link.getAttribute("href") === `#${heading.id}`;
        link.classList.toggle("is-active", active);
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    });
  };

  const refresh = () => {
    const content = getContent();
    headings = Array.from(content.querySelectorAll("h2"));
    headings.forEach((heading, index) => {
      if (!heading.id) {
        const slug = heading.textContent
          .trim()
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        heading.id = `${slug || "article-section"}-${index + 1}`;
      }
    });

    tocLists.forEach((list) => {
      list.replaceChildren();
      headings.forEach((heading, index) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        const number = document.createElement("span");
        const label = document.createElement("span");
        number.className = "article-toc-number";
        number.setAttribute("aria-hidden", "true");
        number.textContent = String(index + 1).padStart(2, "0");
        label.textContent = heading.textContent.trim();
        link.href = `#${heading.id}`;
        link.append(number, label);
        item.append(link);
        list.append(item);
      });
    });

    if (headingObserver) headingObserver.disconnect();
    intersectingHeadings = new Set();
    headingObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) intersectingHeadings.add(entry.target);
        else intersectingHeadings.delete(entry.target);
      });
      const current = Array.from(intersectingHeadings)
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
      if (current) setActiveHeading(current);
    }, { rootMargin: "-72px 0px -65% 0px", threshold: 0 });
    headings.forEach((heading) => headingObserver.observe(heading));
    const initialHash = window.location.hash.slice(1);
    const initialHeading = headings.find((heading) => heading.id === initialHash);
    if (initialHeading) setActiveHeading(initialHeading);
  };

  layout.addEventListener("click", (event) => {
    const link = event.target.closest("[data-article-toc-list] a");
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    const heading = headings.find((candidate) => candidate.id === id);
    if (heading) setActiveHeading(heading);
    if (tocDetails) tocDetails.open = false;
  });

  refresh();

  const languageContent = layout.querySelectorAll(".gh-language-content");
  if (languageContent.length) {
    const languageObserver = new MutationObserver(refresh);
    languageContent.forEach((content) => {
      languageObserver.observe(content, { attributes: true, attributeFilter: ["hidden"] });
    });
  }
})();
