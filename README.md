# Website of Miraz Ibn Amin

A full stack portfolio. The pages, the living pictures, the forms and the script that saves reviews and messages are all in this folder.

## 1. Where it runs

**The public website** is at https://ohimiraz2-coder.github.io/Miraz/ and comes from the `gh-pages` branch of this repository. Its forms save into a private Google Sheet in your own Google account, and every review shows on the website by itself.

**The server version** is a second way to run the same website, on Cloudflare, with an inbox page and approval before a review shows. It is not in use. To start it:

1. In Cloudflare, open **Workers & Pages**, select **Create application**, then **GitHub**, and pick this repository.
2. Use exactly the name `miraz-ibn-amin` (another name makes the build fail) and the branch `main`. Build command: `npm run build`. Deploy command: `npx wrangler deploy`. Select **Save and Deploy**.
3. In the project, open **Settings**, then **Variables and Secrets**. Add a **secret** named `ADMIN_PASSWORD` with a long password that you use nowhere else. The inbox is at `/inbox`.

**Your own name as the address**, for example mirazibnamin.com, has to be bought from a domain seller and renewed every year. It can then point to either version.

## 2. Reviews and messages

Open the Sheet **Website reviews and messages** in your Google Drive.

* **Reviews**: every review shows on the website at once, numbered in the order of the rows. Each one is short at first and opens with **See more**. The first 15 are listed, and a button shows the rest. Tick **Hide** in a row to take that review off, and untick it to bring it back. On a computer you can drag a row up to move that review up. You can also correct a typing mistake, or add a review by hand in a new row.
* **Messages**: everything sent through the contact form.
* You get an email for every new entry. Press **Reply** to answer the person.

Reviews must have 20 to 200 words and no web links. The reviewer's email is saved in the Sheet and never shown on the website. If Google does not answer, the website shows the reviews it was built with, and the forms prepare an email to you instead.

### Notes for Claude

* The script is `google/Code.gs`. It belongs to the Sheet (Extensions, then Apps Script), can only touch that Sheet and send email, and runs as a web app open to anyone. Its address is `store` in `content/content.json`.
* After changing the script, paste it into the editor and use Deploy, Manage deployments, Edit, New version. That keeps the address. New deployment would change it.
* At every update, copy the shown reviews from the Sheet to `reviews.items` in `content/content.json`. Then they are part of the page itself, for the first second, for search engines and for the Claude page.

## 3. Updates, two or three times a month

Send Claude the new photo, certificate or news and mention this repository. All text lives in one file and all pictures in one folder.

| What | Where |
| --- | --- |
| All words, dates, links and lists | `content/content.json` |
| Certificates, large and small | `public/media/certificates` |
| Photos, large and small | `public/media/photos` |
| Living pictures: the photos that move at the top and on the project cards | `public/media/live`, and the words under `stages` in `content/content.json` |
| CV | `public/miraz-ibn-amin-cv.pdf`, with pages for the preview in `public/media/cv` |

### More notes for Claude

* Claude page to update in place: https://claude.ai/artifact/TUbQe4FNfNHECR7XEFWFXK
* Cut certificates out of phone screenshots before adding them: `python tools/image.py INPUT certificates NAME --crop left,top,right,bottom`
* **Living pictures.** A photo and a map of its depth become a small 3D scene in WebGL: `app/live/engine.js` draws it, `app/live/sets.js` says how each one moves, `tools/live.py` makes the files from a photo (its first lines explain how). They are his own field photos. Never let the wind bend a hand, a stake or a building, and never add anything to a photo that was not there.
* A project card shows a living picture when its `scene` in `content/content.json` is a name from `app/live/sets.js`. The other names are drawings from `app/three`, for projects without a photo. When the last one has a photo, delete that folder and the package `three`.
* Add the certificate to `certificates` in `content/content.json` and put its `id` in the `certificate` field of the matching award, course or conference. Keep lists newest first and change `updated`.
* Never publish passport or ID numbers, home addresses, phone numbers, or the emails of referees. The CV here had these removed.
* Check with `npm run build`. Then update both public copies: `npm run preview:site` and push the contents of `dist/site` to the `gh-pages` branch, and `npm run preview:page` and publish the folder `dist/page` to the Claude page. If the address changes, set `SITE_URL` when building.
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
| 3D | Three.js, model files | His own photos with depth, wind and light in plain WebGL. Three.js for the projects without a photo |
| Motion | Framer Motion | Motion, the new name of Framer Motion |
| Theme | Light and dark, saved in a server cookie | The same |
| Forms | Server action with checks and a hidden robot trap | The same checks and trap, plus reviews and a spam limit |
| Storage | Cloudflare KV | Google Sheet with a small script (Cloudflare KV in the server version) |
| Hosting | Cloudflare | GitHub Pages (Cloudflare in the server version) |

```
app/routes     pages and server actions
app/server     storage, sessions, form handling
app/sections   the parts of the home page and the case studies
app/live       the living pictures
app/three      3D drawings for projects without a photo
content        all text
google         the script that keeps reviews and messages in the Sheet
preview        builds the public website and the Claude page
tools          prepares photos, certificates and living pictures
```
