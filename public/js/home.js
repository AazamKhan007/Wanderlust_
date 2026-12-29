(() => {
  const scenes = document.querySelectorAll(".escape-scenes img");
  const links = document.querySelectorAll(".escape-controls a");
  let active = 0;
  document.querySelectorAll(".escape-controls button").forEach((button, i) => {
    button.addEventListener("click", () => {
      scenes[active].classList.remove("current");
      links[active].hidden = true;
      active = (active + (i ? 1 : -1) + scenes.length) % scenes.length;
      scenes[active].classList.add("current");
      links[active].hidden = false;
    });
  });

  const search = document.querySelector(".stay-search");
  const { checkin, checkout } = search.elements;
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const isoDay = (timestamp) => new Date(timestamp).toISOString().slice(0, 10);
  const formatDay = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  function refreshDates() {
    checkin.min = isoDay(today);
    checkout.min = isoDay((checkin.valueAsNumber || today) + 86400000);
    if (checkout.value && checkout.value < checkout.min) checkout.value = "";
    for (const date of [checkin, checkout]) {
      date.required = Boolean(checkin.value || checkout.value);
      date.previousElementSibling.textContent = date.value
        ? formatDay.format(date.valueAsDate)
        : "Add date";
    }
  }
  for (const date of [checkin, checkout]) {
    date.addEventListener("change", refreshDates);
    date.addEventListener("click", () => date.showPicker?.());
  }
  refreshDates();
  window.addEventListener("pageshow", refreshDates);

  const strip = document.querySelector(".pick-strip");
  const [back, forward] = document.querySelectorAll(".home-heading button");
  function updateArrows() {
    back.disabled = strip.scrollLeft < 1;
    forward.disabled =
      strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
  }
  for (const button of [back, forward]) {
    button.addEventListener("click", () => {
      const step =
        strip.firstElementChild.offsetWidth +
        parseFloat(getComputedStyle(strip).columnGap);
      strip.scrollBy({
        left: button === back ? -step : step,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    });
  }
  strip.addEventListener("scroll", updateArrows);
  window.addEventListener("resize", updateArrows);
  updateArrows();
})();
