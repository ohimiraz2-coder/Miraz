# Website of Miraz Ibn Amin

A full stack portfolio. The pages, the 3D scenes, the contact form, the reviews and your private inbox are all in this folder.

## 1. Where it runs

**The public website** is at https://ohimiraz2-coder.github.io/Miraz/ and comes from the `gh-pages` branch of this repository. It needs no server, so its forms prepare an email to you.

**The server version** saves messages and reviews in your private inbox. It runs on Cloudflare, free of charge:

1. In Cloudflare, open **Workers & Pages**, select **Create application**, then **GitHub**, and pick this repository.
2. Use exactly the name `miraz-ibn-amin` (another name makes the build fail) and the branch `main`. Build command: `npm run build`. Deploy command: `npx wrangler deploy`. Select **Save and Deploy**.
3. The site opens at `miraz-ibn-amin.<your Cloudflare name>.workers.dev`. The storage is created by itself, and every change on `main` goes live by itself.
4. In the project, open **Settings**, then **Variables and Secrets**. Add a **secret** named `ADMIN_PASSWORD` with a long password that you use nowhere else.

From a computer with Node.js 22.22 or newer: `npm install`, `npx wrangler login`, `npm run deploy`, `npx wrangler secret put ADMIN_PASSWORD`.

**Your own name as the address**, for example mirazibnamin.com, has to be bought from a domain seller and renewed every year. It can then point to either version.

## 2. Your inbox

This is part of the server version. Open `/inbox` on that site and enter your password.

* **Reviews waiting for you**: read them, then choose **Show on the website** or **Delete**. Nothing appears without your approval. Reviews must have 20 to 200 words.
* **Messages**: everything sent through the contact form, with a reply button.

A change can take up to a minute to appear. To get an email for every new entry, create a free key at resend.com with your own email address and add it as a secret named `RESEND_API_KEY`.

## 3. Updates, two or three times a month

Send Claude the new photo, certificate or news and mention this repository. All text lives in one file and all pictures in one folder.

| What | Where |
| --- | --- |
| All words, dates, links and lists | `content/content.json` |
| Certificates, large and small | `public/media/certificates` |
| Photos, large and small | `public/media/photos` |
| CV | `public/miraz-ibn-amin-cv.pdf`, with pages for the preview in `public/media/cv` |

### Notes for Claude

* Claude page to update in place: https://claude.ai/artifact/TUbQe4FNfNHECR7XEFWFXK
* Cut certificates out of phone screenshots before adding them: `python tools/image.py INPUT certificates NAME --crop left,top,right,bottom`
* Add the certificate to `certificates` in `content/content.json` and put its `id` in the `certificate` field of the matching award, course or conference. Keep lists newest first and change `updated`.
* Never publish passport or ID numbers, home addresses, or the phone numbers and emails of referees. The CV here had these removed.
* Check with `npm run build`. Then update both public copies: `npm run preview:site` and push the contents of `dist/site` to the `gh-pages` branch, and `npm run preview:page` and publish the folder `dist/page` to the Claude page. If the address changes, set `SITE_URL` when building.
* Reviews approved on the server show by themselves. For the versions without a server, add them to `reviews.items` as `{ "name", "relation", "work", "review" }`.
* Write plain sentences without dashes.

## 4. The visitor number

The bottom of every page shows how many visitors have come since 26 December 2026. This link goes straight to it: https://ohimiraz2-coder.github.io/Miraz/#visitors

* Every phone or computer is counted once for each browser, so a refresh adds nothing. Search engines are not counted.
* The number is kept by Abacus (abacus.jasoncameron.dev), a free counting service that needs no account. It receives no name, email or cookie.
* If the service does not answer, the number is not shown and the rest of the page works as usual. Whoever came in that time is counted on the next visit.
* Notes for Claude: the settings are under `visitors` in `content/content.json` and the code is `app/lib/visitors.js`. At every update, read the number and write it in the commit message. If the service ever stops for good, connect another one and put the last known number in `before`, so the count goes on from there.

## 5. How it is built

The architecture follows the open source portfolio hamishw.com by Hamish Williams (MIT license). The design, the scenes and the code here were written for this site.

| Part | hamishw.com | This site |
| --- | --- | --- |
| Languages | JavaScript with JSX, CSS, GLSL | JavaScript with JSX, CSS, GLSL |
| Framework | React with Remix 2 | React with React Router 8, the successor of Remix |
| 3D | Three.js, model files | Three.js, every plant and grain drawn in code |
| Motion | Framer Motion | Motion, the new name of Framer Motion |
| Theme | Light and dark, saved in a server cookie | The same |
| Forms | Server action with checks and a hidden robot trap | The same, plus reviews, an inbox and a spam limit |
| Storage | Cloudflare KV | Cloudflare KV |
| Hosting | Cloudflare | Cloudflare |

```
app/routes     pages and server actions
app/server     storage, sessions, form handling
app/sections   the parts of the home page and the case studies
app/three      the 3D scenes
content        all text
preview        builds the same pages without a server
```
