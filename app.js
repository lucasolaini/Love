// The publishable key is meant to be public: access is restricted by RLS (insert only).
const SUPABASE_URL = "https://wyogvlfioyhjjtuhcesi.supabase.co";
const SUPABASE_KEY = "sb_publishable_gpsBJwoq47i69BYMYtRIPQ_ibYu5JpE";

const form = document.getElementById("rsvp-form");
const extra = document.getElementById("attending-fields");
const thanks = document.getElementById("thanks");
const error = document.getElementById("form-error");

const syncFields = () => {
  const attending = form.elements.attending.value === "true";
  extra.hidden = !attending;
  form.elements.menu.required = attending;
};

form.addEventListener("change", syncFields);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  error.textContent = "";

  const data = new FormData(form);
  const attending = data.get("attending") === "true";
  const text = (name) => data.get(name).trim() || null;

  const button = form.querySelector("button[type=submit]");
  button.disabled = true;

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rsvps`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        full_name: data.get("full_name").trim(),
        attending,
        menu: attending ? data.get("menu") : null,
        allergens: attending ? text("allergens") : null,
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
  thanks.hidden = true;
  form.hidden = false;
});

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
