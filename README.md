# Menu Minder

A single-page app that suggests a lunch or dinner menu (mostly Muslim-community
South Indian dishes — biryanis, kormas, kebabs), gives main-ingredient
quantities scaled to how many families of 4 you're cooking for, and keeps a
history so it avoids repeating recent dishes.

Everything — HTML, CSS, and JavaScript — lives in one file: `index.html`.
There's no build step and no dependencies to install.

## How history is stored

The app saves its history to the browser's `localStorage`, under the key
`menu-history`, as a single JSON string. That means:

- History is per-browser, per-device — it won't sync across devices.
- It persists across visits as long as you don't clear your browser's site
  data.
- It only works reliably once the page is served from a real URL (see
  below) rather than opened as a bare local file.

## Uploading to GitHub

1. Create a new repository on GitHub (or use an existing one).
2. Add `index.html` to it — either drag-and-drop it in the GitHub web UI
   ("Add file" → "Upload files"), or from your machine:
   ```bash
   git init
   git add index.html README.md
   git commit -m "Add Menu Minder app"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

## Hosting it for free with GitHub Pages

1. In your repo, go to **Settings → Pages**.
2. Under "Build and deployment", set **Source** to "Deploy from a branch".
3. Choose the `main` branch and the `/ (root)` folder, then **Save**.
4. GitHub gives you a URL like `https://<your-username>.github.io/<your-repo>/`
   — that's your live app, and `localStorage` will work consistently there
   since it's a real hosted origin.

It can take a minute or two for the page to go live after the first deploy.
