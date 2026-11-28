// Infopark phone book: every company in the park with email, phone, website, address and
// what they do. Search, filter by location, jump A–Z, copy or click to call/mail, add a
// company to "Email companies", or download the list as CSV.
const $ = (id) => document.getElementById(id);
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  Object.assign(e, props);
  e.append(...kids.filter((k) => k != null));
  return e;
}

let book = { companies: [], scannedAt: "" };
let hiring = {};          // companyId -> number of software jobs in the last job scan
let outreachRows = [];    // to mark companies already in Email companies
let loc = "All", stop = false;

const letterOf = (name) => { const c = (name || "#").trim()[0].toUpperCase(); return /[A-Z]/.test(c) ? c : "#"; };
const shortSite = (u) => String(u || "").replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
const inList = (c) => c.emails.some((e) => outreachRows.some((r) => r.email.toLowerCase() === e));
const telHref = (p) => "tel:" + (p.startsWith("+") ? p : p.length === 10 && !p.startsWith("0") ? "+91" + p : p);
const prettyPhone = (p) => {
  const d = p.replace(/^\+?91(?=\d{10}$)/, "");
  if (/^[6-9]\d{9}$/.test(d)) return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  if (/^0484\d{7}$/.test(d)) return `0484 ${d.slice(4, 7)} ${d.slice(7)}`;
  return p;
};

// Highlight the search words in a piece of text.
function hl(textValue, words) {
  const s = String(textValue || "");
  if (!words.length) return document.createTextNode(s);
  const re = new RegExp("(" + words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
  const frag = document.createDocumentFragment();
  s.split(re).forEach((part, i) => frag.append(i % 2 ? el("mark", { textContent: part }) : part));
  return frag;
}

function copyBtn(value) {
  const b = el("button", { className: "cp", textContent: "copy", title: "Copy" });
  b.onclick = async () => { await navigator.clipboard.writeText(value); b.textContent = "copied ✓"; setTimeout(() => (b.textContent = "copy"), 1200); };
  return b;
}

function matches(c, words) {
  if (loc !== "All" && !c.locations.includes(loc)) return false;
  if ($("fEmail").checked && !c.emails.length) return false;
  if ($("fPhone").checked && !c.phones.length) return false;
  if ($("fHiring").checked && !hiring[c.companyId]) return false;
  if (!words.length) return true;
  const hay = [c.name, c.emails.join(" "), c.phones.join(" "), c.website, c.address, c.about, c.locations.join(" ")].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

function card(c, words) {
  const tags = el("div", { className: "tags" });
  for (const l of c.locations) tags.append(el("span", { className: "tag", textContent: l }));
  if (hiring[c.companyId]) tags.append(el("a", { className: "tag hire", href: c.jobsUrl, target: "_blank",
    textContent: `Hiring: ${hiring[c.companyId]} software job${hiring[c.companyId] > 1 ? "s" : ""}` }));
  const added = inList(c);
  if (added) tags.append(el("span", { className: "tag inlist", textContent: "In Email companies" }));

  const line = (icon, content) => el("div", { className: "line" }, el("span", { className: "k", textContent: icon }), el("span", { className: "v" }, ...[].concat(content)));
  const none = (t) => el("span", { className: "none", textContent: t });

  const mails = c.emails.length ? c.emails.flatMap((e, i) => [i ? " · " : null, el("a", { href: "mailto:" + e }, hl(e, words)), copyBtn(e)]).filter(Boolean) : [none("No email listed")];
  const phones = c.phones.length ? c.phones.flatMap((p, i) => [i ? " · " : null, el("a", { href: telHref(p), textContent: prettyPhone(p) }), copyBtn(p)]).filter(Boolean) : [none("No phone listed")];
  const site = c.website ? [el("a", { href: c.website, target: "_blank" }, hl(shortSite(c.website), words))] : [none("No website listed")];

  const box = el("div", { className: "card" }, el("h3", {}, hl(c.name, words)), tags,
    line("✉", mails), line("☎", phones), line("🌐", site));
  if (c.address) box.append(line("📍", [hl(c.address, words)]));
  if (c.about) {
    const about = el("div", { className: "about" }, hl(c.about, words));
    box.append(about);
    if (c.about.length > 180) {
      const more = el("button", { className: "more", textContent: "More" });
      more.onclick = () => { about.classList.toggle("open"); more.textContent = about.classList.contains("open") ? "Less" : "More"; };
      box.append(more);
    }
  }

  const acts = el("div", { className: "acts" });
  if (c.email) {
    const add = el("button", { textContent: added ? "✓ In Email companies" : "Add to Email companies", disabled: added });
    add.onclick = () => addToOutreach(c);
    acts.append(add);
  }
  acts.append(el("a", { href: c.profileUrl, target: "_blank", textContent: "Infopark profile" }));
  if (c.jobsUrl) acts.append(el("a", { href: c.jobsUrl, target: "_blank", textContent: "Job openings" }));
  box.append(acts);
  return box;
}

function draw() {
  const words = $("q").value.toLowerCase().split(/\s+/).filter(Boolean);
  const all = book.companies;

  // Location chips with counts.
  const locs = $("locs");
  locs.innerHTML = "";
  for (const l of ["All", ...Infopark.LOCATIONS.map((x) => x[1])]) {
    const n = l === "All" ? all.length : all.filter((c) => c.locations.includes(l)).length;
    if (!n && l !== "All") continue;
    const b = el("button", { className: "chip" + (loc === l ? " on" : "") }, l, el("b", { textContent: n }));
    b.onclick = () => { loc = l; draw(); };
    locs.append(b);
  }

  const shown = all.filter((c) => matches(c, words));
  $("count").textContent = all.length ? `Showing ${shown.length} of ${all.length}` : "";

  const list = $("list");
  list.innerHTML = "";
  if (!all.length) {
    list.append(el("div", { className: "empty", textContent: "No companies yet. Click “Update from Infopark” — it reads every company's profile (about 5 minutes)." }));
  } else if (!shown.length) {
    list.append(el("div", { className: "empty", textContent: "No companies match. Try fewer words or another location." }));
  }

  // Grouped A–Z.
  const groups = new Map();
  for (const c of shown) {
    const L = letterOf(c.name);
    if (!groups.has(L)) groups.set(L, []);
    groups.get(L).push(c);
  }
  for (const [L, cs] of groups) {
    list.append(el("div", { className: "letter", id: "L-" + L, textContent: L }), el("div", { className: "grid" }, ...cs.map((c) => card(c, words))));
  }

  const az = $("az");
  az.innerHTML = "";
  for (const L of ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]) {
    const b = el("button", { textContent: L, disabled: !groups.has(L) });
    b.onclick = () => $("L-" + L).scrollIntoView({ behavior: "smooth" });
    az.append(b);
  }
}

function status() {
  if (!book.scannedAt) { $("progress").textContent = ""; return; }
  const c = book.companies, d = new Date(book.scannedAt);
  $("progress").textContent = `Updated ${d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}: ${c.length} companies, ` +
    `${c.filter((x) => x.emails.length).length} with email, ${c.filter((x) => x.phones.length).length} with phone, ${c.filter((x) => x.website).length} with website.`;
}

async function addToOutreach(c) {
  const { outreach } = await chrome.storage.local.get("outreach");
  const data = outreach || { rows: [] };
  data.rows = data.rows || [];
  if (data.rows.some((r) => r.email.toLowerCase() === c.email.toLowerCase())) return;
  const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  data.rows.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), hrName: "", note: "",
    status: "new", sentOn: "", followedOn: "", followUps: 0, history: [], added: d.toISOString().slice(0, 10),
    company: c.name, email: c.email, role: "", source: "Infopark directory" });
  await chrome.storage.local.set({ outreach: data });
}

function csvDownload() {
  const words = $("q").value.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = book.companies.filter((c) => matches(c, words));
  const cell = (v) => { const s = Array.isArray(v) ? v.join("; ") : String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const cols = [["Company", "name"], ["Email", "emails"], ["Phone", "phones"], ["Website", "website"], ["Location", "locations"], ["Address", "address"], ["About", "about"], ["Infopark profile", "profileUrl"]];
  const csv = "﻿" + [cols.map((c) => c[0]).join(","), ...rows.map((r) => cols.map((c) => cell(r[c[1]])).join(","))].join("\n");
  const a = el("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: `infopark-phone-book-${new Date().toISOString().slice(0, 10)}.csv` });
  document.body.append(a); a.click(); a.remove();
}

$("update").onclick = async () => {
  stop = false;
  $("update").disabled = true; $("stop").hidden = false;
  try {
    const res = await Infopark.directory({
      delayMs: 300, shouldStop: () => stop,
      onProgress: ({ step, label, done, total }) => {
        $("progress").textContent = step === "list" ? `Listing companies: ${label}, page ${done} (${total} found)…` : `Reading company profiles: ${done} of ${total}…`;
      },
    });
    if (res.complete && res.companies.length) {
      book = res;
      await chrome.storage.local.set({ infoparkDirectory: book });
      status();
    } else {
      $("progress").textContent = stop ? "Stopped. Kept the previous list." : "Couldn't read infopark.in. Kept the previous list.";
    }
  } catch (e) {
    $("progress").textContent = "Update failed: " + e.message;
  }
  $("update").disabled = false; $("stop").hidden = true;
  draw();
};
$("stop").onclick = () => { stop = true; $("progress").textContent = "Stopping…"; };
$("csv").onclick = csvDownload;
let t;
$("q").oninput = () => { clearTimeout(t); t = setTimeout(draw, 150); };
for (const id of ["fEmail", "fPhone", "fHiring"]) $(id).onchange = draw;

function loadSide(s) {
  hiring = {};
  for (const j of (s.infopark && s.infopark.jobs) || []) hiring[j.companyId] = (hiring[j.companyId] || 0) + 1;
  outreachRows = (s.outreach && s.outreach.rows) || [];
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !(changes.outreach || changes.infopark)) return;
  chrome.storage.local.get(["infopark", "outreach"], (s) => { loadSide(s); draw(); });
});

chrome.storage.local.get(["infoparkDirectory", "infopark", "outreach"], (s) => {
  if (s.infoparkDirectory) book = s.infoparkDirectory;
  loadSide(s);
  status();
  draw();
  $("q").focus();
});
