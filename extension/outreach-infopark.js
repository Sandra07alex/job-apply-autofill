// "Find jobs at Infopark" on the Email companies page. Scans infopark.in (see infopark.js),
// shows the jobs in a table, and adds the ones you tick to the companies list (outreach.js:
// data, save, renderAll, el, $, today, selected, filter).
(function () {
  const S = { jobs: [], scannedAt: "", seen: [], listed: 0, software: 0 };
  let level = "yes", picked = new Set(), stop = false, scanning = false;

  const inList = (j) => data.rows.some((r) => r.email.toLowerCase() === (j.chosen || j.email).toLowerCase() && (r.role || "") === j.title);
  const midnight = (d) => { d = new Date(d); d.setHours(0, 0, 0, 0); return d; };
  function daysLeft(j) {
    const d = Date.parse(j.lastDate);
    return isNaN(d) ? null : Math.round((midnight(d) - midnight(Date.now())) / 864e5);
  }
  const closed = (j) => { const n = daysLeft(j); return n != null && n < 0; };

  function shown() {
    return S.jobs.filter((j) => (level === "all" || j.level === level) && j.email &&
      !($("ipHideAdded").checked && inList(j)) && !($("ipHideClosed").checked && closed(j)));
  }

  function chips() {
    const box = $("ipChips");
    box.innerHTML = "";
    const open = S.jobs.filter((j) => !($("ipHideClosed").checked && closed(j)));
    for (const [k, label] of [["yes", "Entry level"], ["maybe", "Maybe"], ["all", "All"]]) {
      const n = k === "all" ? open.length : open.filter((j) => j.level === k).length;
      const b = el("button", { className: "chip" + (level === k ? " on" : "") }, label, el("b", { textContent: n }));
      b.onclick = () => { level = k; draw(); };
      box.append(b);
    }
  }

  function lastDateCell(j) {
    const n = daysLeft(j);
    const td = el("td", {}, el("span", { textContent: j.lastDate, className: n == null ? "" : n < 0 ? "closed" : n <= 3 ? "soon" : "" }));
    if (n != null) td.append(el("span", { className: "small", textContent: n < 0 ? "Closed" : n === 0 ? "Closes today" : n === 1 ? "Closes tomorrow" : `${n} days left` }));
    return td;
  }

  function row(j) {
    const added = inList(j);
    const box = el("input", { type: "checkbox", checked: picked.has(j.jobId), disabled: added });
    box.style.width = "auto";
    box.onchange = () => { box.checked ? picked.add(j.jobId) : picked.delete(j.jobId); count(); };

    const title = el("td", { className: "t" }, el("a", { href: j.url, target: "_blank", textContent: j.title }));
    if (S.seenBefore && !S.seenBefore.includes(j.jobId)) title.append(el("span", { className: "new", textContent: "NEW" }));
    title.append(el("span", { className: "small", textContent: `Posted ${j.posted}${j.location ? " · " + j.location : ""}` }));
    if (j.description) {
      const d = el("details", {}, el("summary", { textContent: "Show description" }), el("div", { className: "ipdesc", textContent: j.description }));
      title.append(d);
    }

    const company = el("td", {}, j.company);
    if (j.website) company.append(el("a", { className: "small", href: j.website, target: "_blank", textContent: j.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") }));
    if (j.address) company.append(el("span", { className: "small", textContent: j.address }));

    const exp = el("td", {}, el("span", { className: "lv lv-" + j.level, textContent: { yes: "Entry level", maybe: "Maybe", no: "Experienced" }[j.level] }),
      el("span", { className: "small", textContent: j.experience || j.why }));

    const mail = el("td");
    if (j.emails.length > 1) {
      const s = el("select", { className: "em", title: "Pick which address to email" });
      for (const e of j.emails) s.append(el("option", { value: e, textContent: e, selected: e === (j.chosen || j.email) }));
      s.onchange = () => { j.chosen = s.value; persist(); draw(); };
      mail.append(s);
    } else mail.append(j.email);
    if (added) mail.append(el("span", { className: "small", textContent: "✓ In your list" }));

    const tr = el("tr", { className: (added ? "added " : "") + (closed(j) ? "closedrow" : "") },
      el("td", {}, box), title, company, exp, mail, el("td", { textContent: j.phones.slice(0, 2).join(", ") }), lastDateCell(j));
    return tr;
  }

  function count() {
    const n = shown().filter((j) => picked.has(j.jobId) && !inList(j)).length;
    $("ipSelCount").textContent = n ? `${n} selected` : "";
    $("ipAdd").disabled = !n;
  }

  function draw() {
    const has = S.jobs.length > 0;
    $("ipChipsRow").hidden = $("ipWrap").hidden = !has;
    if (!has) return;
    chips();
    const list = shown();
    const body = $("ipRows");
    body.innerHTML = "";
    body.append(...list.map(row));
    $("ipEmpty").hidden = list.length > 0;
    const free = list.filter((j) => !inList(j));
    $("ipAll").checked = free.length > 0 && free.every((j) => picked.has(j.jobId));
    count();
  }

  function status() {
    if (scanning || !S.scannedAt) return;
    const when = new Date(S.scannedAt);
    const fresh = S.seenBefore ? S.jobs.filter((j) => !S.seenBefore.includes(j.jobId)).length : 0;
    $("ipProgress").textContent = `Last scanned ${when.toLocaleDateString(undefined, { day: "numeric", month: "short" })} at ${when.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}: ` +
      `${S.listed} jobs listed, ${S.software} software, ${S.jobs.filter((j) => j.level === "yes").length} entry level` +
      (S.seenBefore && fresh ? `, ${fresh} new since the scan before.` : ".");
  }

  const persist = () => chrome.storage.local.set({ infopark: S });

  $("ipScan").onclick = async () => {
    scanning = true; stop = false;
    $("ipScan").disabled = true; $("ipStop").hidden = false;
    $("ipProgress").textContent = "Reading the job list…";
    try {
      const res = await Infopark.scan({
        delayMs: 400,
        shouldStop: () => stop,
        onProgress: ({ step, done, total }) => {
          $("ipProgress").textContent = step === "pages" ? `Reading the job list: page ${done} of ${total}…` : `Checking software jobs: ${done} of ${total}…`;
        },
      });
      // Keep the address you picked for jobs seen before.
      const chosen = Object.fromEntries(S.jobs.filter((j) => j.chosen).map((j) => [j.jobId, j.chosen]));
      const before = [...new Set([...(S.seen || []), ...S.jobs.map((j) => j.jobId)])];
      Object.assign(S, { jobs: res.jobs.map((j) => ({ ...j, chosen: chosen[j.jobId] })), scannedAt: res.scannedAt,
        listed: res.listed, software: res.software, seenBefore: before.length ? before : null, seen: before });
      if (!res.jobs.length) $("ipProgress").textContent = "No jobs found. Is infopark.in reachable?";
      persist();
    } catch (e) {
      $("ipProgress").textContent = "Scan failed: " + e.message;
    }
    scanning = false;
    $("ipScan").disabled = false; $("ipStop").hidden = true;
    level = "yes"; picked = new Set();
    status(); draw();
  };
  $("ipStop").onclick = () => { stop = true; $("ipProgress").textContent = "Stopping…"; };

  $("ipAll").onchange = () => {
    for (const j of shown()) if (!inList(j)) $("ipAll").checked ? picked.add(j.jobId) : picked.delete(j.jobId);
    draw();
  };
  $("ipHideAdded").onchange = draw;
  $("ipHideClosed").onchange = draw;

  $("ipAdd").onclick = () => {
    let added = 0;
    for (const j of S.jobs) {
      if (!picked.has(j.jobId) || inList(j)) continue;
      data.rows.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), hrName: "", note: "",
        status: "new", sentOn: "", followedOn: "", followUps: 0, history: [], added: today(),
        company: j.company, email: j.chosen || j.email, role: j.title, jobUrl: j.url, source: "Infopark" });
      added++;
    }
    picked = new Set();
    save();
    if (!selected && data.rows.length) selected = data.rows[0].id;
    filter = "all";
    renderAll();
    draw();
    $("addMsg").textContent = `Added ${added} from Infopark. Check each email below before sending.`;
    $("rows").scrollIntoView({ behavior: "smooth", block: "center" });
  };

  // Rows removed from the companies list become selectable again.
  chrome.storage.onChanged.addListener((changes, area) => { if (area === "local" && changes.outreach) setTimeout(draw, 0); });

  chrome.storage.local.get("infopark", ({ infopark }) => {
    if (infopark) Object.assign(S, infopark);
    status();
    draw();
  });
})();
