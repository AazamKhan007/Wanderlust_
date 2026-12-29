(() => {
  const form = document.getElementById("browse-search");
  if (form) {
    const { checkin, checkout, sort } = form.elements;
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    checkin.min = today.toISOString().slice(0, 10);

    function syncDates() {
      const start = checkin.valueAsNumber || Date.parse(checkin.min);
      const offset = (days) =>
        new Date(start + days * 86400000).toISOString().slice(0, 10);
      checkout.min = offset(1);
      checkout.max = checkin.value ? offset(30) : "";
      if (checkout.value < checkout.min) checkout.value = "";
      checkout.required = Boolean(checkin.value);
      checkin.required = Boolean(checkout.value);
    }
    syncDates();
    checkin.addEventListener("change", syncDates);
    checkout.addEventListener("change", syncDates);
    sort.addEventListener("change", () => form.requestSubmit());
    form.addEventListener("formdata", ({ formData }) => {
      for (const [key, value] of [...formData]) {
        if (!value.trim()) formData.delete(key);
      }
    });
  }

  const key = "wanderlust.saved";
  const wishlist = document.querySelector("[data-saved-page]");

  function readSaved() {
    try {
      const items = JSON.parse(localStorage.getItem(key));
      return new Set(Array.isArray(items) ? items : []);
    } catch {
      return new Set();
    }
  }

  function refresh() {
    const saved = readSaved();
    document.querySelectorAll("[data-save]").forEach((button) => {
      const active = saved.has(button.dataset.save);
      button.classList.toggle("is-saved", active);
      button.setAttribute("aria-pressed", String(active));
      const label = button.querySelector("[data-save-label]");
      if (label) label.textContent = active ? "Saved" : "Save";
    });
    if (wishlist) {
      wishlist.querySelectorAll("[data-stay]").forEach((card) => {
        card.classList.toggle("in-wishlist", saved.has(card.dataset.stay));
      });
      wishlist.querySelector(".browse-empty").hidden =
        !!wishlist.querySelector(".in-wishlist");
    }
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-save]");
    if (!button) return;
    const id = button.dataset.save;
    const saved = readSaved();
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    try {
      localStorage.setItem(key, JSON.stringify([...saved]));
      refresh();
    } catch {
      window.alert("Allow browser storage to save stays on this device.");
    }
  });

  window.addEventListener("storage", refresh);
  window.addEventListener("pageshow", refresh);
  refresh();
})();
