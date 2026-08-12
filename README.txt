# ONE UP — Online Store + Admin Panel

This package includes:
- `index.html` — public customer website
- `admin.html` — protected admin panel
- `config.js` — your Supabase connection settings
- `oneup_supabase.sql` — database + RLS + image storage setup
- `assets/logo.png` — One Up logo

## What it does
### Customer
- View live products from Supabase
- Filter by category
- Order a product using an online form
- Order is saved to the database
- Customer is then offered WhatsApp confirmation/message

### Admin
- Email/password login
- Add/edit/delete products
- Upload product images
- Set price, stock, category and description
- See all orders
- View customer name, phone, address, product, quantity, total and note
- Change order status: pending / confirmed / processing / delivered / cancelled

## Setup — Supabase
1. Open Supabase and create a free project.
2. Open SQL Editor.
3. Paste and run `oneup_supabase.sql`.
4. In Supabase Authentication, create your admin user with email + password.
5. IMPORTANT: if you don't want public sign-ups, disable public email sign-ups in Authentication settings. The admin page only has Sign in.
6. Go to Project Settings > API and copy the Project URL and Publishable key.
7. Open `config.js` and replace:
   - `PASTE_YOUR_SUPABASE_PROJECT_URL`
   - `PASTE_YOUR_SUPABASE_PUBLISHABLE_KEY`
8. Never paste a service_role or secret key into `config.js`.

## Free hosting
You can upload this folder to GitHub Pages or Netlify.

### GitHub Pages
- Create a GitHub repository.
- Upload all files and the `assets` folder.
- Settings → Pages → Deploy from branch → `main` → root.
- Open the generated Pages URL.

### Netlify
- Create a site and drag/drop this folder (or connect your GitHub repository).

## Important security note
The SQL uses Row Level Security:
- Customers can read active products.
- Customers can create orders.
- Only authenticated users can manage products/orders/images.
- Do not put a Supabase service_role/secret key in frontend code.

The current admin policies treat any authenticated Supabase user as an admin. For a single-owner shop, keep sign-up disabled and create only your own admin account. For multiple staff accounts, add a proper admin-role table/policy later.

## WhatsApp
Configured number:
01798373530
WhatsApp link uses international format `8801798373530`.

Shop address:
Purnobason Bazar, Soydabad, Sirajganj Sadar, Sirajganj
