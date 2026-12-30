(function () {
  "use strict";

  const menuButton = document.querySelector("[data-menu-button]");
  const drawer = document.querySelector("[data-mobile-drawer]");
  if (menuButton && drawer) {
    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!open));
      drawer.classList.toggle("open", !open);
      document.body.classList.toggle("menu-open", !open);
    });
    drawer.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
      menuButton.setAttribute("aria-expanded", "false");
      drawer.classList.remove("open");
      document.body.classList.remove("menu-open");
    }));
  }

  const searchModal = document.querySelector("[data-search-modal]");
  const searchInput = document.querySelector("[data-search-input]");
  const searchResults = document.querySelector("[data-search-results]");
  const searchData = [
    { title: "Technology should feel more human", url: "/guides/human-centered-technology.html", type: "Guide" },
    { title: "A gentler way to start a creative project", url: "/guides/start-small-creative-project.html", type: "Guide" },
    { title: "A better digital workflow for everyday work", url: "/guides/better-digital-workflow.html", type: "Guide" },
    { title: "Build useful small systems", url: "/guides/useful-small-systems.html", type: "Guide" },
    { title: "Free technology tools", url: "/tools.html", type: "Tools" },
    { title: "Editor's Picks", url: "/editors-picks.html", type: "Collection" },
    { title: "All stories", url: "/stories.html", type: "Stories" }
  ];
  function closeSearch() {
    if (!searchModal) return;
    searchModal.classList.remove("open");
    document.body.classList.remove("modal-open");
  }
  function openSearch() {
    if (!searchModal) return;
    searchModal.classList.add("open");
    document.body.classList.add("modal-open");
    searchInput.value = "";
    renderSearch("");
    setTimeout(() => searchInput.focus(), 50);
  }
  function renderSearch(query) {
    if (!searchResults) return;
    const matches = searchData.filter((item) => item.title.toLowerCase().includes(query.toLowerCase()));
    searchResults.innerHTML = matches.map((item) =>
      '<a class="search-result" href="' + item.url + '"><small>' + item.type + '</small>' + item.title + '</a>'
    ).join("") || '<p style="padding:12px;color:#525a55">No matching results. Try a broader phrase.</p>';
  }
  document.querySelectorAll("[data-search-open]").forEach((button) => button.addEventListener("click", openSearch));
  if (searchModal) {
    searchModal.addEventListener("click", (event) => { if (event.target === searchModal) closeSearch(); });
  }
  if (searchInput) searchInput.addEventListener("input", () => renderSearch(searchInput.value));
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openSearch();
    }
    if (event.key === "Escape") closeSearch();
  });

  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((item) => item.classList.toggle("active", item === button));
      document.querySelectorAll("[data-category]").forEach((card) => {
        card.hidden = filter !== "all" && card.dataset.category !== filter;
      });
    });
  });

  const librarySearch = document.querySelector("[data-library-search]");
  if (librarySearch) {
    librarySearch.addEventListener("input", () => {
      const query = librarySearch.value.trim().toLowerCase();
      document.querySelectorAll("[data-category]").forEach((card) => {
        card.hidden = !card.textContent.toLowerCase().includes(query);
      });
    });
  }

  document.querySelectorAll(".newsletter-form").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const email = form.querySelector("input[type=email]");
      if (email && email.checkValidity()) {
        form.innerHTML = '<p role="status"><strong>You are on the list.</strong><br>Thank you for subscribing.</p>';
      }
    });
  });

  const revealObserver = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: .12 }) : null;
  document.querySelectorAll(".reveal").forEach((element) => {
    if (revealObserver) revealObserver.observe(element); else element.classList.add("visible");
  });

  // Password generator
  const passwordLength = document.querySelector("[data-password-length]");
  const passwordOutput = document.querySelector("[data-password-output]");
  const strengthBar = document.querySelector("[data-strength-bar]");
  function generatePassword() {
    if (!passwordLength || !passwordOutput) return;
    const length = Number(passwordLength.value);
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghijkmnopqrstuvwxyz";
    const numbers = "23456789";
    const symbols = "!@#$%&*?";
    const pools = [upper, lower, numbers, symbols];
    let password = pools.map((pool) => pool[Math.floor(Math.random() * pool.length)]).join("");
    const all = pools.join("");
    const values = new Uint32Array(length);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(values);
    for (let i = password.length; i < length; i++) password += all[values[i] % all.length];
    passwordOutput.textContent = password;
  }
  if (passwordLength) {
    passwordLength.addEventListener("input", () => {
      document.querySelector("[data-password-length-value]").textContent = passwordLength.value;
      generatePassword();
    });
    generatePassword();
  }
  if (passwordOutput) {
    passwordOutput.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(passwordOutput.textContent); passwordOutput.textTitle = "Copied"; } catch (_) {}
    });
  }
  if (strengthBar) {
    let width = 84;
    strengthBar.style.width = width + "%";
    strengthBar.style.background = "#98e046";
  }
  document.querySelectorAll("[data-password-generate]").forEach((button) => button.addEventListener("click", generatePassword));

  // Aspect ratio calculator
  const widthInput = document.querySelector("[data-aspect-width]");
  const heightInput = document.querySelector("[data-aspect-height]");
  const outputWidth = document.querySelector("[data-output-width]");
  const aspectResult = document.querySelector("[data-aspect-result]");
  function calculateAspect() {
    if (!widthInput || !heightInput || !aspectResult) return;
    const width = Number(widthInput.value);
    const height = Number(heightInput.value);
    if (!width || !height) return;
    let newHeight = Math.round(height * (Number(outputWidth.value) / width));
    let divisor = (a, b) => b ? divisor(b, a % b) : a;
    const common = divisor(width, height);
    aspectResult.textContent = width / common + ":" + height / common + " — " + outputWidth.value + " x " + newHeight + " px";
  }
  [widthInput, heightInput, outputWidth].forEach((input) => input && input.addEventListener("input", calculateAspect));
  calculateAspect();

  // Text formatter and counter
  const textInput = document.querySelector("[data-text-input]");
  const textOutput = document.querySelector("[data-text-output]");
  function updateTextStats() {
    if (!textInput) return;
    const text = textInput.value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    const sentences = text.trim() ? text.split(/[.!?]+/).filter((item) => item.trim()).length : 0;
    const paragraphs = text.trim() ? text.split(/\n+/).filter((item) => item.trim()).length : 0;
    document.querySelector("[data-word-count]").textContent = words;
    document.querySelector("[data-char-count]").textContent = chars;
    document.querySelector("[data-sentence-count]").textContent = sentences;
    document.querySelector("[data-paragraph-count]").textContent = paragraphs;
  }
  if (textInput) textInput.addEventListener("input", updateTextStats);
  document.querySelectorAll("[data-format]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!textInput || !textOutput) return;
      const mode = button.dataset.format;
      let text = textInput.value;
      if (mode === "upper") text = text.toUpperCase();
      if (mode === "lower") text = text.toLowerCase();
      if (mode === "sentence") text = text.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (char) => char.toUpperCase());
      if (mode === "title") text = text.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
      textOutput.value = text;
    });
  });
  updateTextStats();

  const contactForm = document.querySelector("[data-contact-form]");
  if (contactForm) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }
      const data = new FormData(contactForm);
      const subject = encodeURIComponent("FreeSolution contact: " + data.get("subject"));
      const body = encodeURIComponent("Name: " + data.get("name") + "\nEmail: " + data.get("email") + "\n\n" + data.get("message"));
      document.querySelector("[data-form-status]").textContent = "Your email application is opening.";
      window.location.href = "mailto:hello@freesolution.tech?subject=" + subject + "&body=" + body;
    });
  }
})();
