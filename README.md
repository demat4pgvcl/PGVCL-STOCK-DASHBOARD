# Stock Dashboard – GitHub Pages with login

Viewers must sign in with a **username + password that you create** on the admin page.
The stock data stored on GitHub is **encrypted**; a viewer's password is what unlocks it, so without a valid login the data cannot be read – even by someone who finds the repository.

## What is in this folder
| File | Purpose |
|---|---|
| `index.html` | The dashboard (shows a login screen first) – this is what viewers open |
| `admin.html` | **Your** admin page – create/remove logins, upload new Excel |
| `lib.js`, `build.js`, `xlsx.full.min.js` | Helpers used by the pages (encryption, Excel reading) |

No Excel file is ever stored in the repository. The Excel is read inside your browser, encrypted, and only the encrypted result is saved.

## One-time setup (about 10 minutes)

1. **Create a repository** on github.com → *New repository* → name it e.g. `stock-dashboard` → **Public** → *Create*.
   (GitHub Pages needs a public repo on free accounts. That is fine here because the data inside is encrypted.)
2. **Upload all files from this folder** → *uploading an existing file* → drag everything in → *Commit changes*.
3. **Turn on Pages**: repo **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, folder `/ (root)` → Save.**
   After a minute your site is live at `https://<your-username>.github.io/stock-dashboard/`.
4. **Create an access token** for the admin page (once):
   GitHub → profile picture → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**
   *Repository access*: Only select repositories → your repo · *Permissions → Repository → **Contents: Read and write*** → Generate → copy the `github_pat_…` text.
5. Open **`https://<your-username>.github.io/stock-dashboard/admin.html`**
   - *Connect to GitHub*: repository `your-username/stock-dashboard` + the token.
   - *First-time setup*: choose your **admin password** (12+ characters). **Write it down – it cannot be recovered.**
   - **Stock data** tab → drop your Excel (`.xlsx` / `.xlsm`) → "Published".
   - **Viewer logins** tab → type a username, click *Generate password* (or type one), *Create login* → copy the details and send them to that person privately.
6. Give viewers the site address (`…/stock-dashboard/`) and their login. They do not need the admin page.

## Everyday use
- **New stock data:** admin page → *Stock data* → drop the new Excel. Viewers' open pages refresh by themselves within about 1–2 minutes.
- **New viewer:** *Viewer logins* → create login.
- **Forgot a viewer's password:** *Reset password* (a new one is generated).
- **Someone leaves:** *Remove*. This re-encrypts the data with a new key so their login stops working.
- **Change admin password:** *Settings*.

Each change is saved to GitHub and goes live after GitHub finishes publishing (usually under a minute or two).

## Security – what this does and does not do
- Data is encrypted with AES‑256‑GCM; keys come from passwords via PBKDF2‑SHA256 (600,000 rounds). Passwords never leave the browser and are not stored in readable form.
- A static website cannot block repeated guessing: someone could download the encrypted files and try passwords offline. **Strength = password strength.** Use the *Generate password* button or 12+ random characters.
- Removing a user stops future access. Anything they already viewed, saved or screenshotted stays with them.
- Anyone with the token + admin password can change logins and data – keep the token only on your own computer and use *Remember* only there. You can revoke the token any time in GitHub settings.
- **Lost admin password?** It cannot be recovered. Delete `vault.json`, `users.json` and `data.enc.json` from the repo and run the first-time setup again.
- Pages and the repository are public; the page code is visible, the data is not.
- Data size: the encrypted data file is ~100 KB today; the GitHub API used by the admin page supports files up to about 1 MB.
