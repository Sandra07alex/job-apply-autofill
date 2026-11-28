// infopark.js against a fake infopark.in: listing pages, job details, company profiles,
// experience parsing, and the "Find jobs at Infopark" section of the Email companies page.
const assert = require('node:assert');
const path = require('path'); const os = require('os'); const fs = require('fs');
const I = require('../extension/infopark.js');

const listRow = (date, title, company, last, cid, jid) => `<tr>
  <td class="head">${date}</td><td class="head">${title}</td><td class="date">${company}</td>
  <td>${last}</td><td class="btn-sec"><a href="https://infopark.in/company-jobs/details/${cid}/${jid}"><button>Details</button></a></td></tr>`;
const listing = (rows, pages) => `<table class="table"><tbody>${rows.join('')}</tbody></table>
  <ul class="pagination">${pages.map((p) => `<li><a href="https://infopark.in/companies-job?page=${p}">${p}</a></li>`).join('')}</ul>`;
const detail = (company, phone, email, body) => `<div class="carer-box"><div class="logo-con"><img src="x.jpg"><div class="con">
  <h4>${company}</h4><span>${phone}</span><br><span>${email}</span></div></div></div>
  <div class="comp-job-deatiil"><div class="deatil-box"><h4>T</h4>${body.replace(/\n/g, '<br />\n')}</div>
  <div class="contact"><p>Send your resume to <a href="mailto:${email}">${email}</a></p></div></div></section><footer>Email: info@infopark.in Phone: +91-484-2415217</footer>`;
const profile = (company, address, site) => `<div class="con"><h4>${company}</h4><p>${address}</p><p>9876543210</p><p>info@${site}</p>
  <a class="btn-a" href="https://${site}" target="_blank">${site}</a></div></div><a>Job Openings</a><p>We build software.</p><footer></footer>`;

const site = {
  '/companies-job': listing([
    listRow('28-11-2026', 'Senior Hardware Design Engineer', 'Masrap', '15 Dec 2026', 1, 101),
    listRow('28-11-2026', 'Golang Developer', 'NDimensionZ', '30 Dec 2099', 2, 102),
    listRow('28-11-2026', 'Fullstack Engineer (5+ Exp)', 'Art Tech', '30 Dec 2099', 3, 103),
  ], [2]),
  '/companies-job?page=2': listing([
    listRow('27-11-2026', 'Software Development .NET Internship', 'Aabasoft', '21 Dec 2099', 4, 104),
    listRow('27-11-2026', 'DevOps Engineer', 'Emsyne', '30 Dec 2099', 5, 105),
    listRow('27-11-2026', 'Java Developer', 'Aabasoft', '01 Jan 2000', 4, 106),
    listRow('27-11-2026', 'Junior Engineer – BIM Consulting', 'Advenser', '30 Dec 2099', 6, 107),
  ], [2]),
  '/company-jobs/details/2/102': detail('NDimensionZ', '', 'hr@ndimensionz.com', 'Location: Infopark, Kochi\nExperience: 0–1 Year (Freshers can apply)'),
  '/company-jobs/details/3/103': detail('Art Tech', '04842415244', 'art-hr@artech.com', 'Build things.'),
  '/company-jobs/details/4/104': detail('Aabasoft', '+91 484 4172222', 'career@aabasoft.com', 'A 6 month internship program.'),
  '/company-jobs/details/5/105': detail('Emsyne', '0484 6677602', 'jobs@emsyne.com', 'Kubernetes (EKS): Experience with clusters\nWe need 3+ years of hands-on experience'),
  '/company-jobs/details/4/106': detail('Aabasoft', '+91 484 4172222', 'career@aabasoft.com', 'Work on Spring Boot.'),
  '/companies/profile/2': profile('NDimensionZ', 'Phase 1, Infopark, Kochi 682042', 'ndimensionz.com'),
  '/companies/profile/3': profile('Art Tech', 'Infopark Kochi', 'artech.com'),
  '/companies/profile/4': profile('Aabasoft', 'Carnival Infopark, Kochi', 'aabasoft.com'),
  '/companies/profile/5': profile('Emsyne', 'Thapasya, Kochi', 'emsyne.com'),
};

// ---------- Company directory fixtures ----------
const dcard = (name, slug, id, phone, web, mail) => `<div class="compy"><div class="logo"><img src="x.png"></div><h5>${name}</h5>
  <div class="address details"><!-- <div class="mail"><i></i> ${mail || ''}</div> -->
  ${phone ? `<div class="phone"><i class="fa-solid fa-phone"></i> ${phone}</div>` : ''}${web ? `<div class="web"><i></i> ${web}</div>` : ''}</div>
  <div class="btn-sec"><a href="https://infopark.in/jobs/${id}"><button>Job Openings</button></a>
  <a href="https://infopark.in/companies-profile/${slug}"><button>Company Profile</button></a></div></div>`;
const dpage = (cards) => `<div class="company-profile">${cards.join('')}</div>`;
const dprofile = (name, id, address, phone, mail, web, about) => `<div class="carer-box"><div class="logo-con"><img src="x.png" alt="">
  <div class="con"><h4>${name}</h4><span>${address.replace(/, /g, ', <br />\n')}</span><span>${phone || '-'}</span><span>${mail || '-'}</span>
  <span>${web ? `<a class="btn-a" href="${web}" target="_blank">${web}</a>` : '-'}</span></div></div>
  <div class="btn-sec"><a href="https://infopark.in/jobs/${id}"><button>Job Openings</button></a></div></div>
  <div class="comp-detail">${about}</div></div></section><footer>Email: info@infopark.in</footer>`;
const dsite = {
  '/companies/infopark-kochi-phase-1': dpage([dcard('Alpha Soft', 'alpha-soft', 11, '0484 487 8903', 'www.alpha.com', 'hr@alpha.com'),
    dcard('Beta Labs', 'beta-labs', 12, '', '', '')]),
  '/companies/infopark-kochi-phase-1?page=2': dpage([dcard('Gamma AI', 'gamma-ai', 13, '9876543210', 'gamma.ai', '')]),
  '/companies/infopark-kochi-phase-1?page=3': dpage([]),
  '/companies/infopark-thrissur': dpage([dcard('Alpha Soft', 'alpha-soft', 11, '0484 487 8903', 'www.alpha.com', 'hr@alpha.com'),
    dcard('Zeta Apps', 'zeta-apps', 14, '', 'zeta.in', '')]),
  '/companies/0?page=1': JSON.stringify({ all_companies: dpage([dcard('Alpha Soft', 'alpha-soft', 11, '', '', ''), dcard('Omega Systems', 'omega', 15, '', '', '')]), pagination: '' }),
  '/companies/0?page=2': JSON.stringify({ all_companies: dpage([dcard('Beta Labs', 'beta-labs', 12, '', '', '')]), pagination: '' }),
  '/companies/0?page=3': JSON.stringify({ all_companies: '', pagination: '' }),
  '/companies-profile/alpha-soft': dprofile('Alpha Soft Pvt Ltd', 11, 'Tower 1, Infopark Phase II, Kochi - 682303', '', 'careers@alpha.com', 'http://www.alpha.com', 'We build React and Node.js apps for fintech.'),
  '/companies-profile/beta-labs': dprofile('Beta Labs', 12, '-', '0484 2999999', 'info@beta.in', '', 'Data analytics.'),
  '/companies-profile/gamma-ai': dprofile('Gamma AI', 13, 'Carnival Infopark, Kochi', '', '', '', 'Computer vision.'),
  '/companies-profile/zeta-apps': dprofile('Zeta Apps', 14, 'Koratty, Thrissur', '', 'jobs@zeta.in', 'https://zeta.in', 'Flutter apps.'),
  '/companies-profile/omega': dprofile('Omega Systems', 15, 'Ernakulam', '', 'hr@omega.com', '', 'ERP.'),
};
Object.assign(site, dsite);
const fetched = [];
const fakeFetch = async (url) => {
  const u = new URL(url); const key = u.pathname + u.search;
  fetched.push(key);
  const body = site[key];
  return { ok: !!body, status: body ? 200 : 404, text: async () => body };
};

(async () => {
  // ---------- Experience ----------
  const E = I.parseExperience;
  assert.deepStrictEqual(E('Fullstack Engineer (5+ Exp)', ''), { min: 5, max: null, raw: '5+ Exp' });
  assert.deepStrictEqual(E('QA Engineer-3-5 Yrs', ''), { min: 3, max: 5, raw: '3-5 Yrs' });
  assert.strictEqual(E('DevOps', 'Kubernetes: Experience with EKS\n3+ years of hands-on experience').min, 3, 'skips a label without years');
  assert.strictEqual(E('Intern', '6 months experience').min, 0.5);
  assert.strictEqual(E('Dev', 'Experience: ** 1–2 Years').raw, '1–2 Years');
  assert.strictEqual(E('Java Developer', 'Spring Boot'), null);
  assert.strictEqual(I.verdict('DevOps Expert', { min: 0, max: 0, raw: 'Fresher' }, '').level, 'no', 'Expert counts as senior');
  assert.strictEqual(I.verdict('UI/UX Design Intern', null, '').level, 'yes');
  assert.ok(!I.isSoftware('Junior Engineer – BIM Consulting') && !I.isSoftware('Company Secretary') && I.isSoftware('Golang Developer'));
  assert.strictEqual(I.bestEmail(['info@a.com', 'careers@a.com']), 'careers@a.com');
  assert.strictEqual(I.bestEmail(['info@a.com', 'neha.r@a.com']), 'neha.r@a.com');

  // ---------- Whole scan ----------
  const r = await I.scan({ fetch: fakeFetch, delayMs: 0 });
  const by = Object.fromEntries(r.jobs.map((j) => [j.title, j]));
  console.log('== infopark: listed', r.listed, '| software', r.software, '|', r.jobs.map((j) => `${j.title}=${j.level}`).join(', '));
  assert.strictEqual(r.listed, 7);
  assert.deepStrictEqual(Object.keys(by).sort(), ['Golang Developer', 'Java Developer', 'Software Development .NET Internship']);
  assert.strictEqual(by['Golang Developer'].level, 'yes');
  assert.strictEqual(by['Golang Developer'].email, 'hr@ndimensionz.com');
  assert.strictEqual(by['Golang Developer'].website, 'https://ndimensionz.com');
  assert.strictEqual(by['Golang Developer'].location, 'Infopark, Kochi');
  assert.ok(by['Golang Developer'].address.includes('682042'));
  assert.strictEqual(by['Software Development .NET Internship'].level, 'yes');
  assert.strictEqual(by['Software Development .NET Internship'].email, 'career@aabasoft.com', 'careers address beats info@');
  assert.deepStrictEqual(by['Software Development .NET Internship'].phones, ['+914844172222', '9876543210'], 'job phone first, then profile');
  assert.strictEqual(by['Java Developer'].level, 'maybe');
  assert.ok(!r.jobs.some((j) => j.emails.includes('info@infopark.in')), "Infopark's own footer address is ignored");
  assert.strictEqual(r.jobs[r.jobs.length - 1].level, 'maybe', 'entry-level jobs first');
  assert.ok(!fetched.includes('/company-jobs/details/1/101'), 'senior/hardware jobs are not opened');
  assert.strictEqual(fetched.filter((k) => k === '/companies/profile/4').length, 1, 'each company profile read once');

  // ---------- Company directory ----------
  const d = await I.directory({ fetch: fakeFetch, delayMs: 0 });
  const D = Object.fromEntries(d.companies.map((c) => [c.slug, c]));
  console.log('== infopark directory:', d.companies.map((c) => `${c.name} [${c.locations}] ${c.email} ${c.phones} ${c.website}`).join(' | '));
  assert.deepStrictEqual(d.companies.map((c) => c.name), ['Alpha Soft Pvt Ltd', 'Beta Labs', 'Gamma AI', 'Omega Systems', 'Zeta Apps'], 'all companies, A-Z, profile names');
  assert.deepStrictEqual(D['alpha-soft'].locations, ['Kochi Phase 1', 'Thrissur'], 'listed in two places');
  assert.deepStrictEqual(D['alpha-soft'].emails, ['careers@alpha.com', 'hr@alpha.com'], 'profile email, plus the one hidden in the card');
  assert.strictEqual(D['alpha-soft'].email, 'careers@alpha.com');
  assert.deepStrictEqual(D['alpha-soft'].phones, ['04844878903'], 'phone from the card when the profile has none');
  assert.strictEqual(D['alpha-soft'].address, 'Tower 1, Infopark Phase II, Kochi - 682303');
  assert.match(D['alpha-soft'].about, /React and Node\.js/);
  assert.strictEqual(D['alpha-soft'].jobsUrl, 'https://infopark.in/jobs/11');
  assert.strictEqual(D['gamma-ai'].website, 'http://gamma.ai', 'card website gets a scheme');
  assert.strictEqual(D['beta-labs'].address, '', '"-" means no address');
  assert.deepStrictEqual(D['omega'].locations, [], 'only in the all-companies list');
  assert.ok(!d.companies.some((c) => c.emails.includes('info@infopark.in')));
  assert.strictEqual(fetched.filter((k) => k === '/companies-profile/alpha-soft').length, 1, 'each profile read once');

  // ---------- In the extension ----------
  const { chromium } = require('playwright');
  const ext = path.join(__dirname, '..', 'extension');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jaa-ip-'));
  const ctx = await chromium.launchPersistentContext(dir, { channel: 'chromium', headless: true,
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
  try {
    await ctx.route('https://infopark.in/**', (route) => {
      const u = new URL(route.request().url());
      const body = site[u.pathname + u.search];
      return route.fulfill({ status: body ? 200 : 404, contentType: 'text/html', body: body || 'nope' });
    });
    let [sw] = ctx.serviceWorkers();
    if (!sw) sw = await ctx.waitForEvent('serviceworker');
    const id = sw.url().split('/')[2];
    await sw.evaluate(() => chrome.storage.local.set({ outreach: { rows: [] } }));
    const page = await ctx.newPage();
    await page.goto(`chrome-extension://${id}/outreach.html`);
    await page.click('#ipScan');
    await page.waitForFunction(() => /Last scanned/.test(document.getElementById('ipProgress').textContent), null, { timeout: 60000 });
    const titles = await page.$$eval('#ipRows td.t > a', (a) => a.map((x) => x.textContent));
    console.log('== infopark ext:', await page.textContent('#ipProgress'), '| shown:', titles.join(', '));
    assert.deepStrictEqual(titles.sort(), ['Golang Developer', 'Software Development .NET Internship']);

    await page.click('#ipChips button:nth-child(2)'); // Maybe
    assert.strictEqual(await page.$$eval('#ipRows tr', (r) => r.length), 0, 'the only Maybe job is closed, so hidden');
    await page.uncheck('#ipHideClosed');
    assert.strictEqual(await page.$$eval('#ipRows tr.closedrow', (r) => r.length), 1, 'shown greyed out when Hide closed is off');
    await page.click('#ipChips button:nth-child(1)'); // Entry level
    await page.check('#ipAll');
    await page.click('#ipAdd');
    const rows = await sw.evaluate(async () => (await chrome.storage.local.get('outreach')).outreach.rows);
    console.log('== infopark ext: added', rows.map((r) => `${r.company} <${r.email}> ${r.role}`).join(' | '));
    assert.deepStrictEqual(rows.map((r) => r.email).sort(), ['career@aabasoft.com', 'hr@ndimensionz.com']);
    assert.ok(rows.every((r) => r.source === 'Infopark' && r.jobUrl.startsWith('https://infopark.in/')));
    assert.strictEqual(await page.$$eval('#rows tr', (r) => r.length), 2, 'rows appear in the companies table');
    assert.strictEqual(await page.$$eval('#ipRows tr.added', (r) => r.length), 2, 'added jobs are marked');
    assert.ok(await page.isDisabled('#ipAdd'));

    // A second scan marks jobs that weren't there before as NEW.
    site['/companies-job'] = site['/companies-job'].replace('</tbody>',
      listRow('29-11-2026', 'React Developer Intern', 'NDimensionZ', '30 Dec 2099', 2, 108) + '</tbody>');
    site['/company-jobs/details/2/108'] = detail('NDimensionZ', '', 'hr@ndimensionz.com', 'Freshers welcome.');
    await page.click('#ipScan');
    await page.waitForFunction(() => /new since/.test(document.getElementById('ipProgress').textContent), null, { timeout: 60000 });
    const fresh = await page.$$eval('#ipRows tr', (rs) => rs.filter((r) => r.querySelector('.new')).map((r) => r.querySelector('td.t > a').textContent));
    console.log('== infopark ext: second scan NEW:', fresh.join(', '));
    assert.deepStrictEqual(fresh, ['React Developer Intern']);

    // ---------- Phone book page ----------
    const book = await ctx.newPage();
    await book.goto(`chrome-extension://${id}/directory.html`);
    assert.match(await book.textContent('#list'), /No companies yet/);
    await book.click('#update');
    await book.waitForFunction(() => /^Updated/.test(document.getElementById('progress').textContent), null, { timeout: 60000 });
    const names = () => book.$$eval('.card h3', (h) => h.map((x) => x.textContent));
    console.log('== phone book:', await book.textContent('#progress'), '|', (await names()).join(', '));
    assert.strictEqual((await names()).length, 5);
    await book.fill('#q', 'react');
    await book.waitForTimeout(300);
    assert.deepStrictEqual(await names(), ['Alpha Soft Pvt Ltd'], 'search reads the about text');
    assert.strictEqual(await book.textContent('.card mark'), 'React');
    await book.fill('#q', '');
    await book.waitForTimeout(300);
    await book.click('#locs button:has-text("Thrissur")');
    assert.deepStrictEqual(await names(), ['Alpha Soft Pvt Ltd', 'Zeta Apps']);
    await book.click('#locs button:has-text("All")');
    await book.check('#fPhone');
    assert.deepStrictEqual(await names(), ['Alpha Soft Pvt Ltd', 'Beta Labs', 'Gamma AI']);
    await book.uncheck('#fPhone');
    await book.check('#fHiring'); // the job scan above found jobs at company ids 2 and 4 only
    assert.deepStrictEqual(await names(), []);
    await book.uncheck('#fHiring');
    assert.strictEqual(await book.getAttribute('.card a[href^="tel:"]', 'href'), 'tel:04844878903');
    await book.click('.card:has(h3:text("Zeta Apps")) button:has-text("Add to Email companies")');
    await book.waitForSelector('.card:has(h3:text("Zeta Apps")) .tag.inlist');
    const after = await sw.evaluate(async () => (await chrome.storage.local.get('outreach')).outreach.rows.map((r) => `${r.company} <${r.email}>`));
    console.log('== phone book: email list now', after.join(' | '));
    assert.ok(after.includes('Zeta Apps <jobs@zeta.in>'));
    const saved = await sw.evaluate(async () => (await chrome.storage.local.get('infoparkDirectory')).infoparkDirectory.companies.length);
    assert.strictEqual(saved, 5, 'saved for next time');
    console.log('infopark: all checks passed');
  } finally {
    await ctx.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch((e) => { console.error(e); process.exit(1); });
