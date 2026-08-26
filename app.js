/* Dipti's Rakhis — swipe deck, cart, checkout, email. No dependencies. */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const byCode = Object.fromEntries(PRODUCTS.map((p) => [p.code, p]));
  const cart = [];                 // array of codes (global across categories)
  const history = [];              // {code, added, cat} for undo
  const customer = { name: localStorage.getItem("rakhi_name") || "" };

  // ---- categories ----
  let activeCat = CATEGORIES[0].id;
  const catIdx = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));   // swipe position per category
  let order = [];
  function setOrder() {
    order = PRODUCTS.filter((p) => p.category === activeCat).sort((a, b) => a.code - b.code);
  }
  setOrder();
  let idx = catIdx[activeCat];
  let busy = false;
  let topCard = null;
  let namePopupHandled = false;

  const deck = $("deck"), controls = $("controls"), progress = $("progress");

  /* ---------- seller / brand text from CONFIG ---------- */
  function applyConfig() {
    $("brandName").textContent = CONFIG.brand;
    $("sellerName").textContent = CONFIG.seller.name;
    $("sellerAddr").textContent = CONFIG.seller.address;
    $("sellerPhone").textContent = CONFIG.seller.phone;
    $("sellerPhoneLink").href = "tel:" + CONFIG.seller.phone;
    const wa = "https://wa.me/" + CONFIG.seller.whatsapp +
      "?text=" + encodeURIComponent("Hi, I'm interested in your rakhis 🌸");
    $("waFab").href = wa;
    $("thankWa").href = wa;
    document.title = CONFIG.brand;
  }

  /* ---------- deck ---------- */
  function renderDeck() {
    catIdx[activeCat] = idx;
    deck.innerHTML = "";
    if (idx >= order.length) { renderEnd(); updateUI(); return; }
    order.slice(idx, idx + 3).forEach((p, i) => {
      const card = document.createElement("div");
      card.className = "card" + (i ? " behind" : "");
      card.style.zIndex = 30 - i;
      if (i) card.style.transform = `translateY(${i * 12}px) scale(${1 - i * 0.04})`;
      const img = new Image();
      img.src = p.file; img.alt = p.name; img.draggable = false;
      img.loading = i < 2 ? "eager" : "lazy";
      card.appendChild(img);
      card.insertAdjacentHTML("beforeend",
        '<span class="hint add">ADD ♥</span><span class="hint skip">SKIP ✕</span>');
      deck.appendChild(card);
    });
    topCard = deck.querySelector(".card:not(.behind)");
    attachDrag(topCard);
    updateUI();
  }

  function renderEnd() {
    deck.innerHTML =
      '<div class="end-card"><div class="big-emoji">🌸</div>' +
      "<h2>That's every design</h2>" +
      "<p>Ready to send your picks to Dipti?</p>" +
      '<button class="primary" id="endReview">Review cart & place order</button></div>';
    $("endReview").onclick = openCart;
  }

  /* ---------- swipe / drag ---------- */
  function attachDrag(card) {
    if (!card) return;
    let sx = 0, sy = 0, dx = 0, dy = 0, dragging = false, pid = null;
    const threshold = Math.min(115, card.offsetWidth * 0.28);
    const add = card.querySelector(".hint.add"), skip = card.querySelector(".hint.skip");

    card.addEventListener("pointerdown", (e) => {
      if (busy) return;
      dragging = true; pid = e.pointerId; sx = e.clientX; sy = e.clientY;
      card.setPointerCapture(pid); card.classList.add("dragging");
    });
    card.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      dx = e.clientX - sx; dy = e.clientY - sy;
      card.style.transform = `translate(${dx}px, ${dy * 0.25}px) rotate(${dx / 18}deg)`;
      const k = Math.min(Math.abs(dx) / threshold, 1);
      add.style.opacity = dx > 0 ? k : 0;
      skip.style.opacity = dx < 0 ? k : 0;
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      try { card.releasePointerCapture(pid); } catch (e) {}
      card.classList.remove("dragging");
      if (Math.abs(dx) > threshold) decide(dx > 0 ? "right" : "left");
      else { card.style.transform = ""; add.style.opacity = 0; skip.style.opacity = 0; }
      dx = dy = 0;
    };
    card.addEventListener("pointerup", end);
    card.addEventListener("pointercancel", end);
  }

  function decide(dir) {
    if (busy || idx >= order.length) return;
    busy = true;
    const card = topCard, p = order[idx], added = dir === "right";
    if (added) addToCart(p.code);
    history.push({ code: p.code, added, cat: activeCat });
    card.classList.remove("dragging");
    const s = dir === "right" ? 1 : -1;
    card.style.transform = `translate(${s * 720}px, -40px) rotate(${s * 22}deg)`;
    card.style.opacity = "0";
    setTimeout(() => { idx++; busy = false; renderDeck(); }, 300);
  }

  function undo() {
    if (busy || !history.length) return;
    const last = history.pop();
    if (last.added) { const i = cart.indexOf(last.code); if (i > -1) cart.splice(i, 1); }
    if (last.cat !== activeCat) switchCat(last.cat);   // jump back to where it happened
    idx = Math.max(0, idx - 1);
    renderDeck();
  }

  /* ---------- category tabs ---------- */
  function renderCats() {
    $("cats").innerHTML = CATEGORIES.map((c) =>
      `<button class="cat${c.id === activeCat ? " on" : ""}" data-cat="${c.id}">${c.label}</button>`).join("");
    $("cats").querySelectorAll("[data-cat]").forEach((b) =>
      b.addEventListener("click", () => switchCat(b.dataset.cat)));
  }
  function switchCat(id) {
    if (id === activeCat || busy) return;
    catIdx[activeCat] = idx;
    activeCat = id;
    idx = catIdx[activeCat];
    setOrder();
    renderCats();
    renderDeck();
  }

  /* ---------- cart ---------- */
  function addToCart(code) { if (!cart.includes(code)) cart.push(code); }
  function removeFromCart(code) { const i = cart.indexOf(code); if (i > -1) cart.splice(i, 1); renderCart(); updateUI(); }

  function updateUI() {
    $("cartCount").textContent = cart.length;
    progress.textContent = idx < order.length ? `${idx + 1} / ${order.length}` : "";
    controls.style.visibility = idx < order.length ? "visible" : "hidden";
    $("undoBtn").disabled = history.length === 0;
    $("placeOrderBtn").disabled = cart.length === 0;
  }

  function renderCart() {
    const list = $("cartList");
    if (!cart.length) { list.innerHTML = '<p class="cart-empty">No rakhis added yet — swipe right on the ones you love.</p>'; }
    else {
      list.innerHTML = cart.map((c) => {
        const p = byCode[c];
        return `<div class="cart-item">
          <img src="${p.file}" alt="">
          <div class="ci-main"><div class="ci-code">Code #${p.code}</div></div>
          <button class="ci-rm" data-rm="${p.code}" aria-label="Remove">✕</button>
        </div>`;
      }).join("");
      list.querySelectorAll("[data-rm]").forEach((b) =>
        b.addEventListener("click", () => removeFromCart(Number(b.dataset.rm))));
    }
  }

  /* ---------- modals ---------- */
  const show = (id) => $(id).classList.remove("hidden");
  const hide = (id) => $(id).classList.add("hidden");
  function openCart() { renderCart(); updateUI(); show("cartModal"); }

  document.querySelectorAll("[data-close]").forEach((b) =>
    b.addEventListener("click", () => hide(b.dataset.close)));
  document.querySelectorAll(".overlay").forEach((o) =>
    o.addEventListener("click", (e) => { if (e.target === o) hide(o.id); }));

  /* ---------- checkout + email ---------- */
  function openCheckout() {
    if (!cart.length) return;
    hide("cartModal");
    $("coName").value = customer.name || "";
    $("coErr").classList.add("hidden");
    show("checkoutModal");
    (customer.name ? $("coPhone") : $("coName")).focus();
  }

  function buildOrder(name, phone) {
    const items = cart.map((c) => byCode[c]).filter(Boolean);
    const codes = items.map((p) => p.code);
    const msg =
`New Rakhi Quote Request

Name:  ${name}
Phone: ${phone}
Date:  ${new Date().toLocaleString("en-IN")}

Rakhi codes (${codes.length}):
${codes.join(", ")}

Sold by: ${CONFIG.seller.name}
${CONFIG.seller.address}
Phone: ${CONFIG.seller.phone}`;
    return { msg, count: items.length };
  }

  // Send the picks straight to Dipti's WhatsApp (CONFIG.seller.whatsapp) — no backend.
  function sendOrder() {
    const name = ($("coName").value || customer.name || "").trim();
    const phone = $("coPhone").value.trim();
    const err = $("coErr");
    const fail = (m) => { err.textContent = m; err.classList.remove("hidden"); };
    if (name.length < 2) return fail("Please enter your name.");
    if (phone.replace(/\D/g, "").length < 7) return fail("Please enter a valid phone number.");
    err.classList.add("hidden");

    customer.name = name; localStorage.setItem("rakhi_name", name);
    const { msg } = buildOrder(name, phone);
    const wa = "https://wa.me/" + CONFIG.seller.whatsapp + "?text=" + encodeURIComponent(msg);
    window.open(wa, "_blank", "noopener");   // opens WhatsApp with name, phone, codes prefilled

    hide("checkoutModal"); hide("cartModal");
    cart.length = 0; renderCart(); updateUI();
    $("thankMsg").textContent = "Your picks are ready in WhatsApp — just hit send to reach Dipti.";
    show("thankyou");
  }

  /* ---------- name popup ---------- */
  function maybeNamePopup() {
    if (namePopupHandled || customer.name) return;
    namePopupHandled = true;
    $("nameInput").value = "";
    show("nameModal");
    $("nameInput").focus();
  }
  function saveName() {
    const v = $("nameInput").value.trim();
    if (v) { customer.name = v; localStorage.setItem("rakhi_name", v); }
    hide("nameModal");
  }

  /* ---------- wire up ---------- */
  function init() {
    applyConfig();
    renderCats();
    renderDeck();
    $("skipBtn").onclick = () => decide("left");
    $("addBtn").onclick = () => decide("right");
    $("undoBtn").onclick = undo;
    $("cartBtn").onclick = openCart;
    $("placeOrderBtn").onclick = openCheckout;
    $("sendOrderBtn").onclick = sendOrder;
    $("nameSaveBtn").onclick = saveName;
    $("nameInput").addEventListener("keydown", (e) => { if (e.key === "Enter") saveName(); });
    $("coPhone").addEventListener("keydown", (e) => { if (e.key === "Enter") sendOrder(); });
    // keyboard: arrow keys for desktop
    window.addEventListener("keydown", (e) => {
      if (document.querySelector(".overlay:not(.hidden)")) return;
      if (e.key === "ArrowRight") decide("right");
      else if (e.key === "ArrowLeft") decide("left");
    });
    setTimeout(maybeNamePopup, CONFIG.namePopupDelayMs);
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
