# Website Maintenance, Security & Quarterly Review Guide

**Wendem Kalid Migbare Senay Foundation (`https://www.wendemkalidfoundation.org/`)**

## 1. Security Architecture (Zero-CMS / Zero-Plugin Attack Surface)
- This website is built as a **static HTML/CSS/JavaScript application** with zero third-party runtime packages (`node_modules` free) and no database or PHP/WordPress plugins that can become outdated or vulnerable.
- Security response headers are configured across:
  - `_headers` (Netlify / Cloudflare Pages)
  - `vercel.json` (Vercel)
  - `.htaccess` (Apache / cPanel, plus legacy `/index.php/` 301 redirect and gzip compression)
  - `dev-server.js` (local preview)

## 2. Enabling Google Analytics 4 (GA4)
1. Open `assets/js/analytics.js`.
2. Set `WKF_GA4_ID` on line 7 to your official GA4 Measurement ID (for example, `'G-XXXXXXXXXX'`).
3. Deploy the updated file. The tracker automatically records:
   - `donate_cta_click`, `donation_tier_select`, `donation_pledge_submit`
   - `bank_or_link_copy`, `newsletter_pdf_download`, `newsletter_subscribe`
   - `contact_form_submit`, `language_switch` (`en` / `am`)

## 3. Automated Backups & Integrity Checks
Run these built-in commands from the workspace root:
- **Integrity, Link & SEO Audit**:
  ```powershell
  npm run check
  ```
- **Create Timestamped Production Backup (`backups/*.zip`)**:
  ```powershell
  npm run backup
  ```
- **Start Local Preview Server**:
  ```powershell
  npm run dev
  ```

## 4. Quarterly Review Checklist
1. Run `npm run check` to verify zero broken internal links, missing `alt` attributes, heading skips, or missing English/Amharic translation keys.
2. Run `npm run backup` and archive the `.zip` copy off-site (cloud storage / institutional drive).
3. Review impact metrics (`600+` capacity, `150` elderly homes, `100+` children & mothers, `43` staff) and upload any newer PDF newsletters or gallery stories.
4. Inspect Google Search Console (`sitemap.xml`) and GA4 conversion reports (`donate_cta_click`, `donation_pledge_submit`).
