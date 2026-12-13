(() => {
  const portal = new URL("https://batshas-learner-portal.onrender.com");
  const cta = document.querySelector(".learner-portal-cta");
  const status = document.querySelector("#portal-wait");
  const direct = document.querySelector("#portal-direct");
  if (cta && direct) cta.href = direct.href = new URL("/login.html", portal).href;

  let request, ready = false, waiting = false;
  const warm = () => request ??= fetch(new URL("/healthz", portal), {
    mode: "cors", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer"
  }).then(response => { ready = response.ok; }).catch(() => {});

  if (document.body.classList.contains("is-home-page") || !cta) {
    const start = () => { void warm(); };
    if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 2500 });
    else setTimeout(start, 1000);
  }
  if (!cta || !status || !direct) return;
  cta.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || ready || !navigator.onLine) return;
    event.preventDefault();
    if (waiting) return;
    waiting = true;
    status.textContent = "Opening the learner portal. It may take a moment to start.";
    direct.hidden = false;
    let continued = false;
    const proceed = () => {
      if (continued) return;
      continued = true;
      clearTimeout(timeout);
      window.location.assign(cta.href);
    };
    const timeout = setTimeout(proceed, 4500);
    void warm().then(proceed);
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    waiting = false;
    status.textContent = "";
    direct.hidden = true;
  });
})();
