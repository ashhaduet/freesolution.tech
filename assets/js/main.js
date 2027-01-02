(function () {
  "use strict";

  const root = document.documentElement;
  const savedTheme = localStorage.getItem("freesolution-theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  if (savedTheme === "dark" || (!savedTheme && prefersDark)) root.dataset.theme = "dark";

  const primaryNav = document.querySelector(".main-nav");
  const siteHeader = primaryNav?.closest(".site-header");
  if (primaryNav && siteHeader) {
    let actions = siteHeader.querySelector(".header-actions");
    if (!actions) {
      actions = document.createElement("div");
      actions.className = "header-actions";
      primaryNav.insertAdjacentElement("afterend", actions);
    }
    if (!actions.querySelector("[data-search-open]")) {
      const searchButton = document.createElement("button");
      searchButton.className = "icon-button";
      searchButton.type = "button";
      searchButton.setAttribute("aria-label", "Search");
      searchButton.setAttribute("data-search-open", "");
      searchButton.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.7"/><path d="m16 16 4 4" stroke="currentColor" stroke-width="1.7"/></svg>';
      actions.appendChild(searchButton);
    }
    if (!actions.querySelector("[data-theme-toggle]")) {
      const themeButton = document.createElement("button");
      themeButton.className = "icon-button";
      themeButton.type = "button";
      themeButton.setAttribute("aria-label", "Switch color theme");
      themeButton.setAttribute("data-theme-toggle", "");
      themeButton.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="3.5" stroke="currentColor" stroke-width="1.6"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2" stroke="currentColor" stroke-width="1.6"/></svg>';
      actions.appendChild(themeButton);
    }
    const toolItems = [
      {label:"Password Generator",path:"password-generator.html"},
      {label:"JSON Formatter",path:"json-formatter.html"},
      {label:"Image Resize Calculator",path:"image-resize-calculator.html"},
      {label:"Text Counter",path:"text-counter.html"},
      {label:"AI Text Humanizer",path:"ai-humanizer.html"},
      {label:"EV vs Petrol Cost Estimator",path:"ev-vs-petrol-calculator.html"},
      {label:"Fuel Average & Trip Cost Calculator",path:"fuel-average-calculator.html"},
      {label:"Restaurant Bill Generator",path:"restaurant-bill-generator.html"},
      {label:"ACT to SAT Calculator",path:"act-to-sat-calculator.html"},
      {label:"Image Compressor",path:"image-compressor.html"},
      {label:"PDF Merge & Split",path:"pdf-merge-split.html"},
      {label:"Image to PDF Converter",path:"image-to-pdf.html"},
      {label:"Passport Photo Maker",path:"passport-photo-maker.html"}
    ];
    const toolsLink = Array.from(primaryNav.children).find((item) => item.tagName === "A" && item.textContent.trim() === "Tools");
    let toolsDropdown = null;
    let toolsMenu = null;
    if (toolsLink) {
      toolsDropdown = document.createElement("div");
      toolsDropdown.className = "nav-tools-dropdown";
      toolsLink.insertAdjacentElement("beforebegin", toolsDropdown);
      toolsDropdown.appendChild(toolsLink);

      const toolsToggle = document.createElement("button");
      toolsToggle.className = "nav-tools-toggle";
      toolsToggle.type = "button";
      toolsToggle.setAttribute("aria-label", "Browse all tools");
      toolsToggle.setAttribute("aria-expanded", "false");
      toolsToggle.setAttribute("aria-controls", "all-tools-menu");
      toolsToggle.innerHTML = '<svg viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      toolsDropdown.appendChild(toolsToggle);

      toolsMenu = document.createElement("div");
      toolsMenu.className = "nav-tools-menu";
      toolsMenu.id = "all-tools-menu";
      toolsMenu.setAttribute("role", "group");
      toolsMenu.setAttribute("aria-label", "All browser tools");
      const canonical = document.querySelector('link[rel="canonical"]');
      const canonicalPath = canonical ? new URL(canonical.href).pathname : "";
      const currentPath = window.location.pathname;
      const localRootPath = canonicalPath && canonicalPath !== "/" && currentPath.endsWith(canonicalPath)
        ? currentPath.slice(0, -canonicalPath.length)
        : currentPath.slice(0, currentPath.lastIndexOf("/")).replace(/\/$/, "");
      const siteRoot = window.location.protocol === "file:"
        ? new URL(`${localRootPath}/`, "file:///")
        : new URL("/", window.location.origin);
      toolItems.forEach((item) => {
        const link = document.createElement("a");
        link.className = "nav-tools-link";
        link.href = new URL(`tools/${item.path}`, siteRoot).href;
        link.textContent = item.label;
        if (new URL(link.href).pathname === currentPath) link.setAttribute("aria-current", "page");
        toolsMenu.appendChild(link);
      });
      toolsDropdown.appendChild(toolsMenu);

      const setToolsOpen = (open) => {
        toolsDropdown.classList.toggle("open", open);
        toolsToggle.setAttribute("aria-expanded", String(open));
      };
      toolsToggle.addEventListener("click", () => {
        setToolsOpen(toolsToggle.getAttribute("aria-expanded") !== "true");
      });
      toolsDropdown.addEventListener("focusout", (event) => {
        if (!toolsDropdown.contains(event.relatedTarget)) setToolsOpen(false);
      });
      toolsDropdown.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          setToolsOpen(false);
          toolsToggle.focus();
        }
      });
      document.addEventListener("click", (event) => {
        if (!toolsDropdown.contains(event.target)) setToolsOpen(false);
      });
    }
    let mobileNav = document.querySelector("[data-mobile-drawer]");
    if (!mobileNav) {
      mobileNav = document.createElement("nav");
      mobileNav.className = "mobile-drawer";
      siteHeader.insertAdjacentElement("afterend", mobileNav);
    }
    mobileNav.id = "mobile-navigation";
    mobileNav.setAttribute("aria-label", "Mobile navigation");
    mobileNav.setAttribute("data-mobile-drawer", "");
    mobileNav.innerHTML = "";
    Array.from(primaryNav.children).forEach((item) => {
      if (item === toolsDropdown) {
        mobileNav.appendChild(toolsLink.cloneNode(true));
        const mobileTools = document.createElement("div");
        mobileTools.className = "mobile-tool-links";
        mobileTools.setAttribute("role", "group");
        mobileTools.setAttribute("aria-label", "All browser tools");
        const heading = document.createElement("span");
        heading.className = "mobile-tool-links-heading";
        heading.textContent = "All tools";
        mobileTools.appendChild(heading);
        toolsMenu.querySelectorAll("a").forEach((link) => {
          const mobileLink = link.cloneNode(true);
          mobileLink.classList.add("mobile-tool-link");
          mobileTools.appendChild(mobileLink);
        });
        mobileNav.appendChild(mobileTools);
      } else if (item.tagName === "A") {
        mobileNav.appendChild(item.cloneNode(true));
      }
    });

    let menuToggle = actions.querySelector("[data-menu-button]");
    if (!menuToggle) {
      menuToggle = document.createElement("button");
      menuToggle.className = "icon-button menu-button";
      menuToggle.type = "button";
      menuToggle.setAttribute("data-menu-button", "");
      menuToggle.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.7"/></svg>';
      actions.appendChild(menuToggle);
    }
    menuToggle.setAttribute("aria-label", "Open menu");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-controls", mobileNav.id);
  }
  if (!document.querySelector("[data-search-modal]")) {
    const modal = document.createElement("div");
    modal.className = "search-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Search freesolution");
    modal.setAttribute("data-search-modal", "");
    modal.innerHTML = '<div class="search-panel"><div class="search-box"><input type="search" placeholder="Search guides and tools..." aria-label="Search" data-search-input><button class="icon-button" type="button" aria-label="Close search" data-search-close>&times;</button></div><div class="search-results" data-search-results></div></div>';
    document.body.appendChild(modal);
  }

  document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
    const updateLabel = () => button.setAttribute("aria-label", root.dataset.theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    updateLabel();
    button.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      if (root.dataset.theme === "light") root.removeAttribute("data-theme");
      localStorage.setItem("freesolution-theme", root.dataset.theme === "dark" ? "dark" : "light");
      updateLabel();
    });
  });

  const menuButton = document.querySelector("[data-menu-button]");
  const drawer = document.querySelector("[data-mobile-drawer]");
  function setMenuOpen(open) {
    if (!menuButton || !drawer) return;
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    drawer.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
  }
  if (menuButton && drawer) {
    menuButton.addEventListener("click", () => {
      setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
    });
    drawer.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenuOpen(false)));
  }

  const searchModal = document.querySelector("[data-search-modal]");
  const searchInput = document.querySelector("[data-search-input]");
  const searchResults = document.querySelector("[data-search-results]");
  let searchStatus = searchModal?.querySelector("[data-search-status]");
  let searchOpener = null;
  if (searchResults) {
    searchResults.id = searchResults.id || "site-search-results";
    searchResults.setAttribute("aria-live", "polite");
    if (searchInput) {
      searchInput.setAttribute("aria-controls", searchResults.id);
      searchInput.setAttribute("aria-autocomplete", "list");
    }
    if (!searchStatus && searchResults.parentElement) {
      searchStatus = document.createElement("p");
      searchStatus.className = "search-status";
      searchStatus.id = "site-search-status";
      searchStatus.setAttribute("data-search-status", "");
      searchStatus.setAttribute("role", "status");
      searchStatus.setAttribute("aria-live", "polite");
      searchResults.insertAdjacentElement("afterend", searchStatus);
    }
    if (searchInput && searchStatus) searchInput.setAttribute("aria-describedby", searchStatus.id);
  }
  const searchData = [
    {title:"About freesolution.tech",url:"/about.html",type:"About",keywords:"useful knowledge freely shared publication"},
    {title:"Meet the Authors",url:"/author.html",type:"Authors",keywords:"founders profiles"},
    {title:"AI Security Breaches 2026: Real Incidents, Data & How to Stay Protected",url:"/blog/ai-security-breaches-big-tech-2026.html",type:"Article",keywords:"privacy cybersecurity"},
    {title:"EV vs Petrol Vehicles in 2026: Are Electric Cars Actually Worth It?",url:"/blog/ev-vs-petrol-vehicles-worth-it-2026.html",type:"Article",keywords:"electric car transport costs"},
    {title:"Why Germany Remains a Global Powerhouse in Technology & Mechanical Engineering",url:"/blog/germany-top-technology-mechanical-engineering-hub.html",type:"Article",keywords:"engineering technology"},
    {title:"How to Maintain Fuel Average on Different Cars",url:"/blog/how-to-maintain-fuel-average-guide.html",type:"Article",keywords:"fuel economy mileage"},
    {title:"Does iPhone Provide Greater Security Than Android?",url:"/blog/iphone-vs-android-security-2027.html",type:"Article",keywords:"mobile phone privacy"},
    {title:"Send us a clear, useful note.",url:"/contact.html",type:"Contact",keywords:"email feedback correction"},
    {title:"Cookie Policy",url:"/cookies.html",type:"Policy"},
    {title:"Disclaimer",url:"/disclaimer.html",type:"Policy"},
    {title:"Four guides worth keeping close.",url:"/editors-picks.html",type:"Editor's Picks",keywords:"featured collection"},
    {title:"Build a Fast Static Website for Free",url:"/guides/free-static-website.html",type:"Guide",keywords:"web hosting"},
    {title:"Passkeys and 2FA: A Practical Account Security Guide",url:"/guides/passkeys-2fa-security.html",type:"Guide",keywords:"passkey authentication two factor"},
    {title:"Practical AI Prompt Engineering",url:"/guides/practical-ai-prompt-engineering.html",type:"Guide",keywords:"prompts"},
    {title:"How to Speed Up Windows 11 Without Buying New Parts",url:"/guides/speed-up-windows-11.html",type:"Guide",keywords:"computer performance"},
    {title:"Privacy Policy",url:"/privacy-policy.html",type:"Policy",keywords:"data"},
    {title:"7 Ways How Nvidia Makes Money (And Where NVDA Stock Could Be by 2028)",url:"/stories/how-nvidia-makes-money-stock-2028.html",type:"Story",keywords:"finance AI chips"},
    {title:"Is AI Safe to Use? How AI Is Changing the World & What Comes Next",url:"/stories/is-ai-safe-future-of-ai.html",type:"Story",keywords:"artificial intelligence safety"},
    {title:"The freesolution.tech Insights Hub",url:"/stories.html",type:"Guides",keywords:"all articles"},
    {title:"Terms of Use",url:"/terms.html",type:"Policy"},
    {title:"ACT to SAT Calculator & Score Converter",url:"/tools/act-to-sat-calculator.html",type:"Tool",keywords:"education test score"},
    {title:"AI Text Humanizer",url:"/tools/ai-humanizer.html",type:"Tool",keywords:"rewrite writing"},
    {title:"EV vs Petrol Cost Estimator",url:"/tools/ev-vs-petrol-calculator.html",type:"Tool",keywords:"electric vehicle fuel cost"},
    {title:"Fuel Average & Trip Cost Calculator",url:"/tools/fuel-average-calculator.html",type:"Tool",keywords:"fuel mileage gas"},
    {title:"Free Image Compressor",url:"/tools/image-compressor.html",type:"Tool",keywords:"photo optimize compress"},
    {title:"Image Resize & Aspect Ratio Calculator",url:"/tools/image-resize-calculator.html",type:"Tool",keywords:"photo dimensions"},
    {title:"Image to PDF Converter",url:"/tools/image-to-pdf.html",type:"Tool",keywords:"convert pictures document"},
    {title:"Free JSON Formatter & Validator",url:"/tools/json-formatter.html",type:"Tool",keywords:"developer code format"},
    {title:"Passport Photo Maker",url:"/tools/passport-photo-maker.html",type:"Tool",keywords:"ID visa picture"},
    {title:"Free Password Generator & Strength Checker",url:"/tools/password-generator.html",type:"Tool",keywords:"security account"},
    {title:"PDF Merge & Split",url:"/tools/pdf-merge-split.html",type:"Tool",keywords:"combine separate documents"},
    {title:"Restaurant Bill Generator",url:"/tools/restaurant-bill-generator.html",type:"Tool",keywords:"receipt dining tax tip"},
    {title:"Free Word & Character Counter",url:"/tools/text-counter.html",type:"Tool",keywords:"writing count words"},
    {title:"Free browser tools for everyday tasks",url:"/tools.html",type:"Tools",keywords:"utilities"}
  ];
  let searchIndex = -1;
  function closeSearch(restoreFocus=true){
    if(!searchModal?.classList.contains("open"))return;
    searchModal.classList.remove("open");
    document.body.classList.remove("modal-open");
    if(restoreFocus&&searchOpener instanceof HTMLElement&&searchOpener.isConnected)searchOpener.focus();
    searchOpener=null;
  }
  function openSearch(){
    if(!searchModal)return;
    if(searchModal.classList.contains("open")){searchInput?.focus();return;}
    setMenuOpen(false);
    searchOpener=document.activeElement instanceof HTMLElement?document.activeElement:null;
    searchModal.classList.add("open");document.body.classList.add("modal-open");searchIndex=-1;
    if(searchInput){searchInput.value="";renderSearch("");searchInput.focus();}
  }
  document.querySelectorAll('[data-search-close], [data-search-modal] [aria-label="Close search"]').forEach(button=>button.addEventListener("click",()=>closeSearch()));
  function renderSearch(query){
    if(!searchResults)return;
    searchIndex=-1;
    searchInput?.removeAttribute("aria-activedescendant");
    const normalized=query.trim().toLowerCase();
    const matches=normalized?searchData.filter(item=>`${item.title} ${item.type} ${item.keywords||""}`.toLowerCase().includes(normalized)):[];
    searchResults.replaceChildren();
    if(searchStatus)searchStatus.textContent=normalized
      ?matches.length?`${matches.length} ${matches.length===1?"result":"results"} found.`:"No matching guides or tools."
      :"Start typing to search tools and guides.";
    searchInput?.setAttribute("aria-expanded",String(matches.length>0));
    matches.forEach((item,index)=>{
      const link=document.createElement("a");
      link.className="search-result";
      link.id=`site-search-result-${index}`;
      link.href=item.url;
      const type=document.createElement("small");
      type.textContent=item.type;
      link.append(type,document.createTextNode(item.title));
      searchResults.appendChild(link);
    });
  }
  document.querySelectorAll("[data-search-open]").forEach(button=>button.addEventListener("click",openSearch));
  if(searchModal)searchModal.addEventListener("click",event=>{if(event.target===searchModal)closeSearch();});
  if(searchInput)searchInput.addEventListener("input",()=>{searchIndex=-1;renderSearch(searchInput.value)});
  document.addEventListener("keydown",event=>{
    if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()=="k"){event.preventDefault();openSearch();}
    if(event.key==="Escape"){
      if(searchModal?.classList.contains("open"))closeSearch();
      setMenuOpen(false);
    }
    if(searchModal?.classList.contains("open")&&event.key==="Tab"){
      const focusable=[...searchModal.querySelectorAll('input:not([disabled]),button:not([disabled]),a[href]')];
      if(focusable.length){
        const first=focusable[0];
        const last=focusable[focusable.length-1];
        if(event.shiftKey&&(document.activeElement===first||!searchModal.contains(document.activeElement))){
          event.preventDefault();last.focus();
        }else if(!event.shiftKey&&(document.activeElement===last||!searchModal.contains(document.activeElement))){
          event.preventDefault();first.focus();
        }
      }else event.preventDefault();
    }
    if(searchModal?.classList.contains("open")&&["ArrowDown","ArrowUp","Enter"].includes(event.key)){
      const visible=searchResults?.querySelectorAll(".search-result")||[];
      if(!visible.length)return;
      event.preventDefault();
      if(event.key==="ArrowDown")searchIndex=(searchIndex+1)%visible.length;
      if(event.key==="ArrowUp")searchIndex=(searchIndex-1+visible.length)%visible.length;
      if(event.key==="Enter"){
        const selected=visible[searchIndex<0?0:searchIndex];
        if(selected)window.location.href=selected.href;
        return;
      }
      visible.forEach((item,index)=>{
        const isActive=index===searchIndex;
        item.classList.toggle("active",isActive);
        if(isActive){
          searchInput?.setAttribute("aria-activedescendant",item.id);
          item.scrollIntoView({block:"nearest"});
        }
      });
      if(searchIndex<0)searchInput?.removeAttribute("aria-activedescendant");
    }
  });

  document.querySelectorAll("[data-filter]").forEach(button=>button.addEventListener("click",()=>{
    const filter=button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(item=>item.classList.toggle("active",item===button));
    document.querySelectorAll("[data-category]").forEach(card=>{card.hidden=filter!=="all"&&card.dataset.category!==filter});
  }));
  const librarySearch=document.querySelector("[data-library-search]");
  function applyLibrary(){
    if(!librarySearch)return;
    const query=librarySearch.value.trim().toLowerCase();
    document.querySelectorAll("[data-category]").forEach(card=>{card.hidden=!card.textContent.toLowerCase().includes(query)});
  }
  if(librarySearch)librarySearch.addEventListener("input",applyLibrary);
  const sort=document.querySelector("[data-sort]");
  if(sort){
    sort.addEventListener("change",()=>{
      const grid=document.querySelector("[data-library-grid]");
      if(!grid)return;
      const cards=[...grid.querySelectorAll("[data-category]")];
      cards.sort((a,b)=>sort.value==="reading"?(Number(a.dataset.minutes)||0)-(Number(b.dataset.minutes)||0):(Number(b.dataset.order)||0)-(Number(a.dataset.order)||0));
      cards.forEach(card=>grid.appendChild(card));
    });
  }

  const revealObserver="IntersectionObserver" in window?new IntersectionObserver(entries=>{
    entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("visible");revealObserver.unobserve(entry.target);}});
  },{threshold:.12}):null;
  document.querySelectorAll(".reveal").forEach(element=>revealObserver?revealObserver.observe(element):element.classList.add("visible"));

  const quickToolSearch=document.querySelector("[data-quick-tool-search]");
  const quickToolLinks=document.querySelector("[data-quick-tool-links]");
  const quickToolForm=document.querySelector("[data-quick-tool-form]");
  const quickToolClear=document.querySelector("[data-quick-tool-clear]");
  if(quickToolSearch&&quickToolLinks&&quickToolForm){
    const links=[...quickToolLinks.querySelectorAll("[data-quick-tool]")];
    const status=document.querySelector("[data-quick-tool-status]");
    const filterTools=()=>{
      const query=quickToolSearch.value.trim().toLowerCase();
      const visibleLinks=links.filter(link=>{
        const matches=!query||`${link.textContent} ${link.dataset.quickTool}`.toLowerCase().includes(query);
        link.hidden=!matches;
        return matches;
      });
      if(quickToolClear)quickToolClear.hidden=!query;
      if(status)status.textContent=query
        ?visibleLinks.length?`${visibleLinks.length} ${visibleLinks.length===1?"tool":"tools"} found.`:`No tools match “${quickToolSearch.value.trim()}”. Try another search.`
        :"";
      return visibleLinks;
    };
    quickToolSearch.addEventListener("input",filterTools);
    quickToolSearch.addEventListener("keydown",event=>{
      if(event.key==="ArrowDown"){
        const first=links.find(link=>!link.hidden);
        if(first){event.preventDefault();first.focus();}
      }
    });
    quickToolLinks.addEventListener("keydown",event=>{
      if(event.key==="ArrowUp"&&event.target===links.find(link=>!link.hidden)){
        event.preventDefault();
        quickToolSearch.focus();
      }
    });
    quickToolForm.addEventListener("submit",event=>{
      event.preventDefault();
      const query=quickToolSearch.value.trim();
      if(!query){
        if(status)status.textContent="Enter a tool or task to search.";
        quickToolSearch.focus();
        return;
      }
      const first=filterTools()[0];
      if(first)window.location.href=first.href;
      else quickToolSearch.focus();
    });
    if(quickToolClear)quickToolClear.addEventListener("click",()=>{
      quickToolSearch.value="";
      filterTools();
      quickToolSearch.focus();
    });
  }

  const homepageFaq=document.querySelector("[data-home-faq]");
  if(homepageFaq){
    const faqItems=Array.from(homepageFaq.querySelectorAll(".home-faq-item")).map(item=>{
      const trigger=item.querySelector("[data-home-faq-trigger]");
      return {item,trigger,panel:trigger?document.getElementById(trigger.getAttribute("aria-controls")):null};
    });
    faqItems.forEach(entry=>{
      if(!entry.trigger||!entry.panel)return;
      entry.trigger.addEventListener("click",()=>{
        const shouldOpen=entry.trigger.getAttribute("aria-expanded")!=="true";
        faqItems.forEach(other=>{
          if(!other.trigger||!other.panel)return;
          const isOpen=other===entry&&shouldOpen;
          other.trigger.setAttribute("aria-expanded",String(isOpen));
          other.panel.setAttribute("aria-hidden",String(!isOpen));
          other.panel.toggleAttribute("inert",!isOpen);
          other.item.classList.toggle("is-open",isOpen);
        });
      });
    });
  }

  const featuredCarousel=document.querySelector("[data-featured-carousel]");
  if(featuredCarousel){
    const slides=[...featuredCarousel.querySelectorAll("[data-spotlight-slide]")];
    const dots=[...featuredCarousel.querySelectorAll(".spotlight-dot")];
    const track=featuredCarousel.querySelector("[data-featured-track]");
    const announcement=featuredCarousel.querySelector("[data-spotlight-announcement]");
    const previous=featuredCarousel.querySelector("[data-spotlight-prev]");
    const next=featuredCarousel.querySelector("[data-spotlight-next]");
    const motionPreference=window.matchMedia("(prefers-reduced-motion: reduce)");
    const rotationDuration=4500;
    let activeIndex=Math.max(0,slides.findIndex(slide=>slide.classList.contains("is-active")));
    let timer=null;
    let deadline=0;
    let timeRemaining=rotationDuration;
    let isInView=false;
    let isHovered=false;
    let isTouching=false;
    let hasFocus=false;

    const shouldPause=()=>!isInView||isHovered||isTouching||hasFocus||document.hidden||motionPreference.matches;
    const stopTimer=()=>{
      if(timer){
        window.clearTimeout(timer);
        timer=null;
        timeRemaining=Math.max(0,deadline-Date.now());
        deadline=0;
      }
    };
    const syncTimer=()=>{
      if(shouldPause()){
        stopTimer();
        featuredCarousel.classList.add("is-paused");
        return;
      }
      featuredCarousel.classList.remove("is-paused");
      if(timer||!slides.length)return;
      if(timeRemaining<=0)timeRemaining=rotationDuration;
      deadline=Date.now()+timeRemaining;
      timer=window.setTimeout(()=>{
        timer=null;
        timeRemaining=rotationDuration;
        showSlide(activeIndex+1);
      },timeRemaining);
    };
    const showSlide=index=>{
      if(!slides.length)return;
      const nextIndex=(index+slides.length)%slides.length;
      if(nextIndex===activeIndex){syncTimer();return;}
      activeIndex=nextIndex;
      if(track)track.style.transform=`translateX(-${activeIndex*100}%)`;
      slides.forEach((slide,slideIndex)=>{
        const isActive=slideIndex===activeIndex;
        slide.classList.toggle("is-active",isActive);
        slide.setAttribute("aria-hidden",String(!isActive));
        slide.setAttribute("aria-label",`${slideIndex+1} of ${slides.length}`);
        slide.inert=!isActive;
      });
      dots.forEach((dot,dotIndex)=>dot.setAttribute("aria-pressed",String(dotIndex===activeIndex)));
      if(announcement){
        announcement.textContent=`Featured article ${activeIndex+1} of ${slides.length}: ${slides[activeIndex].dataset.slideTitle}`;
      }
      if(timer)window.clearTimeout(timer);
      timer=null;
      deadline=0;
      timeRemaining=rotationDuration;
      syncTimer();
    };

    dots.forEach((dot,index)=>dot.addEventListener("click",()=>showSlide(index)));
    if(previous)previous.addEventListener("click",()=>showSlide(activeIndex-1));
    if(next)next.addEventListener("click",()=>showSlide(activeIndex+1));
    featuredCarousel.addEventListener("mouseenter",()=>{isHovered=true;syncTimer();});
    featuredCarousel.addEventListener("mouseleave",()=>{isHovered=false;syncTimer();});
    featuredCarousel.addEventListener("touchstart",()=>{isTouching=true;syncTimer();},{passive:true});
    featuredCarousel.addEventListener("touchend",()=>{isTouching=false;syncTimer();},{passive:true});
    featuredCarousel.addEventListener("touchcancel",()=>{isTouching=false;syncTimer();},{passive:true});
    featuredCarousel.addEventListener("focusin",()=>{hasFocus=true;syncTimer();});
    featuredCarousel.addEventListener("focusout",event=>{
      if(!featuredCarousel.contains(event.relatedTarget)){hasFocus=false;syncTimer();}
    });
    document.addEventListener("visibilitychange",syncTimer);
    if(motionPreference.addEventListener)motionPreference.addEventListener("change",syncTimer);
    else if(motionPreference.addListener)motionPreference.addListener(syncTimer);

    if("IntersectionObserver" in window){
      const carouselObserver=new IntersectionObserver(entries=>{
        isInView=entries.some(entry=>entry.isIntersecting);
        syncTimer();
      },{threshold:.2});
      carouselObserver.observe(featuredCarousel);
    }else{
      isInView=true;
    }
    if(track)track.style.transform=`translateX(-${activeIndex*100}%)`;
    showSlide(activeIndex);
  }

  const progress=document.querySelector("[data-reading-progress]");
  const tocLinks=[...document.querySelectorAll(".toc a")];
  function updateReading(){
    if(progress){
      const doc=document.documentElement;
      const height=doc.scrollHeight-window.innerHeight;
      progress.style.width=(height>0?Math.min(100,window.scrollY/height*100):0)+"%";
    }
    if(tocLinks.length){
      let current=tocLinks[0].getAttribute("href");
      document.querySelectorAll("[id]").forEach(section=>{
        if(section.getBoundingClientRect().top<150&&tocLinks.some(link=>link.getAttribute("href")==="#"+section.id))current="#"+section.id;
      });
      tocLinks.forEach(link=>link.classList.toggle("active",link.getAttribute("href")==current));
    }
  }
  if(progress||tocLinks.length){window.addEventListener("scroll",updateReading,{passive:true});updateReading();}

  async function copyText(text,button){
    try{await navigator.clipboard.writeText(text);const old=button.textContent;button.textContent="Copied";setTimeout(()=>button.textContent=old,1400);}
    catch(button){button.textContent="Copy unavailable";}
  }
  document.querySelectorAll("[data-copy]").forEach(button=>button.addEventListener("click",()=>{
    const target=document.querySelector(button.dataset.copy);
    if(target)copyText(target.textContent.trim(),button);
  }));

  const passwordLength=document.querySelector("[data-password-length]");
  const passwordOutput=document.querySelector("[data-password-output]");
  const passwordStrength=document.querySelector("[data-password-strength]");
  const strengthBar=document.querySelector("[data-strength-bar]");
  function generatePassword(){
    if(!passwordLength||!passwordOutput)return;
    const length=Number(passwordLength.value);const groups=["ABCDEFGHJKLMNPQRSTUVWXYZ","abcdefghijkmnopqrstuvwxyz","23456789","!@#$%&*?-_=+"];
    let password=groups.map(group=>group[crypto.getRandomValues(new Uint32Array(1))[0]%group.length]).join("");
    const all=groups.join("");const values=crypto.getRandomValues(new Uint32Array(length));
    for(let i=password.length;i<length;i++)password+=all[values[i]%all.length];
    passwordOutput.textContent=password;
    const entropy=Math.round(length*5.6);let label="Strong";let width=100;let color="#98e046";
    if(entropy<60){label="Good";width=72;color="#b89d43"}if(entropy<45){label="Fair";width=50;color="#b94b4b"}
    if(passwordStrength)passwordStrength.textContent=label+" · ~"+entropy+" bits";
    if(strengthBar){strengthBar.style.width=width+"%";strengthBar.style.background=color;}
  }
  if(passwordLength){passwordLength.addEventListener("input",()=>{document.querySelector("[data-password-length-value]").textContent=passwordLength.value;generatePassword();});generatePassword();}
  document.querySelectorAll("[data-password-generate]").forEach(button=>button.addEventListener("click",generatePassword));

  const pwCheck=document.querySelector("[data-password-check]");
  if(pwCheck){pwCheck.addEventListener("input",()=>{
    const v=pwCheck.value;let score=0;if(v.length>=12)score++;if(/[A-Z]/.test(v)&&/[a-z]/.test(v))score++;if(/\d/.test(v))score++;if(/[^A-Za-z0-9]/.test(v))score++;if(v.length>=16)score++;
    const labels=["Very weak","Weak","Fair","Good","Strong","Excellent"];const widths=[10,25,45,65,82,100];const label=document.querySelector("[data-password-check-label]");
    if(label)label.textContent=v?labels[score]+" · "+v.length+" characters":"Enter a password";
    if(strengthBar){strengthBar.style.width=widths[score]+"%";strengthBar.style.background=score<3?"#b94b4b":score<5?"#b89d43":"#98e046";}
  });}

  const aw=document.querySelector("[data-aspect-width]");
  const ah=document.querySelector("[data-aspect-height]");
  const tw=document.querySelector("[data-target-width]");
  const th=document.querySelector("[data-target-height]");
  const ar=document.querySelector("[data-aspect-result]");
  function gcd(a,b){return b?gcd(b,a%b):a;}
  function calcAspect(){
    if(!aw||!ah||!ar)return;
    const w=Number(aw.value),h=Number(ah.value);if(w>0&&h>0){const g=gcd(w,h);let text=(w/g)+":"+(h/g);
      if(tw?.value){const nw=Number(tw.value);if(nw>0)text+=" — "+nw+" × "+Math.round(nw*h/w)+" px";}
      if(th?.value&&document.activeElement===th){const nh=Number(th.value);if(nh>0)text+=" — "+Math.round(nh*w/h)+" × "+nh+" px";}
      ar.textContent=text;
    }
  }
  [aw,ah,tw,th].forEach(input=>input?.addEventListener("input",calcAspect));calcAspect();

  const textInput=document.querySelector("[data-text-input]");
  const textOutput=document.querySelector("[data-text-output]");
  function updateText(){
    if(!textInput)return;const text=textInput.value;const words=text.trim()?text.trim().split(/\s+/).length:0;
    document.querySelector("[data-word-count]").textContent=words;
    document.querySelector("[data-char-count]").textContent=text.length;
    document.querySelector("[data-sentence-count]").textContent=text.trim()?text.split(/[.!?]+/).filter(x=>x.trim()).length:0;
    document.querySelector("[data-reading-time]").textContent=Math.max(1,Math.ceil(words/200))+" min";
  }
  if(textInput)textInput.addEventListener("input",updateText);
  document.querySelectorAll("[data-format]").forEach(button=>button.addEventListener("click",()=>{
    if(!textInput||!textOutput)return;let text=textInput.value;const mode=button.dataset.format;
    if(mode==="upper")text=text.toUpperCase();if(mode==="lower")text=text.toLowerCase();
    if(mode==="sentence")text=text.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g,char=>char.toUpperCase());
    if(mode==="title")text=text.toLowerCase().replace(/\b\w/g,char=>char.toUpperCase());
    if(mode==="clean")text=text.replace(/[^\S\r\n]+/g," ").replace(/\n{3,}/g,"\n\n").trim();
    textOutput.value=text;
  }));
  updateText();

  const jsonInput=document.querySelector("[data-json-input]");
  const jsonOutput=document.querySelector("[data-json-output]");
  function formatJson(){
    if(!jsonInput||!jsonOutput)return;
    try{const parsed=JSON.parse(jsonInput.value);const result=JSON.stringify(parsed,null,2);jsonOutput.value=result;jsonOutput.previousElementSibling?.classList.add("good");jsonOutput.previousElementSibling?.classList.remove("bad");const status=document.querySelector("[data-json-status]");if(status){status.textContent="Valid JSON";status.className="json-status good";}}
    catch(error){jsonOutput.value="";const status=document.querySelector("[data-json-status]");if(status){status.textContent="Invalid JSON — "+error.message;status.className="json-status bad";}}
  }
  document.querySelectorAll("[data-json-action]").forEach(button=>button.addEventListener("click",formatJson));

  document.querySelectorAll("[data-copy-output]").forEach(button=>button.addEventListener("click",()=>{
    const target=document.querySelector(button.dataset.copyOutput);if(target)copyText(target.value||target.textContent,button);
  }));

  document.querySelectorAll(".newsletter-form").forEach(form=>{
    const input=form.querySelector('input[type="email"]');
    const submitButton=form.querySelector('button[type="submit"]');
    const formStatus=form.querySelector("[data-newsletter-status]");
    if(input&&formStatus)input.addEventListener("input",()=>{
      if(input.checkValidity()){
        input.removeAttribute("aria-invalid");
        if(formStatus.dataset.state==="invalid"){
          formStatus.hidden=true;formStatus.textContent="";delete formStatus.dataset.state;
        }
      }
    });
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      if(!input||!submitButton||!formStatus||form.dataset.submitting==="true")return;
      if(!input.checkValidity()){
        input.setAttribute("aria-invalid","true");
        input.reportValidity();
        formStatus.hidden=false;formStatus.dataset.state="invalid";formStatus.textContent="Enter a valid email address to subscribe.";
        return;
      }
      input.removeAttribute("aria-invalid");
      form.dataset.submitting="true";
      const defaultButtonText=submitButton.textContent.trim();
      submitButton.disabled=true;submitButton.textContent="Subscribing...";
      formStatus.hidden=false;formStatus.dataset.state="pending";formStatus.textContent="Subscribing...";
      try{
        const response=await fetch("https://api.web3forms.com/submit",{
          method:"POST",
          headers:{"Content-Type":"application/json","Accept":"application/json"},
          body:JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        const result=await response.json();
        if(!response.ok||!result.success)throw new Error(result.message||"The form service rejected the subscription.");
        form.reset();
        formStatus.dataset.state="success";
        formStatus.textContent="Subscribed! Thanks for joining.";
      }catch(error){
        console.error("Newsletter subscription failed:",error);
        formStatus.dataset.state="error";
        formStatus.textContent="We couldn't subscribe you. Please contact ";
        const fallback=document.createElement("a");
        fallback.href="mailto:contact@freesolution.tech";
        fallback.textContent="contact@freesolution.tech";
        formStatus.append(fallback,".");
      }finally{
        delete form.dataset.submitting;
        submitButton.disabled=false;submitButton.textContent=defaultButtonText;
      }
    });
  });

  const contactForm=document.querySelector("[data-contact-form]");
  if(contactForm){
    const submitButton=contactForm.querySelector('button[type="submit"]');
    const formStatus=contactForm.querySelector("[data-form-status]");
    const requiredFields=[...contactForm.querySelectorAll("[required]")];
    const updateRequiredField=field=>{
      if(field.checkValidity()){
        field.classList.remove("field-error");
        field.removeAttribute("aria-invalid");
      }
      if(formStatus?.dataset.state==="invalid"&&requiredFields.every(required=>required.checkValidity())){
        formStatus.className="form-status";
        formStatus.textContent="";
        delete formStatus.dataset.state;
      }
    };
    if(submitButton&&formStatus){
      requiredFields.forEach(field=>{
        field.addEventListener("input",()=>updateRequiredField(field));
        field.addEventListener("change",()=>updateRequiredField(field));
      });
    }
    contactForm.addEventListener("submit",async event=>{
      event.preventDefault();
      if(contactForm.dataset.submitting==="true"||!submitButton||!formStatus)return;
      const invalidFields=requiredFields.filter(field=>!field.checkValidity());
      requiredFields.forEach(field=>{
        const invalid=invalidFields.includes(field);
        field.classList.toggle("field-error",invalid);
        if(invalid)field.setAttribute("aria-invalid","true");
        else field.removeAttribute("aria-invalid");
      });
      if(invalidFields.length){
        contactForm.reportValidity();
        formStatus.className="form-status error";
        formStatus.dataset.state="invalid";
        formStatus.textContent="Please complete the marked fields.";
        return;
      }
      contactForm.dataset.submitting="true";
      submitButton.disabled=true;submitButton.textContent="Sending...";
      formStatus.className="form-status";formStatus.dataset.state="pending";formStatus.textContent="Sending...";
      try{
        const response=await fetch("https://api.web3forms.com/submit",{
          method:"POST",
          headers:{"Content-Type":"application/json","Accept":"application/json"},
          body:JSON.stringify(Object.fromEntries(new FormData(contactForm)))
        });
        const result=await response.json();
        if(!response.ok||!result.success)throw new Error(result.message||"The form service rejected the message.");
        formStatus.className="form-status success";
        formStatus.dataset.state="success";
        formStatus.textContent="Message sent! We'll reply within 3–5 business days.";
        contactForm.reset();
      }catch(error){
        console.error("Contact form submission failed:",error);
        formStatus.className="form-status error";
        formStatus.dataset.state="error";
        formStatus.textContent="We couldn't send your message. Please email ";
        const fallback=document.createElement("a");
        fallback.href="mailto:contact@freesolution.tech";
        fallback.textContent="contact@freesolution.tech";
        formStatus.append(fallback,".");
      }finally{
        delete contactForm.dataset.submitting;
        submitButton.disabled=false;submitButton.textContent="Send message";
      }
    });
  }

  const errorSearch=document.querySelector("[data-error-search]");
  if(errorSearch)errorSearch.addEventListener("submit",event=>{event.preventDefault();const q=new FormData(errorSearch).get("q");if(q)window.location.href="/stories.html?q="+encodeURIComponent(q);});
})();
