// Infopark (Kerala) job board reader: lists jobs from infopark.in/companies-job, keeps
// software roles, reads each job's experience line to decide if it's entry level, and
// collects the company's HR email, phone, website and address.
// Used by the "Find jobs at Infopark" section of outreach.html and by scripts/infopark.js.
(function (root) {
  const BASE = "https://infopark.in";

  // ---------- Reading HTML ----------
  const decode = (s) => String(s || "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"")
    .replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, " ");
  const text = (html) => decode(String(html || "")
    .replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|li|div|h\d)>/gi, "\n").replace(/<[^>]+>/g, " "))
    .replace(/[ \t]+/g, " ").replace(/\n\s*/g, "\n").trim();

  const IGNORE_EMAILS = /@infopark\.in$|example\.com$|\.(png|jpe?g|gif|svg|webp)$/i;
  const findEmails = (s) => [...new Set((String(s).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [])
    .map((e) => e.toLowerCase()))].filter((e) => !IGNORE_EMAILS.test(e));
  const findPhones = (s) => [...new Set((String(s).match(/(?:\+?91[\s-]?)?(?:0?\d{2,4}[\s-]?)?\d{3,5}[\s-]?\d{4,6}/g) || [])
    .map((p) => p.replace(/[^\d+]/g, ""))
    .filter((p) => { const n = p.replace(/\D/g, "").length; return n >= 10 && n <= 13; }))]
    .filter((p) => !/4842415217$/.test(p)); // Infopark's own office number

  // careers@ / hr@ / jobs@ beat info@ when a company lists several.
  function bestEmail(list) {
    const l = list || [];
    return l.find((e) => /^(careers?|hr|jobs?|recruit\w*|talent|hiring|hrd)[._-]?\w*@/i.test(e)) ||
      l.find((e) => !/^(info|contact|admin|sales|support|operations)@/i.test(e)) || l[0] || "";
  }

  // ---------- Classifying jobs ----------
  const SOFTWARE_RE = /software|developer|programmer|engineer|full[\s-]?stack|front[\s-]?end|back[\s-]?end|web|mobile|android|ios|flutter|react|angular|vue|node|python|django|java\b|spring|\.net|dotnet|c#|php|laravel|mern|mean|devops|cloud|qa\b|quality assurance|test(ing|er)?\b|automation|data (analyst|engineer|scien)|machine learning|\bml\b|\bai\b|ui\/?ux|odoo|salesforce|sap\b|wordpress|shopify|golang|rust|kotlin|swift|sql|database|it support|technical support/i;
  const NOT_SOFTWARE_RE = /hardware|civil|mechanical|electrical|structural|\bbim\b|fa[cç]ade|artist|trainer|sales|marketing|accountant|account(s)? executive|\bhr\b|human resource|recruit|secretary|nurse|medical|billing|telecaller|tele[\s-]?sales|business development|\bbde\b|content writer|graphic designer|admin(istrative)? (assistant|executive)|receptionist|customer care|voice process|finance|legal/i;
  const SENIOR_RE = /\b(senior|sr\.?|lead|manager|head|architect|principal|director|vp|chief|staff engineer|team lead|tech lead|expert|specialist)\b/i;
  const JUNIOR_RE = /\b(fresher|freshers|intern|internship|trainee|junior|jr\.?|graduate|entry[\s-]?level|associate)\b/i;
  const NUM_EXP = /\d+(?:\.\d+)?\s*(?:\+|-|–|to)?\s*\d*(?:\.\d+)?\s*(?:years?|yrs?|months?)/i;

  const isSoftware = (title) => SOFTWARE_RE.test(title) && !NOT_SOFTWARE_RE.test(title);

  // { min, max, raw } in years, or null when the job doesn't say.
  // Titles often carry it too: "(5+ Exp)", "3-5 Yrs".
  function parseExperience(title, body) {
    title = String(title || ""); body = String(body || "");
    const fromTitle = (title.match(/(\d+(?:\.\d+)?\s*(?:\+|-|–|to)\s*\d*\s*(?:years?|yrs?|exp\w*)?)/i) || [])[1];
    const labelled = (body.match(/experience\s*(?:required)?\s*[:\-–]\s*([^\n]{1,80})/i) || [])[1];
    const phrase = (body.match(/(\d+(?:\.\d+)?\s*(?:\+|-|–|to)?\s*\d*(?:\.\d+)?\s*(?:years?|yrs?|months?))\s*(?:of\s*)?(?:[\w-]+\s){0,3}(?:experience|exp)/i) || [])[1];
    const useful = (s) => s && (NUM_EXP.test(s) || /fresher/i.test(s));
    const line = [fromTitle, labelled, phrase].find(useful) || (fromTitle && /\d/.test(fromTitle) ? fromTitle : null);
    if (!line) return /\bfreshers?\b/i.test(body) ? { min: 0, max: 0, raw: "Fresher (mentioned)" } : null;
    const raw = line.replace(/^[*\s]+/, "").trim();
    if (/fresher/i.test(raw) && !/\d/.test(raw)) return { min: 0, max: 0, raw };
    const range = raw.match(/(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)/i);
    if (range) return { min: +range[1], max: +range[2], raw };
    const one = raw.match(/(\d+(?:\.\d+)?)/);
    if (one) {
      const n = +one[1];
      const yrs = /month/i.test(raw) && !/year/i.test(raw) ? n / 12 : n; // "6 months" -> 0.5
      return { min: yrs, max: /\+|above|minimum|min\b|at least/i.test(raw) ? null : yrs, raw };
    }
    return { min: null, max: null, raw };
  }

  // level: "yes" (entry level), "maybe" (experience not stated) or "no".
  function verdict(title, exp, body, maxExp = 1) {
    if (SENIOR_RE.test(title)) return { level: "no", why: "Senior title" };
    if (exp && exp.min != null) return exp.min <= maxExp ? { level: "yes", why: exp.raw } : { level: "no", why: `Needs ${exp.raw}` };
    if (JUNIOR_RE.test(title)) return { level: "yes", why: "Intern / junior / fresher title" };
    if (/\bfreshers?\b|\binternship\b|\btrainee\b/i.test(body)) return { level: "yes", why: "Freshers mentioned" };
    return { level: "maybe", why: "Experience not stated" };
  }

  // ---------- Pages ----------
  function parseListing(html) {
    const rows = [];
    const re = /<tr>\s*<td[^>]*>([^<]*)<\/td>\s*<td[^>]*>([^<]*)<\/td>\s*<td[^>]*>([^<]*)<\/td>\s*<td[^>]*>([^<]*)<\/td>[\s\S]*?href="(https:\/\/infopark\.in\/company-jobs\/details\/(\d+)\/(\d+))"/g;
    let m;
    while ((m = re.exec(html))) {
      rows.push({ posted: decode(m[1].trim()), title: decode(m[2].trim()), company: decode(m[3].trim()),
        lastDate: decode(m[4].trim()), url: m[5], companyId: m[6], jobId: m[7] });
    }
    const pages = [...String(html).matchAll(/companies-job\?page=(\d+)/g)].map((x) => +x[1]);
    return { rows, lastPage: pages.length ? Math.max(...pages) : 1 };
  }

  function parseDetail(html) {
    const head = (String(html).match(/<div class="con">([\s\S]*?)<\/div>/) || [])[1] || "";
    const box = (String(html).match(/<div class="comp-job-deatiil">([\s\S]*?)(?:<footer|<\/section>)/) || [])[1] || "";
    const body = text(box);
    return {
      body,
      emails: findEmails(decode(head + " " + box)),
      phones: findPhones(text(head) + "\n" + body),
      location: ((body.match(/location\s*[:\-–]\s*([^\n]+)/i) || [])[1] || "").trim(),
    };
  }

  function parseCompany(html) {
    const block = (String(html).match(/<div class="con">([\s\S]*?)<\/div>\s*<\/div>/) || [])[1] || "";
    const lines = text(block).split("\n").map((s) => s.trim()).filter(Boolean);
    return {
      address: lines.find((l, i) => i > 0 && /kerala|kochi|cochin|ernakulam|thrissur|cherthala|\d{6}/i.test(l)) || "",
      website: (block.match(/href="(https?:\/\/[^"]+)"/) || [])[1] || "",
      emails: findEmails(decode(block)),
      phones: findPhones(text(block)),
      about: text((String(html).match(/Job Openings[\s\S]*?<\/a>([\s\S]*?)<footer/) || [])[1] || "").split("\n").slice(0, 3).join(" ").slice(0, 400),
    };
  }

  // ---------- Whole scan ----------
  // fetch: (url) => Promise<Response>. onProgress({ step, done, total }).
  // Senior titles are skipped before opening the job; "no" jobs are returned only with keepAll.
  async function scan({ fetch: f = root.fetch && root.fetch.bind(root), maxPages = 999, maxExp = 1, keepAll = false,
    delayMs = 500, onProgress = () => {}, shouldStop = () => false } = {}) {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    async function get(url) {
      for (let i = 1; i <= 3; i++) {
        try {
          const res = await f(url);
          if (!res.ok) throw new Error("HTTP " + res.status);
          const html = await res.text();
          if (delayMs) await sleep(delayMs);
          return html;
        } catch (e) {
          if (i === 3) return "";
          await sleep(delayMs * i * 2);
        }
      }
    }

    const first = parseListing(await get(`${BASE}/companies-job`));
    const lastPage = Math.min(first.lastPage, maxPages);
    const listed = [...first.rows];
    for (let p = 2; p <= lastPage && !shouldStop(); p++) {
      onProgress({ step: "pages", done: p, total: lastPage });
      listed.push(...parseListing(await get(`${BASE}/companies-job?page=${p}`)).rows);
    }

    const software = listed.filter((j) => isSoftware(j.title));
    const todo = keepAll ? software : software.filter((j) => !SENIOR_RE.test(j.title));
    const companies = {};
    const jobs = [];
    for (const [i, j] of todo.entries()) {
      if (shouldStop()) break;
      onProgress({ step: "jobs", done: i + 1, total: todo.length });
      const d = parseDetail(await get(j.url));
      const exp = parseExperience(j.title, d.body);
      const v = verdict(j.title, exp, d.body, maxExp);
      if (!keepAll && v.level === "no") continue;
      if (!companies[j.companyId]) {
        companies[j.companyId] = { company: j.company, profileUrl: `${BASE}/companies/profile/${j.companyId}`,
          ...parseCompany(await get(`${BASE}/companies/profile/${j.companyId}`)) };
      }
      const c = companies[j.companyId];
      const emails = [...new Set([...d.emails, ...c.emails])];
      jobs.push({ ...j, level: v.level, why: v.why, experience: exp ? exp.raw : "",
        emails, email: bestEmail(emails), phones: [...new Set([...d.phones, ...c.phones])],
        website: c.website, address: c.address, location: d.location, description: d.body.slice(0, 1500) });
    }
    const rank = { yes: 0, maybe: 1, no: 2 };
    jobs.sort((a, b) => rank[a.level] - rank[b.level]);
    return { jobs, companies, listed: listed.length, software: software.length, scannedAt: new Date().toISOString() };
  }

  const api = { scan, parseListing, parseDetail, parseCompany, parseExperience, verdict, isSoftware, bestEmail, BASE };
  root.Infopark = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
