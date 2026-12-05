// ---------- Tabs (all sections live in ONE page; we just show/hide) ----------
(function () {
  const panels = [...document.querySelectorAll("[data-panel]")];
  if (!panels.length) return; // e.g. login page

  const links = [...document.querySelectorAll("[data-tab]")];
  const keys = panels.map((p) => p.dataset.panel);
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebar-backdrop");

  function show(key) {
    if (!keys.includes(key)) key = "overview";
    panels.forEach((p) => p.classList.toggle("hidden", p.dataset.panel !== key));
    links.forEach((l) => l.classList.toggle("active", l.dataset.tab === key && l.classList.contains("nav-link")));
    const active = links.find((l) => l.dataset.tab === key && l.dataset.title);
    const title = document.getElementById("page-title");
    if (title && active) title.textContent = active.dataset.title;
    try { localStorage.setItem("dash-tab", key); } catch (e) { }
    closeSidebar();
    window.scrollTo(0, 0);
  }

  function openSidebar() { sidebar.classList.remove("-translate-x-full"); backdrop.classList.remove("hidden"); }
  function closeSidebar() { sidebar.classList.add("-translate-x-full"); backdrop.classList.add("hidden"); }
  document.getElementById("menu-btn")?.addEventListener("click", openSidebar);
  backdrop?.addEventListener("click", closeSidebar);

  // Which tab first? edit mode > URL hash > last used tab > overview
  const editing = panels.find((p) => p.dataset.editing === "true");
  let saved = null;
  try { saved = localStorage.getItem("dash-tab"); } catch (e) { }
  show(editing ? editing.dataset.panel : location.hash.slice(1) || saved || "overview");

  window.addEventListener("hashchange", () => show(location.hash.slice(1)));

  // Remove ?message= / ?error= from the URL so refresh doesn't show them again
  const url = new URL(location.href);
  if (url.searchParams.has("message") || url.searchParams.has("error")) {
    url.searchParams.delete("message");
    url.searchParams.delete("error");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
})();

// ---------- Order form: dynamic item rows ----------
(function () {
  const form = document.getElementById("order-form");
  if (!form) return;

  const itemsBox = document.getElementById("order-items");
  const tpl = document.getElementById("item-template");
  const restaurant = document.getElementById("order-restaurant");
  const customer = document.getElementById("order-customer");
  const address = document.getElementById("order-address");
  const totalText = document.getElementById("order-total");
  const totalInput = document.getElementById("order-total-input");

  function filterFoods() {
    itemsBox.querySelectorAll("select").forEach((sel) => {
      [...sel.options].forEach((o) => {
        if (!o.value) return;
        const hide = restaurant.value && o.dataset.restaurant !== restaurant.value;
        o.hidden = hide; o.disabled = hide;
      });
      if (sel.selectedOptions[0]?.disabled) sel.value = "";
    });
  }

  function renumber() {
    let total = 0;
    itemsBox.querySelectorAll(".item-row").forEach((row, i) => {
      const sel = row.querySelector("[data-name=foodId]");
      const qty = row.querySelector("[data-name=quantity]");
      sel.name = `items[${i}][foodId]`;
      qty.name = `items[${i}][quantity]`;
      let price = row.querySelector("[data-name=price]");
      if (!price) {
        price = document.createElement("input");
        price.type = "hidden"; price.dataset.name = "price";
        row.appendChild(price);
      }
      price.name = `items[${i}][price]`;
      price.value = sel.selectedOptions[0]?.dataset.price || 0;
      total += Number(price.value) * (Number(qty.value) || 0);
    });
    totalText.textContent = "₹" + total.toFixed(2);
    totalInput.value = total.toFixed(2);
  }

  function addRow() {
    itemsBox.appendChild(tpl.content.cloneNode(true));
    filterFoods(); renumber();
  }

  document.getElementById("add-item").addEventListener("click", addRow);
  itemsBox.addEventListener("input", renumber);
  itemsBox.addEventListener("click", (e) => {
    if (!e.target.classList.contains("remove-item")) return;
    if (itemsBox.children.length > 1) e.target.closest(".item-row").remove();
    renumber();
  });
  restaurant.addEventListener("change", () => { filterFoods(); renumber(); });
  customer.addEventListener("change", () => {
    const a = customer.selectedOptions[0]?.dataset.address;
    if (a && !address.value) address.value = a;
  });

  addRow();
})();

// ---------- Flash alerts: auto-hide after a few seconds (or on click of ×) ----------
(function () {
  document.querySelectorAll("[data-alert]").forEach((alert) => {
    const hide = () => {
      alert.classList.add("opacity-0");                 // fade out
      setTimeout(() => alert.remove(), 500);            // then remove from the page
    };
    const delay = Number(alert.dataset.timeout) || 5000;
    setTimeout(hide, delay);
    alert.querySelector("[data-alert-close]")?.addEventListener("click", hide);
  });
})();