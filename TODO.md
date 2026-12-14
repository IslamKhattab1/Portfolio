# TODO — what waits on your answer

Everything here is either waiting for a fact from you, or deliberately left out of this pass.
Nothing in this file is invented; where a number or a sentence is missing, the slot is empty and hidden.

## 1. Case-study text (phase 3)

The template is built and wired. Each of the five projects has three slots in Arabic and English.
An empty slot renders nothing at all — no heading, no placeholder — and appears on its own once filled.

Fill these fifteen keys in `assets/js/i18n.js` (both `ar` and `en`), then the page updates itself:

| Project | Problem before the dashboard | What I built | What changed after |
| --- | --- | --- | --- |
| Financial & collections | `case.fc.problem` | `case.fc.built` | `case.fc.result` |
| Sales performance | `case.sp.problem` | `case.sp.built` | `case.sp.result` |
| Project risk register | `case.pr.problem` | `case.pr.built` | `case.pr.result` |
| Real estate sales & collection | `case.res.problem` | `case.res.built` | `case.res.result` |
| Real estate occupancy | `case.ro.problem` | `case.ro.built` | `case.ro.result` |

The three field headings already exist as `p.problem`, `p.built`, `p.result`.

## 2. Errors inside the dashboard images (phase 1-2)

I did not touch the images. Fix these in Excel, then re-export the screenshots and I will swap them in:

- **Collections:** the average shown is 41.52M and the "minimum" is 50.31M. They are swapped
  (lowest month 41.52; average 603.76 ÷ 12 = 50.31).
- **Collections:** 57.68% does not equal 603.76 ÷ 1.23B (about 49%). Fix the figure or state the definition on the dashboard.
- **Risk:** total is 14, while "by date" sums to 13 and "response strategy" sums to 13.
- **Sales:** typos — `Consaltant`, `Paonds`, `Advertisments`, `Mohmed`.
- **Occupancy:** typos — `LEASSED`, `Indviduals`.
- **Real estate sales:** `(blank)` appears in the slicers, and "بدون" sits inside the broker ranking.

## 3. Deferred by you (phase 4)

- Power BI dashboards section, Looker Studio section, and the HR project page: deferred. Nothing added, no "coming soon" block.
- "Before / after" for data cleaning with a sample file: waiting for the sample file.
- Downloadable sample Excel file and the 60-second dashboard video: the slots exist, the files do not. Send them and I will wire them in.
- Excel training service: not added. Say the word and it becomes a sixth service.
- Analytics (GoatCounter or similar, cookieless) with WhatsApp and email click tracking: not installed. Needs your go-ahead, and an account name if GoatCounter.

## 4. What shipped in this branch (for reference, nothing needed from you)

- `/en/index.html`, `/en/services.html`, `/en/projects.html`, `/en/about.html`, `/en/contact.html`: real HTML in English, LTR, their own titles and descriptions. The EN button on the Arabic pages is now a link to these pages, not a JavaScript switch.
- `hreflang` ar / en / x-default on every page, both directions, and in `sitemap.xml`.
- Share image 1200x630 at `assets/img/og-share.jpg`, used for Open Graph and Twitter on all ten pages, with Open Graph added to the contact page.
- `404.html`, and the sitemap now lists both languages.
- One `<title>` per page, shared by the HTML and by `TITLES` in `app.js`.
- Asset URLs moved to `?v=5`.

## 6. Waiting on you for a decision

- Publish or keep the branch: nothing is on `main` except the two factual corrections (years and review count). Everything else sits on `site-review-pass`.

## 5. Facts I still do not have

- A client quote you would want on the home page above the rest (the ten existing ones are used as-is, Arabic untouched).
- Whether the WhatsApp number for the header button is the same one on the contact page (+20 114 634 9905). It is the number already published there, so I used it.

## 7. Decisions he made (14 December)

- Published: the review branch is live on main.
- Analytics: GoatCounter enabled, cookieless, no cookie banner. Counts visits per page plus clicks on WhatsApp, email and LinkedIn.
- Excel training service: declined. It stays out of the site.
