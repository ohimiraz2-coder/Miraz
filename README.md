# Website of Miraz Ibn Amin

A full stack portfolio. The pages, the living pictures, the forms and the script that saves reviews and messages are all in this folder.

## 1. Where it runs

**The public website** is at https://mirazibnamin.vercel.app. Vercel builds it from the `main` branch of this repository by itself after every change. Your free Vercel account opens with **Continue with GitHub** (ohimiraz2-coder), and the project there is called `mirazibnamin`. The forms save into a private Google Sheet in your own Google account, and every review shows on the website by itself.

**The first address**, https://ohimiraz2-coder.github.io/Miraz/, still works for everyone who has that link. It is a copy in the `gh-pages` branch with the same reviews and the same visitor number, and it names the Vercel address as the main one.

**The server version** is a second way to run the same website, on Cloudflare, with an inbox page and approval before a review shows. It is not in use. To start it:

1. In Cloudflare, open **Workers & Pages**, select **Create application**, then **GitHub**, and pick this repository.
2. Use exactly the name `miraz-ibn-amin` (another name makes the build fail) and the branch `main`. Build command: `npm run build`. Deploy command: `npx wrangler deploy`. Select **Save and Deploy**.
3. In the project, open **Settings**, then **Variables and Secrets**. Add a **secret** named `ADMIN_PASSWORD` with a long password that you use nowhere else. The inbox is at `/inbox`.

**Your own name as the address**, for example mirazibnamin.com, has to be bought from a domain seller and renewed every year. It is then added in the Vercel project under Settings, Domains.

### The pages

| Page | What it shows |
| --- | --- |
| `/` | Who you are, six projects, the breeding game, awards, photos, a few lines about you, reviews and the contact form |
| `/cv/` | Your whole record: study, papers, conferences, awards, experience, skills, training, workshops and all certificates |
| `/work/solar-pumps/` and five more | One page for each project, with its own address, its own title in Google and its own picture when somebody shares the link |

Old links such as `/#solar-pumps` or `/#certificates` still work. They lead to the new pages.

### What visitors can do

* **Your links come first.** LinkedIn, ORCID, email, CV and Share stand under the title. They are `person.links` in `content/content.json`.
* **Meet me in 30 seconds**: tap the round photo for six full screen cards. The words and pictures are `quick` in `content/content.json`. `{papers}` counts the projects whose status begins with "Under review".
* **Breed your own barley**: a game with three real barley genes. A farmer asks for a plant, the visitor picks two parents out of six lines, crosses them, and keeps the best plant season after season until the line breeds true. The large button always goes on: what the visitor has not chosen, it chooses. A DNA test shows what is hidden in every plant. Then the line gets a name, and its picture can be saved or shared. It shows no data from the trial.
* **Ask for a copy** stands at every paper. It opens the contact form with the title already written. Nothing is sent by itself: you get the message and decide.
* **A field of visitors** at the bottom, with one barley plant for each visitor. Whoever bred a line in the game finds it there, with its name.
* **Save my contact** puts your name, photo, email and links into the visitor's phone. It has no phone number.
* **On a phone** the menu is at the bottom, projects are swiped, and the photo follows the phone when it is tilted.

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
| Living pictures: the photos and models that move at the top and on the project cards | `public/media/live`, and the words under `stages` in `content/content.json` |
| Pictures that show when a link is shared | `public/og.jpg` for the first page, `public/og` for the projects |
| CV | `public/miraz-ibn-amin-cv.pdf`, with pages for the preview in `public/media/cv` |
| Barley plants of the game and of the visitor field | `public/media/plants` |

### More notes for Claude

* Claude page to update in place: https://claude.ai/artifact/TUbQe4FNfNHECR7XEFWFXK
* Cut certificates out of phone screenshots before adding them: `python tools/image.py INPUT certificates NAME --crop left,top,right,bottom`
* **Living pictures.** A photo and a map of its depth become a small 3D scene in WebGL: `app/live/engine.js` draws it, `app/live/sets.js` says how each one moves, `tools/live.py` makes the files from a photo (its first lines explain how). They are his own field photos. Never let the wind bend a hand, a stake or a building, and never add anything to a photo that was not there.
* **Scale models.** A project without a photo shows a model made in Blender: white for everything that is built, colour only for what lives, flows or shines. `tools/models/render.py` draws them and `tools/models/finish.py` makes the files for the website. Their first lines explain how. They are pictures of an idea and show no data. When such a project gets a real photo, use the photo.
* Every project has a `scene` in `content/content.json`. It is a name from `app/live/sets.js`. A new project also needs `alt` (what the picture shows), and `paper` with its kind, state and venue if there is one. Make its sharing picture, 1200 by 630, in `public/og`.
* **The game.** The rules are in `app/lib/barley.js` and the page is `app/sections/game.jsx`. Vrs1 on chromosome 2H (two rows are dominant over six), Blp1 on 1H (the black husk is dominant over gold) and sdw1 on 3H (tall is dominant over short) are passed on independently of each other. Sources: [Komatsuda and others 2007](https://pmc.ncbi.nlm.nih.gov/articles/PMC1783110), [Jia and others 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5557779), [Kuczyńska and others 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3825292).
* Add the certificate to `certificates` in `content/content.json` and put its `id` in the `certificate` field of the matching award, course or conference. Keep lists newest first and change `updated`.
* Never publish passport or ID numbers, home addresses, phone numbers, or the emails of referees. The CV here had these removed.
* Check with `npm run preview:site`, then push `main`. Vercel publishes it in about a minute.
* Update the two copies as well. For the first address, push the contents of `dist/site` to the `gh-pages` branch and keep the file `vercel.json` there, which tells Vercel to leave that branch alone. For the Claude page, run `npm run preview:page` and publish the folder `dist/page`.
* If the main address changes, change it in `preview/build.mjs` and in `person.site` in `content/content.json`.
* Files in `public/media` stay in the memory of a visitor's browser for a day. Give a changed picture a new file name.
* Coauthors are not named on the website. Ask Miraz before adding a name.
* **Keep it fast on phones.** The first screen needs about 110 KB, and nothing heavier may be added to it. Every picture exists as AVIF (small) and WebP (for old phones), which `tools/image.py` and `tools/live.py` write. The public website and the Claude page use Preact in place of React, a far smaller library that runs the same code, so test there and not only with `npm run dev`. The styles are written into the page. Phones draw the living pictures with fewer points, thirty times a second, one at a time and not while scrolling, and a phone that is too slow shows the photos without movement (`app/components/live.jsx`).
* **Font.** `python tools/font.py` makes the two files in `app/fonts` from Archivo. The first one holds the letters of English text, the second one everything with accents. A sign outside the first file, such as a multiplication sign, makes every phone load the second one too.
* Write plain sentences without dashes.

## 4. The visitor number

The bottom of every page shows how many visitors have come since 26 December 2026. This link goes straight to it: https://mirazibnamin.vercel.app/#visitors

* Every phone or computer is counted once for each browser and address, so a refresh adds nothing. Both addresses add to the same number. Search engines are not counted.
* The number is kept by Abacus (abacus.jasoncameron.dev), a free counting service that needs no account. It receives no name, email or cookie.
* If the service does not answer, the number is not shown and the rest of the page works as usual. Whoever came in that time is counted on the next visit.
* Notes for Claude: the settings are under `visitors` in `content/content.json` and the code is `app/lib/visitors.js`. At every update, read the number and write it in the commit message. If the service ever stops for good, connect another one and put the last known number in `before`, so the count goes on from there.

## 5. How it is built

The architecture follows the open source portfolio hamishw.com by Hamish Williams (MIT license). The design, the scenes and the code here were written for this site.

| Part | hamishw.com | This site |
| --- | --- | --- |
| Languages | JavaScript with JSX, CSS, GLSL | JavaScript with JSX, CSS, GLSL |
| Framework | React with Remix 2 | React with React Router 8, the successor of Remix. The public website is built with Preact, the small twin of React |
| 3D | Three.js, model files | His own photos with depth, wind and light in plain WebGL, and scale models made in Blender for the projects without a photo. No 3D library |
| Motion | Framer Motion | The browser's own animations, without a library |
| Theme | Light and dark, saved in a server cookie | The same |
| Forms | Server action with checks and a hidden robot trap | The same checks and trap, plus reviews and a spam limit |
| Storage | Cloudflare KV | Google Sheet with a small script (Cloudflare KV in the server version) |
| Hosting | Cloudflare | Vercel, with a copy on GitHub Pages (Cloudflare in the server version) |

```
app/routes     pages and server actions
app/server     storage, sessions, form handling
app/sections   the parts of the first page, the game, the CV and the project pages
app/components buttons, pictures, menus, the introduction, the visitor field
app/live       the living pictures and scale models
app/fonts      the two font files and their license
content        all text
google         the script that keeps reviews and messages in the Sheet
preview        builds the public website and the Claude page
vercel.json    tells Vercel how to build the public website
tools          prepares photos, certificates, living pictures, scale models and the font
```
