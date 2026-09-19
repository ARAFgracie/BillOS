/* ============================================================
   BillOS — Shared Desktop Nav Drawer
   Injects an off-canvas sidebar (closed by default) plus a fixed
   ⋮ trigger button on every page that loads this script. Opening
   the drawer never shifts or resizes the page — it floats on top
   with a backdrop, so it can't overlap or fight per-page CSS.
   Existing mobile bottom navigation remains untouched.
   ============================================================ */

(function () {
  "use strict";

  const navItems = [
    { icon: "⌂", label: "Dashboard", href: "dashboard.html" },
    { icon: "▣", label: "POS", href: "billing.html" },
    { icon: "🧾", label: "Bills", href: "bills.html" },
    { icon: "📦", label: "Products", children: [
        { label: "Barcode Print", href: "product-barcode.html" },
        { label: "Price / Code / Name", href: "product-edit.html" }
      ]
    },
    { icon: "▤", label: "Inventory", href: "inventory.html" },
    { icon: "📥", label: "Purchase", href: "grn.html" },
    { icon: "👤", label: "Customers", soon: true },
    { icon: "💸", label: "Expenses", soon: true },
    { icon: "📊", label: "Reports", children: [
        { label: "Analytics", href: "analytics.html" },
        { label: "Sales Reports", href: "reports.html" }
      ]
    },
    { icon: "🧑‍💼", label: "Staff", soon: true },
    { icon: "🏬", label: "Branches", soon: true },
    { icon: "⚙", label: "Settings", soon: true }
  ];

  function getCurrentPage() {
    const path = window.location.pathname.split("/").pop();
    return path || "index.html";
  }

  let sidebarEl, backdropEl, toggleEl, closeTimer;

  function openDrawer() {
    clearTimeout(closeTimer);
    sidebarEl.classList.add("open");
    backdropEl.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeDrawer() {
    sidebarEl.classList.remove("open");
    backdropEl.classList.remove("open");
    document.body.style.overflow = "";
  }

  function scheduleClose() {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(closeDrawer, 300);
  }

  function cancelScheduledClose() {
    clearTimeout(closeTimer);
  }

  function toggleDrawer() {
    if (sidebarEl.classList.contains("open")) closeDrawer();
    else openDrawer();
  }

  function createSidebar() {
    if (document.querySelector(".app-sidebar")) return;

    const currentPage = getCurrentPage();

    // Trigger button — mounted inside the page's own .brand (next to
    // the logo) so it's always a normal, correctly-spaced flex item
    // and can never float over / hide the logo like a fixed button would.
    toggleEl = document.createElement("button");
    toggleEl.type = "button";
    toggleEl.className = "app-sidebar-toggle";
    toggleEl.setAttribute("aria-label", "Open navigation");
    toggleEl.innerHTML = "⋮";

    // Backdrop — click anywhere outside the drawer to close it
    backdropEl = document.createElement("div");
    backdropEl.className = "app-sidebar-backdrop";
    backdropEl.addEventListener("click", closeDrawer);

    // The drawer itself
    sidebarEl = document.createElement("aside");
    sidebarEl.className = "app-sidebar";
    sidebarEl.innerHTML = `
      <div class="app-sidebar-brand">
        <div class="app-sidebar-logo">B</div>
        <div class="app-sidebar-brand-name">BillOS</div>
        <button type="button" class="app-sidebar-collapse-btn" id="sidebarCloseBtn" aria-label="Close navigation">«</button>
      </div>

      <nav class="app-sidebar-nav">
        ${navItems.map((item, idx) => {
          if (item.children) {
            const isCurrentSection = item.children.some(c => c.href === currentPage);
            return `
              <div class="app-sidebar-group">
                <div class="app-sidebar-link has-children${isCurrentSection ? " active" : ""}" data-toggle-idx="${idx}" tabindex="0">
                  <span class="app-sidebar-icon">${item.icon}</span>
                  <span style="flex:1;">${item.label}</span>
                  <span class="app-sidebar-chevron${isCurrentSection ? " open" : ""}">▾</span>
                </div>
                <div class="app-sidebar-subnav${isCurrentSection ? " open" : ""}" id="subnav-${idx}">
                  ${item.children.map(c => `
                    <a class="app-sidebar-link sub-link ${currentPage === c.href ? "active" : ""}" href="${c.href}">
                      <span class="app-sidebar-icon">·</span>
                      <span>${c.label}</span>
                    </a>
                  `).join("")}
                </div>
              </div>
            `;
          }
          if (item.soon) {
            return `
              <div class="app-sidebar-link is-soon" tabindex="-1">
                <span class="app-sidebar-icon">${item.icon}</span>
                <span style="flex:1;">${item.label}</span>
                <span class="app-sidebar-soon-badge">Soon</span>
              </div>
            `;
          }
          return `
            <a
              class="app-sidebar-link ${currentPage === item.href ? "active" : ""}"
              href="${item.href}"
            >
              <span class="app-sidebar-icon">${item.icon}</span>
              <span>${item.label}</span>
            </a>
          `;
        }).join("")}
      </nav>

      <div class="app-sidebar-logout" id="sidebarLogout">
        <span class="app-sidebar-icon">↪</span>
        <span>Logout</span>
      </div>

      <div class="app-sidebar-branch-footer" id="sidebarBranchFooter">
        <span class="app-sidebar-icon">🏬</span>
        <span id="sidebarBranchName">—</span>
      </div>
    `;

    document.body.prepend(backdropEl);
    document.body.prepend(sidebarEl);

    // Mount the toggle inside .brand if present, otherwise fall back
    // to the topbar, otherwise fall back to a fixed corner button.
    const brand = document.querySelector(".topbar .brand") || document.querySelector(".brand");
    const topbar = document.querySelector(".topbar");
    if (brand) {
      brand.insertBefore(toggleEl, brand.firstChild);
    } else if (topbar) {
      topbar.insertBefore(toggleEl, topbar.firstChild);
    } else {
      document.body.prepend(toggleEl);
      toggleEl.style.position = "fixed";
      toggleEl.style.top = "18px";
      toggleEl.style.left = "16px";
      toggleEl.style.zIndex = "110";
    }

    // Click still works (touch devices, accessibility)
    toggleEl.addEventListener("click", toggleDrawer);

    // Hover the toggle or the open drawer to keep it open; moving the
    // mouse away from both auto-closes it after a short delay.
    toggleEl.addEventListener("mouseenter", openDrawer);
    toggleEl.addEventListener("mouseleave", scheduleClose);
    sidebarEl.addEventListener("mouseenter", cancelScheduledClose);
    sidebarEl.addEventListener("mouseleave", scheduleClose);

    const closeBtn = sidebarEl.querySelector("#sidebarCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);

    const logout = sidebarEl.querySelector("#sidebarLogout");
    if (logout) logout.addEventListener("click", handleLogout);

    // Expand/collapse the "Product" group (and any future grouped item)
    sidebarEl.querySelectorAll("[data-toggle-idx]").forEach((toggle) => {
      const idx = toggle.dataset.toggleIdx;
      const sub = sidebarEl.querySelector("#subnav-" + idx);
      const chevron = toggle.querySelector(".app-sidebar-chevron");
      function toggleGroup() {
        const isOpen = sub.classList.toggle("open");
        chevron.classList.toggle("open", isOpen);
      }
      toggle.addEventListener("click", toggleGroup);
      toggle.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleGroup(); }
      });
    });

    // If the current page defines billosBeforeNavigate (billing.html
    // does, to auto-hold an in-progress bill), run it before actually
    // navigating away via a sidebar link. Only real <a> links — the
    // "Product" group toggle is a <div> with no href and must not be
    // swept up here (that would try to navigate to a null URL).
    sidebarEl.querySelectorAll("a.app-sidebar-link").forEach((link) => {
      link.addEventListener("click", async (e) => {
        if (typeof window.billosBeforeNavigate !== "function") return; // normal navigation
        e.preventDefault();
        const href = link.getAttribute("href");
        await window.billosBeforeNavigate();
        window.location.href = href;
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDrawer();
    });
  }

  async function handleLogout() {
    // Give the current page a chance to intercept (billing.html uses
    // this to offer holding an in-progress bill before signing out).
    if (typeof window.billosBeforeLogout === "function") {
      const shouldContinue = await window.billosBeforeLogout();
      if (!shouldContinue) return;
    }

    /*
      Keep this compatible with the existing authentication
      implementation. If the project already has a logout
      function, use it.
    */
    if (typeof window.logout === "function") {
      window.logout();
      return;
    }
    if (typeof window.signOut === "function") {
      window.signOut();
      return;
    }
    if (window.sb && window.sb.auth && typeof window.sb.auth.signOut === "function") {
      window.sb.auth.signOut().finally(() => {
        window.location.href = "index.html";
      });
      return;
    }
    window.location.href = "index.html";
  }

  // Populates the "Current Branch" footer using whichever Supabase
  // client the current page already exposed as window.sb. Retries
  // briefly since window.sb may not be set the instant this deferred
  // script runs on every page.
  function loadBranchName(attemptsLeft) {
    const nameEl = document.getElementById("sidebarBranchName");
    if (!nameEl) return;
    if (!window.sb) {
      if (attemptsLeft > 0) setTimeout(() => loadBranchName(attemptsLeft - 1), 300);
      return;
    }
    window.sb.auth.getSession().then(({ data: { session } }) => {
      if (!session) { nameEl.textContent = "Not logged in"; return; }
      window.sb.from("profiles").select("shops(name)").eq("id", session.user.id).single()
        .then(({ data }) => { nameEl.textContent = data?.shops?.name || "—"; })
        .catch(() => { nameEl.textContent = "—"; });
    }).catch(() => { nameEl.textContent = "—"; });
  }

  function init() {
    createSidebar();
    loadBranchName(6);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
