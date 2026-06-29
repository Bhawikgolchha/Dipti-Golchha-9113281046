# Dipti's Rakhis — swipe-to-cart site

Static site. No build, no server. Open `index.html` and it runs.

## Go live (2 steps, both in `products.js`)

1. **Email key** — go to https://web3forms.com, sign up with **diptigolchha05@gmail.com**,
   copy the **Access Key**, and paste it into `products.js`:
   ```js
   web3formsKey: "paste-key-here",
   ```
   Orders then arrive in that Gmail inbox. (Until you do this, the site runs in *demo
   mode*: orders are logged to the browser console, not emailed.)

2. **Prices** — in `products.js`, set each rakhi's `price` (the number from your Excel,
   matched by `code`). Example: `{ code: 17, name: "Mayura", ..., price: 350 }`.

## Deploy a shareable link

- Easiest: go to https://app.netlify.com/drop and **drag the whole `site` folder** in.
  You get an HTTPS link to share on WhatsApp. Re-drag to update.

## How it works

- Swipe **right** (or ♥ / →) = add to cart. Swipe **left** (or ✕ / ←) = skip. **↶** undoes.
- Cart button (top-right) opens the cart **anytime**; an end-of-deck screen also offers
  checkout. Each **Place Order** sends **one** email with name, phone, items (by code),
  total, and the seller block.
- After 1 minute a popup asks the customer's name (pre-fills checkout).
- Floating green button = direct WhatsApp to the seller.

## Catalog notes

- `code` = the number printed on each rakhi image (e.g. `RPR-001` → **1**, `17` → **17**).
- **Codes 3, 6, 7 have no image** and are not listed. Add them to `PRODUCTS` if you get
  images later.
- Optimized images live in `assets/<code>.jpg`. Originals are untouched in
  `..\Rakhi Stock Images\`. To re-optimize, re-run `scratchpad\optimize.ps1`.

## Edit later

- Add/remove a rakhi → edit the `PRODUCTS` array in `products.js`.
- Change seller info / WhatsApp number → edit `CONFIG.seller` in `products.js`.
