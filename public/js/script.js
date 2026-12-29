const toggle = document.querySelector(".toggle");
const nav = document.querySelector("#primary");
function showMenu(open) {
  nav.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
}
document.addEventListener("click", (event) =>
  showMenu(toggle.contains(event.target) && !nav.classList.contains("open")),
);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    showMenu(false);
    toggle.focus();
  }
});
document.addEventListener(
  "error",
  (event) => {
    if (
      event.target instanceof HTMLImageElement &&
      !event.target.src.endsWith("/images/hero.jpg")
    )
      event.target.src = "/images/hero.jpg";
  },
  true,
);
