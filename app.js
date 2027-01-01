// The publishable key is meant to be public: access is restricted by RLS (insert only).
const SUPABASE_URL = "https://wyogvlfioyhjjtuhcesi.supabase.co";
const SUPABASE_KEY = "sb_publishable_gpsBJwoq47i69BYMYtRIPQ_ibYu5JpE";

const form = document.getElementById("rsvp-form");
const extra = document.getElementById("attending-fields");
const thanks = document.getElementById("thanks");
const error = document.getElementById("form-error");
const allergyFields = document.getElementById("allergy-fields");
const allergyPanel = document.getElementById("allergy-panel");
const children = form.elements.children;
const stepButtons = form.querySelectorAll("[data-step]");

const syncStepper = () => {
  const value = Number(children.value);
  stepButtons.forEach((button) => {
    button.disabled = button.dataset.step === "-1" ? value <= 0 : value >= 10;
  });
};

stepButtons.forEach((button) =>
  button.addEventListener("click", () => {
    button.dataset.step === "1" ? children.stepUp() : children.stepDown();
    syncStepper();
  }),
);

const syncFields = () => {
  // visible until the guest explicitly declines
  const attending = form.elements.attending.value !== "false";
  extra.classList.toggle("open", attending);
  children.disabled = !attending;

  const hasAllergies = attending && form.elements.has_allergies.value === "yes";
  allergyPanel.classList.toggle("open", hasAllergies);
  allergyFields.disabled = !hasAllergies;
};

form.addEventListener("change", ({ target }) => {
  error.textContent = "";
  // vegetarian and vegan are mutually exclusive
  if (target.name === "vegan" && target.checked) form.elements.vegetarian.checked = false;
  if (target.name === "vegetarian" && target.checked) form.elements.vegan.checked = false;
  syncFields();
});

const HEART = "M12 21C5 15 1 11.5 1 6.8 1 3.5 3.5 1 6.5 1c2.3 0 4.3 1.3 5.5 3.4C13.2 2.3 15.2 1 17.5 1 20.5 1 23 3.5 23 6.8c0 4.7-4 8.2-11 14.2z";
const BROKEN_HEART =
  "M11 4.4C9.8 2.3 7.8 1 5.5 1 2.5 1 0 3.5 0 6.8c0 4.7 4 8.2 11 14.2l-2-5 3-4-3-3z" +
  "M15 4.4C16.2 2.3 18.2 1 20.5 1 23.5 1 26 3.5 26 6.8c0 4.7-4 8.2-11 14.2l-2-5 3-4-3-3z";

// hearts float up on "yes", broken hearts fall on "no"
const burst = (origin, happy) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { left, top, width, height } = origin.getBoundingClientRect();
  const random = (min, max) => min + Math.random() * (max - min);

  for (let i = 0; i < (happy ? 16 : 10); i++) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const size = random(12, 24);
    path.setAttribute("d", happy ? HEART : BROKEN_HEART);
    svg.setAttribute("viewBox", happy ? "0 0 24 22" : "0 0 26 22");
    svg.setAttribute("width", size);
    svg.setAttribute("height", size);
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("particle");
    if (!happy) svg.classList.add("broken");
    svg.append(path);
    svg.style.left = `${left + width / 2 - size / 2}px`;
    svg.style.top = `${top + height / 2 - size / 2}px`;
    document.body.append(svg);

    const x = random(-90, 90);
    const y = happy ? random(-170, -60) : random(70, 160);
    const spin = random(-50, 50);
    svg.animate(
      [
        { transform: "translate(0, 0) scale(.4)", opacity: 1 },
        { transform: `translate(${x * 0.7}px, ${y * 0.6}px) rotate(${spin / 2}deg) scale(1)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x}px, ${y}px) rotate(${spin}deg) scale(.9)`, opacity: 0 },
      ],
      { duration: random(900, 1500), delay: random(0, 150), easing: "ease-out", fill: "backwards" },
    ).onfinish = () => svg.remove();
  }
};

form.querySelectorAll("[name=attending]").forEach((input) =>
  input.addEventListener("change", () => burst(input, input.value === "true")),
);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  error.textContent = "";

  const data = new FormData(form);
  const attending = data.get("attending") === "true";
  const text = (name) => data.get(name)?.trim() || null;

  const hasAllergies = attending && data.get("has_allergies") === "yes";
  const allergenList = hasAllergies ? data.getAll("allergen_list") : [];
  const otherAllergies = hasAllergies ? text("allergens") : null;
  if (hasAllergies && !allergenList.length && !otherAllergies) {
    error.textContent = "Seleziona almeno un allergene o scrivilo in «Altro».";
    return;
  }

  const button = form.querySelector("button[type=submit]");
  button.disabled = true;

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rsvps`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        full_name: data.get("full_name").trim(),
        attending,
        children: attending ? Number(data.get("children") || 0) : 0,
        vegetarian: attending && data.has("vegetarian"),
        vegan: attending && data.has("vegan"),
        celiac: attending && data.has("celiac"),
        allergen_list: allergenList,
        allergens: otherAllergies,
        notes: text("notes"),
      }),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    // same page, without any trace of the RSVP form
    document.querySelectorAll('a[href="#rsvp"], #rsvp > h2, #rsvp > p').forEach((el) => (el.hidden = true));
    form.hidden = true;
    thanks.hidden = false;
    thanks.scrollIntoView({ block: "center" });
  } catch (err) {
    console.error(err);
    error.textContent = "Invio non riuscito. Riprova tra poco.";
  } finally {
    button.disabled = false;
  }
});

syncStepper();

const WEDDING = new Date("2027-09-10T15:30:00+02:00");

const updateCountdown = () => {
  const hours = Math.max(0, Math.floor((WEDDING - Date.now()) / 3_600_000));
  document.getElementById("days").textContent = Math.floor(hours / 24);
  document.getElementById("hours").textContent = hours % 24;
};
updateCountdown();
setInterval(updateCountdown, 60_000);

const copyButton = document.getElementById("copy-iban");
copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(document.getElementById("iban").textContent.replace(/\s/g, ""));
    copyButton.textContent = "Copiato!";
  } catch {
    copyButton.textContent = "Selezionalo e copialo a mano";
  }
  setTimeout(() => (copyButton.textContent = "Copia IBAN"), 2500);
});

// keep the menu in step with the scroll position
const menu = document.querySelector("nav");
const menuLinks = [...menu.querySelectorAll("a")];
const menuTargets = menuLinks.map((link) => document.querySelector(link.hash));

const syncMenu = () => {
  const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const current = atBottom
    ? menuTargets.at(-1)
    : menuTargets.findLast((section) => section.getBoundingClientRect().top <= innerHeight * 0.4);
  menu.classList.toggle("scrolled", scrollY > 10);
  menuLinks.forEach((link, i) => link.classList.toggle("current", menuTargets[i] === current));
};
addEventListener("scroll", syncMenu, { passive: true });
addEventListener("resize", syncMenu);
syncMenu();

// fetch the maps in the background while the opening card is showing
const loadMaps = () => document.querySelectorAll(".map").forEach((map) => (map.loading = "eager"));
document.readyState === "complete" ? loadMaps() : addEventListener("load", loadMaps);
