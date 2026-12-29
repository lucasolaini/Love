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
    children.classList.remove("bump");
    void children.offsetWidth; // restart the animation
    children.classList.add("bump");
    syncStepper();
  }),
);

const syncFields = () => {
  // visible until the guest explicitly declines
  const attending = form.elements.attending.value !== "false";
  extra.hidden = !attending;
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
    form.hidden = true;
    thanks.hidden = false;
  } catch (err) {
    console.error(err);
    error.textContent = "Invio non riuscito. Riprova tra poco.";
  } finally {
    button.disabled = false;
  }
});

document.getElementById("again").addEventListener("click", () => {
  form.reset();
  syncFields();
  syncStepper();
  thanks.hidden = true;
  form.hidden = false;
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
    await navigator.clipboard.writeText(document.getElementById("iban").textContent.trim());
    copyButton.textContent = "Copiato!";
  } catch {
    copyButton.textContent = "Selezionalo e copialo a mano";
  }
  setTimeout(() => (copyButton.textContent = "Copia IBAN"), 2500);
});
