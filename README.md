# ToolNova 2.0

Static, browser-based tools platform. 58 tool routes (including size presets), 64 HTML pages, no account or application server required. PDF and QR tools use dependencies bundled into the deployment, not a runtime API. No API credentials are included.

## Run and deploy

1. Install Node.js 22 (or a compatible current version).
2. Run `npm install` and `npm run build` from the project folder. This fetches pinned top-level dependencies and generates `dist/`.
3. Preview: `npx serve dist` (requires npm network access if serve is not installed). Test the six PDF/QR routes before publishing.
4. For Vercel, sign in to the official CLI (`npx vercel login`), then `npx vercel --prod`. The provided vercel.json configures the build/output. Alternatively import the folder through a Git repository in Vercel. Choose a fresh project and check its hosting plan permits your intended use. Do not put personal tokens in the source or in command history.
5. Set `SITE_URL` to your verified production origin (e.g. your custom domain, not a preview domain). Build automatically generates canonical URLs and sitemap.xml; Vercel's production URL environment variable is a fallback. Optional `GOOGLE_SITE_VERIFICATION` adds the ownership meta tag. Rebuild if domain changes. Submit the sitemap in Google Search Console after deployment and confirm actual indexing.

## SEO and launch

All pages have titles, descriptions and one H1; tool navigation, WebPage structured data, sitemap generation and robots.txt are included. Closely related preset pages canonicalize to their primary tool and are excluded from the sitemap to avoid near-duplicate index pages. Hindi landing page is included, but individual tool interfaces are in English. Add useful original bilingual content and check Core Web Vitals once live. No guaranteed Google ranking or income.

## Monetization and ownership

No advertising or analytics scripts are active. The ToolNova production build includes only Google's public AdSense verification meta tag and seller authorization (ads.txt); it does not load ad or analytics code. Ads should only be enabled after approval and applicable consent/privacy updates. The public Contact page points to the GitHub issue tracker for non-sensitive technical reports. Verify the brand and domain before launch. Do not add made-up contact details, reviews or ratings. 

## Test status

See TEST_REPORT.json. 52 tool routes passed a basic Chromium test using directly loaded local HTML/scripts; 6 dependency-backed PDF/QR routes and the production build remain untested because network access was unavailable. Static check found 64 pages, no broken internal links or missing title/description/H1. Not a security or cross-browser certification. PDF compression rasterizes pages, so text, links, forms and accessibility may be lost and output may be larger. Passport-photo output is a centered pixel layout, not a biometric or application-compliance certification. Keep original files.

## Source

HTML folders and assets are the editable source. The production build bundles pdf-lib, PDF.js and qrcode and copies assets. Do not publish secrets, node_modules, or personal files. 
