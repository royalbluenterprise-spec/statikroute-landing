// ====== CONFIG ======
// For Phase 2 (local build), we don't need a working webhook.
// For later publishing: replace with your real public endpoint.
const WEBHOOK_URL = ""; // e.g. "https://YOURDOMAIN.com/webhook/adt-new-lead" (Phase 3)

// ====== Modal wiring ======
const $ = (sel) => document.querySelector(sel);

const modal = $("#leadModal");
const backdrop = $("#modalBackdrop");
const packagesSection = $("#packages");

const openButtons = [...document.querySelectorAll("#openModalTop, #openModalMain, #openModalCard, .openModal")];

function openModal(){
  if (!modal || !backdrop) return;
  backdrop.hidden = false;
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  document.body.classList.add("modal-open");
  console.log("openModal fired", {
    bodyHasClass: document.body.classList.contains("modal-open"),
    modalHidden: modal.hidden,
    backdropHidden: backdrop.hidden,
  });
  // focus first input
  const first = modal.querySelector('input[name="first_name"]');
  if (first) setTimeout(() => first.focus(), 0);
}

function closeModal(){
  if (!modal || !backdrop) return;
  modal.hidden = true;
  backdrop.hidden = true;
  document.body.style.overflow = "";
  document.body.classList.remove("modal-open");
  console.log("closeModal fired", {
    bodyHasClass: document.body.classList.contains("modal-open"),
    modalHidden: modal.hidden,
    backdropHidden: backdrop.hidden,
  });
  $("#formMsg").textContent = "";
}

function scrollToSection(node){
  node?.scrollIntoView({ behavior: "smooth", block: "start" });
}

openButtons.forEach((btn) => btn.addEventListener("click", openModal));
$("#closeModal")?.addEventListener("click", closeModal);
$("#closeModal2")?.addEventListener("click", closeModal);
backdrop?.addEventListener("click", closeModal);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (modal && !modal.hidden) {
    closeModal();
  }
});

$("#learnMore")?.addEventListener("click", () => scrollToSection(packagesSection));
$("#whatIncluded")?.addEventListener("click", () => scrollToSection(packagesSection));

// ====== Form submission ======
function formToObject(form){
  const fd = new FormData(form);
  const obj = {};
  for (const [k, v] of fd.entries()) obj[k] = String(v ?? "").trim();
  return obj;
}

function isProbablyPhone(s){
  return /[0-9]{7,}/.test(String(s).replace(/\D/g, ""));
}

function safeText(s, maxLen){
  const t = String(s ?? "").trim();
  return t.length > maxLen ? t.slice(0, maxLen) : t;
}

$("#leadForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("#formMsg");
  const btn = $("#submitBtn");

  const payload = formToObject(e.currentTarget);

  // minimal validation
  if (!payload.first_name || !payload.last_name){
    msg.textContent = "Please enter your first and last name.";
    return;
  }
  if (!payload.phone || !isProbablyPhone(payload.phone)){
    msg.textContent = "Please enter a valid phone number.";
    return;
  }

  // clamp fields
  payload.notes = safeText(payload.notes, 500);

  // Basic attribution (optional)
  payload.page_url = window.location.href;
  payload.user_agent = navigator.userAgent;

  btn.disabled = true;
  btn.textContent = "Submitting...";
  msg.textContent = "";

  try {
    // Phase 2 behavior:
    // - If no webhook is configured, just simulate success and save locally.
    if (!WEBHOOK_URL){
      const key = "sr_leads_local";
      const arr = JSON.parse(localStorage.getItem(key) || "[]");
      arr.push({ ...payload, created_at: new Date().toISOString() });
      localStorage.setItem(key, JSON.stringify(arr));
      msg.textContent = "Saved locally (Phase 2). Ready to publish + connect webhook in Phase 3.";
      btn.textContent = "Submitted";
      setTimeout(() => { closeModal(); btn.textContent = "Submit"; btn.disabled = false; }, 900);
      return;
    }

    // Phase 3+ behavior:
    // Send to your n8n webhook (must be public HTTPS)
    const res = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok){
      const text = await res.text().catch(() => "");
      throw new Error(`Webhook error (${res.status}): ${text.slice(0, 120)}`);
    }

    msg.textContent = "Success. We’ll reach out shortly.";
    btn.textContent = "Submitted";
    setTimeout(() => { closeModal(); btn.textContent = "Submit"; btn.disabled = false; }, 900);
  } catch (err){
    msg.textContent = `Something failed: ${err.message}`;
    btn.disabled = false;
    btn.textContent = "Submit";
  }
});

// ====== Footer year ======
$("#year").textContent = String(new Date().getFullYear());
