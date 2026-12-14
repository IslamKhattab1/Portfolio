# Portfolio site — Islam Khattab (v4)

A static site: four pages, Arabic and English, light and dark, mobile-first. No build step, no dependencies, no external requests (fonts, images and scripts are all local).

## Pages
- `index.html` — hero, stat cards (clients / projects / countries / rating), services, process, client reviews, closing call to action.
- `projects.html` — the five dashboard projects with their images.
- `about.html` — short bio, facts, tools.
- `contact.html` — WhatsApp, email and LinkedIn action cards, plus what to send in a first message.

## v4 changes
- The single stats strip is replaced by four animated stat cards: 290 clients, 415 projects, 13 countries, 5.0 out of 5 (65 reviews). Each card counts up when it scrolls into view and has an icon that reacts on hover.
- Country counts are gone. Only the top five countries appear, as pointer-reactive chips, with one line saying clients are in 13 countries.
- Numbers come from the "Freelancing Profit Report" sheet (My_Services): 290 distinct client names, 415 rows that carry a country, 13 distinct countries. The rating and the 65 reviews come from the Khamsat profile page.
- Contact page now publishes WhatsApp (+20 114 634 9905), islaamkhattab@gmail.com and LinkedIn.
- Visual language aligned to the reference the owner sent: numbers right under the hero, larger display type with tighter leading, centered section headings, more section spacing, calmer motion (fewer particles, slower reveal, no hero fact row duplicating the cards).
- No marketplace links anywhere: `grep -ri "upwork\|khamsat\|mostaql" .` returns nothing.

## Motion
- Reveals and counters use IntersectionObserver; counters animate once when they enter the viewport.
- Pointer motion: stat-card spotlight, country-chip tilt, project-card tilt.
- `prefers-reduced-motion: reduce` turns off reveals, counters, tilt, particles and drifting backgrounds.

## Editing content
- All copy: `assets/js/i18n.js` (every string, both languages).
- Data: `assets/js/data.js` (contact details, countries, reviews, projects).
- Colours and type: CSS custom properties at the top of `assets/css/style.css`.

## Photos
- `assets/img/islam-khattab-hero.webp` / `.jpg` (560×560) — the hero portrait on `index.html`.
- `assets/img/islam-khattab-about.webp` / `.jpg` (400×400) — the smaller portrait on `about.html`.
- Each one is a `<picture>`: WebP first, JPEG fallback. `width`/`height` match the file so the box is reserved before the image paints.
- The frame (teal-to-blue ring, radius, shadow) is the `.portrait` class in `style.css`; the image itself is unchanged, so a new headshot can be dropped in at the same sizes.
- Alt text lives in `i18n.js` as `img.heroAlt` and `img.aboutAlt`, applied through `data-i18n-alt`.
