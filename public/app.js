/* Interaktive WhatsApp-Demo & Navigation für salon·bot (reine Beispiel-Demo, keine Buchung). */
(() => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const toggle = document.querySelector(".nav-toggle");
  const menu = document.getElementById("mobile-menu");
  if (toggle && menu) {
    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
      menu.hidden = !open;
    };
    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpen(false);
    });
  }

  const windowEl = document.getElementById("chat-window");
  const chipsEl = document.getElementById("chat-chips");
  if (!windowEl || !chipsEl) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const delay = reduceMotion ? 20 : 520;

  const services = {
    schnitt: {
      label: "Schnitt & Styling",
      duration: "45 Min.",
      price: "52 €",
      slots: ["Di · 10:15", "Di · 14:00", "Mi · 11:30"],
      questions: "Gerne! Für welches Haar ist der Termin?",
      options: [
        { id: "kurz", label: "Kurz / fein" },
        { id: "lang", label: "Lang / dick" },
      ],
      rules: {
        kurz: { extra: "45 Min. (Basisdauer)", slots: ["Di · 10:15", "Di · 14:00", "Mi · 11:30"] },
        lang: { extra: "65 Min. dank Dauer-Regel", slots: ["Di · 14:00", "Mi · 11:30", "Do · 15:30"] },
      },
    },
    color: {
      label: "Coloration",
      duration: "90 Min.",
      price: "98 €",
      slots: ["Mi · 09:00", "Do · 12:30"],
      questions: "Wie lang ist dein Haar ungefähr? So kalkulieren wir die Dauer richtig.",
      options: [
        { id: "kurz", label: "Bis Kinnlänge" },
        { id: "lang", label: "Länger" },
      ],
      rules: {
        kurz: { extra: "90 Min. (Basisdauer)", slots: ["Mi · 09:00", "Do · 12:30"] },
        lang: { extra: "120 Min. dank Dauer-Regel", slots: ["Do · 12:30", "Fr · 09:30"] },
      },
    },
    bart: {
      label: "Bart & Kontur",
      duration: "30 Min.",
      price: "25 €",
      slots: ["Di · 17:00", "Mi · 18:15", "Fr · 10:00"],
      questions: "Alles klar! Wann passt es dir für Bart & Kontur?",
      options: [],
      rules: {},
    },
  };

  const state = { service: null, hair: null, slot: null, timers: [], typing: null };

  function clearTimers() {
    state.timers.forEach((id) => window.clearTimeout(id));
    state.timers = [];
  }

  function schedule(fn, wait = delay) {
    state.timers.push(window.setTimeout(fn, wait));
  }

  function nowLabel() {
    return new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  }

  function scrollBottom() {
    windowEl.scrollTop = windowEl.scrollHeight;
  }

  function trimWindow() {
    while (windowEl.children.length > 22) {
      windowEl.removeChild(windowEl.firstElementChild);
    }
  }

  function addUser(text) {
    const el = document.createElement("div");
    el.className = "msg msg-user";
    el.textContent = text;
    const time = document.createElement("span");
    time.className = "msg-time";
    time.textContent = nowLabel();
    el.appendChild(time);
    windowEl.appendChild(el);
    trimWindow();
    scrollBottom();
  }

  function addBot(text) {
    const el = document.createElement("div");
    el.className = "msg msg-bot";
    el.textContent = text;
    const time = document.createElement("span");
    time.className = "msg-time";
    time.textContent = nowLabel();
    el.appendChild(time);
    windowEl.appendChild(el);
    trimWindow();
    scrollBottom();
  }

  function addCard({ title, subtitle, meta, tag }) {
    const el = document.createElement("div");
    el.className = "msg-card";
    const head = document.createElement("div");
    head.className = "msg-card-head";
    head.textContent = "✓ Termin bestätigt";
    const strong = document.createElement("strong");
    strong.className = "card-title";
    strong.textContent = title;
    const p1 = document.createElement("p");
    p1.textContent = subtitle;
    const p2 = document.createElement("p");
    p2.textContent = meta;
    const badge = document.createElement("span");
    badge.className = "wa-tag";
    badge.textContent = tag;
    el.append(head, strong, p1, p2, badge);
    windowEl.appendChild(el);
    trimWindow();
    scrollBottom();
  }

  function showTyping() {
    hideTyping();
    const el = document.createElement("div");
    el.className = "msg msg-bot";
    el.textContent = "tippt …";
    el.setAttribute("aria-hidden", "true");
    state.typing = el;
    windowEl.appendChild(el);
    scrollBottom();
  }

  function hideTyping() {
    if (state.typing) {
      state.typing.remove();
      state.typing = null;
    }
  }

  function botSequence(steps, chips, withChips) {
    clearTimers();
    hideTyping();
    chipsEl.replaceChildren();
    let offset = 0;
    steps.forEach((text, idx) => {
      schedule(showTyping, offset);
      offset += delay;
      schedule(() => {
        hideTyping();
        addBot(text);
        if (withChips && idx === steps.length - 1) {
          renderChips(chips);
        }
      }, offset);
      offset += 120;
    });
  }

  function renderChips(items) {
    chipsEl.replaceChildren();
    items.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn" + (item.reset ? " chip-reset" : "");
      btn.textContent = item.label;
      btn.addEventListener("click", () => {
        chipsEl.querySelectorAll("button").forEach((b) => { b.disabled = true; });
        item.onSelect();
      });
      chipsEl.appendChild(btn);
    });
  }

  function resetDemo() {
    clearTimers();
    hideTyping();
    windowEl.replaceChildren();
    state.service = null;
    state.hair = null;
    state.slot = null;
    // Erstgruß & Buttons sofort sichtbar – keine Lade-Verzögerung beim Seitenaufruf.
    addBot("Hallo bei Salon Beispiel! 👋 Was darf ich dir buchen?");
    renderChips([
      { label: services.schnitt.label, onSelect: () => pickService("schnitt") },
      { label: services.color.label, onSelect: () => pickService("color") },
      { label: services.bart.label, onSelect: () => pickService("bart") },
    ]);
  }

  function pickService(key) {
    state.service = services[key];
    state.slot = null;
    addUser(state.service.label);
    const svc = state.service;
    if (svc.options.length) {
      botSequence(
        [svc.questions],
        [
          ...svc.options.map((opt) => ({
            label: opt.label,
            onSelect: () => pickHair(opt.id),
          })),
          { label: "↺ Zurück", reset: true, onSelect: resetDemo },
        ],
        true
      );
    } else {
      offerSlots(svc.slots, `Super! Freie Zeiten für ${svc.label} (${svc.duration}):`);
    }
  }

  function pickHair(hairKey) {
    const opt = state.service.options.find((o) => o.id === hairKey);
    state.hair = hairKey;
    addUser(opt ? opt.label : hairKey);
    const rule = state.service.rules[hairKey];
    offerSlots(
      rule.slots,
      `Alles klar – wir planen ${rule.extra} ein. Diese Zeiten sind in studiolution noch frei:`
    );
  }

  function offerSlots(slots, text) {
    botSequence(
      [text],
      [
        ...slots.map((slot) => ({ label: slot, onSelect: () => confirmSlot(slot) })),
        { label: "↺ Neu", reset: true, onSelect: resetDemo },
      ],
      true
    );
  }

  function confirmSlot(slot) {
    state.slot = slot;
    addUser(`${slot} passt!`);
    botSequence(["Einen Moment – ich prüfe den Platz noch kurz live …"], [], false);
    schedule(() => {
      hideTyping();
      const svc = state.service;
      addCard({
        title: svc.label,
        subtitle: `${slot} · ${svc.duration} · ${svc.price}`,
        meta: "Salon Beispiel · Mitarbeiter:in egal",
        tag: "✓ In studiolution eingetragen (Demo)",
      });
      botSequence(
        ["Dein Termin ist notiert. Du bekommst vorher eine Erinnerung hier im Chat."],
        [
          { label: "Termin verschieben", onSelect: offerReschedule },
          { label: "Termin absagen", onSelect: cancelAppointment },
          { label: "↺ Neue Demo", reset: true, onSelect: resetDemo },
        ],
        true
      );
    }, delay * 1.4);
  }

  function offerReschedule() {
    addUser("Ich möchte meinen Termin verschieben.");
    offerSlots(["Do · 11:00", "Do · 16:15", "Fr · 09:00"], "Kein Problem – diese Alternativen sind frei:");
  }

  function cancelAppointment() {
    addUser("Ich muss absagen, bitte.");
    botSequence(
      ["Schade, dass es nicht klappt – dein Termin ist in studiolution freigegeben (Demo). Bis zum nächsten Mal!"],
      [{ label: "↺ Demo neu starten", reset: true, onSelect: resetDemo }],
      true
    );
  }

  resetDemo();
})();
