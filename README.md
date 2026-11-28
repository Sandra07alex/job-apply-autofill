# Job Apply Autofill

A Chrome extension that fills job applications from one saved profile, so you stop retyping the same personal details, education and work experience on every site.

Works on **LinkedIn Easy Apply**, **Workday**, and most other application forms (Greenhouse, Lever, company career pages).

## Why

Applying to jobs means entering identical information dozens of times across different sites. Tedium leads to fewer applications. This extension fills what it can and highlights what it couldn't, and you stay in control: **it never submits anything for you.**

## Features

- **One profile:** personal details, job preferences, multiple education entries and multiple work experience / internship entries
- **Paste your resume** on the profile page to fill it in automatically (parsed locally, nothing uploaded)
- **Saved answers** for screening questions ("former employee of…" → No), reused on every site
- **Learns from you:** answer a field it couldn't, and it saves that answer for next time (with Undo). Consents and open questions are never learned
- **Resume upload:** attaches your saved resume to "Resume / CV" upload boxes
- **Adds blocks:** clicks "Add" until there's an education / experience block for every profile entry
- **Find jobs:** one simple list of matching jobs (fresher-friendly first), filled in within seconds from the public job feeds of ~85 companies hiring in India (Greenhouse, Lever, Ashby, SmartRecruiters, Workday: Swiggy, Paytm, Meesho, Freshworks, Intel, Salesforce…), plus Remotive and, with a free key, Adzuna for many more Indian jobs. Related titles (SDE I, Associate Engineer, React Developer…) are included. Apply, Save for later or Not interested on each job; a Saved tab holds everything you saved, including from LinkedIn, Naukri and Indeed with Alt+Shift+S
- **Save job for later (`Alt+Shift+S`):** on any job page, including LinkedIn, Naukri and Indeed, saves the job (real link, title, company, city) to **Saved jobs** on the Find jobs page and to My applications as "To apply". LinkedIn, Naukri and Indeed listings are never read in the background: their terms forbid it and LinkedIn can restrict accounts that do
- **Application tracker:** every job you fill is logged (company, role, link, date) and marked Applied when you submit. Track interviews, offers and rejections, get "Follow up" reminders after 10 quiet days, and export to CSV
- **Email companies:** write a first email and a follow-up with placeholders ({company}, {role}, {note}…), paste a list of companies and HR emails, and open each one as a ready Gmail draft with your resume attached. You click Send. A built-in email tracker records what you sent and when, flags follow-ups after 7 days without a reply, and tracks Replied / Interview / Offer / Rejected. **Suggest notes** researches each company's website (found from the HR email's domain): its products, services, industries, tech stack, news, Kerala offices and mission, and offers several note ideas that link them to your own experience, with the facts and pages behind them
- **Workday pickers:** opens "Select One" lists and picks from School / Skills search suggestions
- **One click or one shortcut** (`Alt+Shift+F`) to fill the current page
- **Step by step on multi-page forms:** after the first Fill, a bar on the page fills each new step by itself; **Next step** (or `Alt+Shift+N`) clicks the site's Save and Continue for you, warns about empty fields and steps the site rejects, and stops at Review. It never clicks Submit
- **Repeated sections:** fills Experience 1, Experience 2, Education 1 and so on with the right entry
- **Works with React/Angular forms** (e.g. Workday) by firing the input events those frameworks listen for
- **Visual feedback:** green outline = filled, orange dashed = needs you
- **Safe by default:** doesn't overwrite fields that already have text, never ticks consent checkboxes, never touches passwords or file uploads
- **Private:** everything is stored locally in your browser (`chrome.storage.local`); nothing is sent anywhere
- **Backup:** export and import your profile as JSON

## Install (developer mode)

1. Download or clone this repo.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the `extension/` folder.
5. Click the extension icon, choose **Edit my profile**, fill it in, and click **Save profile**.

## Use

1. Open a job application page.
2. Click the extension icon, then **Fill this page** (or press `Alt+Shift+F`).
3. Fix anything outlined in orange, review everything, and submit yourself.

**Multi-step forms (Workday etc.):** after Fill, use the bar at the bottom of the page: check each step, press **Next step**, and the next one fills itself. Submit yourself on the Review page.

**Workday tip:** if your profile has more education or experience entries than the page shows, Fill clicks **Add** for you.

## Project structure

```
extension/
  manifest.json   Chrome extension config (Manifest V3)
  popup.html/js   The toolbar popup (Fill button, overwrite toggle)
  options.html/js The profile editor page
  tracker.html/js The "My applications" tracker page
  findjobs.html/js The "Find jobs" page (job list, companies, search links)
  jobfeed.js      Reads public job feeds and filters jobs by role, location, recency and level
  research.js     Reads a company's site and turns what it finds into personal note ideas
  outreach.html/js The "Email companies" page (template, company list, preview)
  infopark.js     Reads infopark.in: jobs (software roles, experience level) and the company directory
  outreach-infopark.js The "Find jobs at Infopark" section of Email companies (scan, filter, add to list)
  directory.html/js The "Infopark phone book": every company in the park with email, phone, website, address
  gmail.js        Runs on Gmail pages; in a draft opened from "Email companies" it attaches your resume and notices Send
  resume.js       Turns pasted resume text into a profile
  fill.js         The core: reads each form field, decides what it's asking for, fills it
  guide.js        The step-by-step bar for multi-page forms (next step, fills each new step)
  background.js   Keyboard shortcuts; fills each new page of a guided application; Gmail draft lookup
tests/
  fill.test.js    Runs fill.js against mock LinkedIn, Workday and Keka forms in headless Chromium
  resume.test.js  Checks the resume parser on sample resumes
  jobfeed.test.js Checks job filtering with fake feeds
  research.test.js Checks company research on a fake site
  infopark.test.js Checks the Infopark scan on a fake infopark.in, then the page in the real extension
scripts/
  infopark.js     `npm run scrape:infopark`: the same scan from the command line, saved to data/*.csv
                  (`-- --companies` saves the phone book to data/infopark-directory.csv)
  guide.test.js   Walks the step-by-step bar through a mock three-step application
  gmail.test.js   Runs gmail.js against mock Gmail compose windows (each way of attaching)
  extension.test.js Loads the real extension in Chromium: "Open in Gmail" and the step-by-step bar end to end
```

### How `fill.js` works

1. **Describe** each visible field by collecting its label, `aria-label`, placeholder, `name`, Workday `data-automation-id`, and surrounding group label (e.g. "From" around a Month/Year pair).
2. **Classify** that description with ordered regex rules into a profile key (`email`, `school`, `company`, `startYear`, …).
3. **Track sections** in page order: when a key like `company` appears again, that's the next experience entry. Dates attach to whichever section you're currently in.
4. **Fill** using the native value setter plus `input`/`change`/`blur` events so framework-driven forms register the value.

## Run the tests

```bash
npm install
npx playwright install chromium
npm test
```

## Known limitations

- **Resume parsing** is rule-based, so unusual layouts (tables, two columns) may come out partly wrong; always review before saving.
- **Open-ended questions** ("Why do you want to work here?") are left blank.
- **Skill-specific questions** ("Years of experience with Python?") are deliberately left blank rather than guessed.

## Roadmap

- [x] Handle Workday custom dropdowns (open the listbox, pick the matching option)
- [x] Fill the profile by pasting resume text
- [x] Auto-click "Add" for each extra experience / education entry
- [x] Saved answers for common screening questions, reused across sites
- [x] Guided multi-step apply: fill each step, one key to continue, stop at Review
- [x] Job discovery: search links across boards and career sites, save jobs to a "To apply" list
- [ ] Optional AI drafts for open-ended questions using the job description, shown for review before inserting
- [x] Resume upload helper
- [x] Learn answers from fields you fill in yourself
- [x] Application tracker (company, role, date, link) logged on each fill
- [ ] Site-specific rules for Naukri, Instahyre, Greenhouse, Lever

## License

MIT
