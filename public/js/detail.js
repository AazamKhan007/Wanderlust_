(() => {
  const dialog = document.querySelector(".stay-lightbox");
  document
    .querySelector(".stay-photo")
    .addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target.closest("button"))
      dialog.close();
  });

  const share = document.querySelector("[data-share]");
  share.addEventListener("click", async () => {
    const url = location.origin + location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({
          title: document.querySelector(".stay h1").textContent,
          url,
        });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      share.lastChild.textContent = " Copied!";
      setTimeout(() => (share.lastChild.textContent = " Share"), 1800);
    } catch {
      window.prompt("Copy this stay link", url);
    }
  });

  document
    .querySelector("[data-delete-stay]")
    ?.addEventListener("submit", (event) => {
      if (!window.confirm("Permanently delete this listing?"))
        event.preventDefault();
    });

  const form = document.getElementById("stay-book");
  const { checkin, checkout } = form.elements;
  const booked = JSON.parse(form.dataset.booked);
  const rate = Number(form.dataset.rate);
  const estimate = form.querySelector(".stay-estimate");
  const oneDay = 86400000;
  const shift = (date, days) =>
    new Date(date.valueAsNumber + days * oneDay).toISOString().slice(0, 10);

  function update() {
    checkout.min = checkin.value ? shift(checkin, 1) : checkin.min;
    checkout.max = checkin.value ? shift(checkin, 30) : "";
    checkout.setCustomValidity("");
    estimate.replaceChildren();
    estimate.classList.remove("invalid");
    if (!checkin.value || !checkout.value) return;

    const nights = (checkout.valueAsNumber - checkin.valueAsNumber) / oneDay;
    let error = "";
    if (checkin.value < checkin.min)
      error = "Choose today or a future check-in date.";
    else if (nights < 1) error = "Check-out must be after check-in.";
    else if (nights > 30) error = "Choose a stay of 30 nights or fewer.";
    else if (
      booked.some((date) => checkin.value <= date && date < checkout.value)
    ) {
      error =
        "This stay is booked for part of your visit. Try different dates.";
    }
    if (error) {
      checkout.setCustomValidity(error);
      estimate.classList.add("invalid");
      estimate.textContent = error;
      return;
    }
    const total = document.createElement("strong");
    total.textContent = "₹" + (rate * nights).toLocaleString("en-IN");
    estimate.append(
      nights + (nights === 1 ? " night" : " nights") + " total",
      total,
    );
  }
  form.addEventListener("input", update);
  update();

  const bar = document.querySelector(".stay-mobile");
  const observer = new IntersectionObserver(
    ([entry]) => {
      bar.hidden = entry.isIntersecting || entry.boundingClientRect.top < 0;
    },
    { threshold: 0 },
  );
  observer.observe(form);
})();
