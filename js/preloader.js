(() => {
  const root = document.documentElement;
  const preloader = document.getElementById("site-preloader");
  if (!preloader || !root.classList.contains("preloader-active")) return;
  const finish = () => {
    root.classList.remove("preloader-active");
    preloader.remove();
  };
  window.setTimeout(finish, 1450);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) finish();
  }, { once: true });
})();
