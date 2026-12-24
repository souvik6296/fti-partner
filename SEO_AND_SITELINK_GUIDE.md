# SEO & Google Sitelink Guide: Bringing `ftipartner.ftisteels.com` Below `ftisteels.com`

**Goal:** Make **`https://ftipartner.ftisteels.com/`** appear directly beneath **`https://ftisteels.com`** in Google Search results (as a sitelink under `ftisteels.com` and/or as the #2 organic result) when users search for `fti steels`, `ftisteels`, `FieldFast Tech International`, `partner fti steel`, or `fti partner`.

---

## 1. Why `ftisteels.com` Needs Changes

Google decides which pages appear **under** your main domain (`About FieldFast Tech ...`, `Manufacturing`, etc.) based on **links and brand signals from `https://ftisteels.com` itself**.

If `ftisteels.com` does not link prominently to `https://ftipartner.ftisteels.com/`, Google treats the partner portal as an isolated subdomain with low authority. Once `ftisteels.com` links to it clearly and shares the same `Organization` schema, Google associates them as one unified brand (**FieldFast Tech International / FTI Steels**).

---

## 2. Exact Changes Needed on the Main Website (`https://ftisteels.com`)

### A. Add Navigation & Footer Links (Highest Priority)
Add a direct, crawlable `<a>` link to `https://ftipartner.ftisteels.com/` in **all** of these places on `ftisteels.com`:

1. **Top Navigation Bar:**
   ```html
   <a href="https://ftipartner.ftisteels.com/">Partner Portal</a>
   ```
   *(Use clear anchor text like `Partner Portal` or `FTI Partner Portal` — avoid generic text like `Click here`.)*

2. **Footer Links:**
   ```html
   <a href="https://ftipartner.ftisteels.com/">Become an FTI Partner</a>
   ```

3. **Homepage CTA Section:**
   Add a short section on the `ftisteels.com` homepage for suppliers/stockists:
   - **Heading:** `Supply Steel & Fasteners with FTI (FieldFast Tech International)`
   - **Copy:** `Are you a steel manufacturer, fastener stockist, or industrial distributor? Join the FTI Steels Partner Portal to list your inventory and receive direct B2B orders.`
   - **Button/Link:** `<a href="https://ftipartner.ftisteels.com/">Register on FTI Partner Portal</a>`

> **Important:** Do **NOT** put `rel="nofollow"` or `rel="noindex"` on these links. Standard `<a href="https://ftipartner.ftisteels.com/">` passes full SEO authority.

---

### B. Connect Both Sites in JSON-LD Structured Data
On `https://ftisteels.com`, update (or add) the `Organization` JSON-LD in `<head>` to reference `ftipartner.ftisteels.com` via `subOrganization` or `sameAs` / `potentialAction`, and use the exact official brand name **`FieldFast Tech International`** alongside **`FTI Steels`**:

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "FieldFast Tech International",
  "alternateName": ["FTI", "FTI Steels", "FTI Steel"],
  "url": "https://ftisteels.com/",
  "logo": "https://ftisteels.com/logo.png",
  "sameAs": [
    "https://ftipartner.ftisteels.com/"
  ],
  "department": {
    "@type": "Organization",
    "name": "FTI Partner Portal",
    "url": "https://ftipartner.ftisteels.com/"
  }
}
</script>
```

---

### C. Verify `ftisteels.com` as a Domain Property in Google Search Console
In Google Search Console, verify **`ftisteels.com`** using the **Domain** property type (DNS TXT record).
- A **Domain property** groups `ftisteels.com` and `ftipartner.ftisteels.com` together in Google's eyes.
- Also keep your URL-prefix property for `https://ftipartner.ftisteels.com/` with `sitemap.xml` submitted.

---

### D. Optional: Add a Partner Page or Redirect Anchor on `ftisteels.com`
If `ftisteels.com` has a `/partners` or `/suppliers` page, make sure it clearly links to `https://ftipartner.ftisteels.com/` with descriptive text explaining:
- Who can join (manufacturers, stockists, authorized dealers, industrial suppliers)
- Products covered (steel bars, sheets, plates, mild steel, carbon steel, alloy steel, SS 304/316 fasteners, hex bolts, hex nuts, allen screws, washers, threaded rods)

---

## 3. What Is Already Done on `https://ftipartner.ftisteels.com/`

The partner portal repository (`souvik6296/fti-partner`) already has:
- **SEO `<title>` & `<meta name="description">`** targeting `FTI Steels`, `FTI Steel`, `FTI Partner Portal`, and industrial steel/fasteners.
- **Canonical URL** set to `https://ftipartner.ftisteels.com/`.
- **Open Graph & Twitter Cards** for rich link previews.
- **JSON-LD Structured Data** (`Organization`, `WebApplication`, and `FAQPage`).
- **`robots.txt`** allowing full indexing and pointing to `https://ftipartner.ftisteels.com/sitemap.xml`.
- **`sitemap.xml`** indexing `https://ftipartner.ftisteels.com/`.
- **Google Search Console verification** (both HTML file and meta tag) + indexing requested.

### Recommended Minor Enhancement on `ftipartner.ftisteels.com`:
Include **`FieldFast Tech International (FTI)`** and a direct link back to **`https://ftisteels.com/`** in the footer of `ftipartner.ftisteels.com` so the two-way link between the main site and partner portal is complete.

---

## 4. Off-Page & Google Business Profile Checklist (For Faster Ranking + AI Overview)

1. **Google Business Profile:** Ensure your FieldFast Tech International / FTI Steels listing has `https://ftisteels.com` as the primary website and mentions the Partner Portal in business updates/posts.
2. **LinkedIn / IndiaMART / TradeIndia:** Add `https://ftipartner.ftisteels.com/` in your company profile or supplier onboarding posts.
3. **Consistency:** Always use the exact brand names **`FieldFast Tech International (FTI)`** and **`FTI Steels`** consistently across both websites.

---

## 5. Expected Timeline After Updating `ftisteels.com`

| Milestone | Expected Time |
|---|---|
| `ftipartner.ftisteels.com` indexed on Google (`site:ftipartner.ftisteels.com`) | **1–3 days** |
| `ftipartner.ftisteels.com` ranking for `"fti partner"` / `"partner fti steel"` | **3–14 days** |
| Appearing as a sitelink / #2 result directly under `ftisteels.com` | **2–4 weeks** after `ftisteels.com` adds the header/footer link |
| Inclusion in Google AI Overview for FTI supplier queries | **2–6 weeks** |
