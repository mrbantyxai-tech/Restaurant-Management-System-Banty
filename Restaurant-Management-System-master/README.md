# 🍛 BantyEats

> A food-delivery backend built with **Node.js, Express and MongoDB**, plus a ready-to-use **admin panel** to run the whole business from the browser.

BantyEats lets you manage restaurants and their menus, register customers and delivery riders, take orders, track them from *Placed* to *Delivered*, and see how the business is doing — all through a JSON REST API and a single-page-style dashboard.

---

## 🗂️ Contents

| # | Section |
|---|---------|
| 1 | [At a glance](#1-at-a-glance) |
| 2 | [Quick start](#2-quick-start) |
| 3 | [Folder map](#3-folder-map) |
| 4 | [How a request travels](#4-how-a-request-travels) |
| 5 | [Data model](#5-data-model) |
| 6 | [Business rules](#6-business-rules) |
| 7 | [Admin panel guide](#7-admin-panel-guide) |
| 8 | [API cheat sheet](#8-api-cheat-sheet) |
| 9 | [Try it with curl](#9-try-it-with-curl) |
| 10 | [Response formats](#10-response-formats) |
| 11 | [Known gaps and ideas](#11-known-gaps-and-ideas) |
| 12 | [About](#12-about) |

---

## 1. At a glance

| | |
|---|---|
| **Language / runtime** | JavaScript (ES Modules) on Node.js 18+ |
| **Web framework** | Express 5 |
| **Database** | MongoDB through Mongoose 9 |
| **Admin UI** | EJS templates, Tailwind CSS v4 (CDN), a little vanilla JS |
| **Validation** | express-validator |
| **Security basics** | bcrypt password hashing, CORS |
| **Dev tool** | nodemon |

**What you can do with it**

- 🏪 Add restaurants and build their menus
- 👤 Register customers and 🛵 delivery riders (Bike / Scooter / Bicycle)
- 🧾 Place orders — the server prices them from the menu, so totals can't be faked
- 🚦 Move orders through `Placed → Confirmed → Preparing → Out for Delivery → Delivered` (or `Cancelled`)
- 🛵 Assign an online rider to any open order
- 📊 Watch revenue, best sellers, top restaurants and order status split on the Overview tab
- 🔎 Search, filter, paginate and sort on the API list endpoints

---

## 2. Quick start

**You need:** Node.js 18 or newer, and a MongoDB database (a free MongoDB Atlas cluster or a local install).

```bash
cd REST_API_Project
npm install
```

Create a file named `.env` inside `REST_API_Project`:

```env
PORT=3000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/<dbname>
```

| Variable | Needed | Meaning |
|----------|:------:|---------|
| `MONGODB_URI` | yes | MongoDB connection string |
| `PORT` | no | Port to listen on (falls back to `5000`) |

Start the server:

```bash
npm start
```

You should see `MongoDB Connected!` followed by `Server started on : http://localhost:3000`.

| Open | URL |
|------|-----|
| Admin panel | `http://localhost:3000/dashboard` (the root `/` redirects here) |
| API | `http://localhost:3000/api/...` |
| Health check | `http://localhost:3000/health` |

> 🔒 `.env` holds your database password. It is listed in `.gitignore` — keep it out of GitHub and out of zip files you share.

---

## 3. Folder map

```
REST_API_Project/
│
├── server.js                 → starts everything (middleware, routes, DB, listen)
├── config/db.js              → MongoDB connection
│
├── models/                   → what the data looks like (Mongoose schemas)
│     customer · restaurant · food · orders · deliveryPartner
│
├── routes/                   → URL → controller wiring
│     customerRoutes · restaurantRoutes · foodRoutes
│     ordersRoutes · deliveryPartnerRoutes · dashboardRoutes
│
├── controllers/              → the actual logic
│     customerController · restaurantController · foodControllers
│     ordersController · deliveryPartnerController
│     dashboardController      (admin panel: page data, stats, form actions)
│
├── validators/               → input rules for POST requests
│     *Validator files + validate.js (turns failures into a 422 reply)
│
├── middleware/errorHandler.js → one place that formats errors
│
├── views/                    → admin panel (EJS)
│     dashboard.ejs
│     partials/  header · sidebar · topbar · alerts · statusBadge · footer
│       sections/  overview · orders · restaurants · foods · customers · partners
│       forms/     add / edit form for each resource
│
├── public/                   → css/dashboard.css and js/dashboard.js
└── Food Delivery App API Flow Chart.png → API flow diagram
```

---

## 4. How a request travels

```
 Browser / Postman
        │
        ▼
   server.js ──► CORS + body parsing
        │
        ▼
     routes/            picks the right controller
        │
        ▼
   validators/          bad input? → 422 with a list of field errors
        │
        ▼
   controllers/         business logic + Mongoose queries
        │
        ▼
   MongoDB
        │
        ▼
 JSON reply  (API)    or    rendered page / redirect with a message  (admin panel)
```

Errors thrown anywhere in the API are caught by `middleware/errorHandler.js`; unknown URLs get a JSON `404`.

---

## 5. Data model

Every collection also stores `createdAt` and `updatedAt`.

```
Restaurant ──< Food
Customer   ──< Order >── Restaurant
Order.items[] ──> Food
Order ──> DeliveryPartner   (optional, set by admin)
```

**Customer** — `name`, `email` (unique), `phone` (unique), `password` (bcrypt hash), `address`, `city`, `profileImage`

**Restaurant** — `restaurantName`, `ownerName`, `email` (unique), `phone` (unique), `address`, `city`, `description`, `restaurantImage`, `rating` (0–5), `isActive`

**Food** — `restaurantId`, `foodTitle`, `description`, `price` (≥ 0), `category`, `foodImage`, `isAvailable`, `rating` (0–5)

**Order**

| Field | Details |
|-------|---------|
| `customerId`, `restaurantId` | references, required |
| `items[]` | `{ foodId, quantity ≥ 1, price }` — price is copied from the menu at order time |
| `totalAmount` | computed by the server |
| `deliveryPartnerId` | rider assigned to the order, empty until assigned |
| `deliveryAddress` | required |
| `paymentMode` | `COD`, `UPI` or `Card` |
| `status` | `Placed` (default), `Confirmed`, `Preparing`, `Out for Delivery`, `Delivered`, `Cancelled` |

**Delivery partner** — `name`, `email` (unique), `phone` (unique), `password`, `vehicleType` (`Bike` / `Scooter` / `Bicycle`), `vehicleNumber`, `licenseNumber` (unique), `city` (stored lowercase), `isActive`, `profileImage`, `currentLocation` (GeoJSON point `[longitude, latitude]` with a `2dsphere` index)

---

## 6. Business rules

| Area | Rule |
|------|------|
| **Pricing** | Item prices and the order total are always read from the database. Anything the client sends for `price` / `totalAmount` is ignored. |
| **Placing an order** | Customer and restaurant must exist; every food must exist, belong to that restaurant and be available. |
| **Cancelling (API)** | Not allowed once the order is `Out for Delivery` or `Delivered`. |
| **Cancelling / status change (admin panel)** | Blocked for orders already `Cancelled` or `Delivered`. |
| **Assigning a rider** | Only for open orders, and only to an active rider. Choosing "Unassigned" removes the rider. |
| **Deleting a customer** | Refused if they have orders. |
| **Deleting a restaurant** | Refused if it has foods or orders. |
| **Deleting a food** | Refused if it appears in any order. |
| **Deleting a rider** | Refused while they have undelivered orders. |
| **Revenue stats** | `Cancelled` orders are not counted. |

---

## 7. Admin panel guide

Go to `/dashboard`. Everything lives on one page; the left menu (or URL hash such as `#orders`) switches tabs and the last tab you used is remembered.

| Tab | What it gives you |
|-----|-------------------|
| **Overview** | Total revenue, average order value, orders in progress, riders online · orders-by-status bars · top 5 restaurants by revenue · top 5 best-selling foods · 5 most recent orders · live counts |
| **Orders** | Place a new order (food list filters by the chosen restaurant, live total preview) · filter by status · change status · cancel · assign or remove a rider |
| **Restaurants** | Add, search, edit, delete |
| **Food Menu** | Add, search, edit, delete items per restaurant |
| **Customers** | Add, search, edit, delete |
| **Delivery Partners** | Add, search, edit, delete |

Handy details:

- Forms are plain HTML posts; after each action you land back on the same tab with a green (success) or red (error) message that fades away by itself.
- Clicking **Edit** reloads the page with `?editCustomer=<id>` (or `editFood`, `editRestaurant`, `editPartner`) and opens the form pre-filled.
- Search boxes use `customerSearch`, `restaurantSearch`, `foodSearch`, `partnerSearch`; the order filter uses `orderStatus`. Search text is regex-escaped.
- The Orders tab shows the 50 newest orders.

<details>
<summary><b>Admin form routes</b> (all <code>POST</code> under <code>/dashboard</code>)</summary>

| Route | Does |
|-------|------|
| `/customers`, `/customers/:id/update`, `/customers/:id/delete` | create / update / delete customer |
| `/restaurants`, `/restaurants/:id/update`, `/restaurants/:id/delete` | create / update / delete restaurant |
| `/foods`, `/foods/:id/update`, `/foods/:id/delete` | create / update / delete food |
| `/partners`, `/partners/:id/update`, `/partners/:id/delete` | create / update / delete rider |
| `/orders` | place order |
| `/orders/:id/status` | change status |
| `/orders/:id/cancel` | cancel |
| `/orders/:id/assign` | assign rider (`partnerId`, empty = unassign) |

`GET /dashboard` renders the page.
</details>

---

## 8. API cheat sheet

All five resources follow the same pattern — only the base path changes.

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/` | create |
| `GET` | `/` | list |
| `GET` | `/:id` | read one |
| `PUT` | `/:id` | update |
| `DELETE` | `/:id` | delete (for orders: cancel) |

| Resource | Base path |
|----------|-----------|
| Customers | `/api/customers` |
| Restaurants | `/api/restaurants` |
| Foods | `/api/foods` |
| Orders | `/api/orders` |
| Delivery partners | `/api/deliveryPartner` |

Extra routes: `GET /health` and `GET /` (redirects to `/dashboard`).

**Query options for list endpoints**

| Resource | Options |
|----------|---------|
| Customers | `page`, `limit` (max 100, default 10), `search` (name / email / city) |
| Restaurants | `search`, `city`, `sort`, `order`, `page`, `limit` (default 5) |
| Foods | `restaurantId`, `category` |
| Orders | `status`, `paymentMode`, `customerId`, `restaurantId`, `sort`, `order` (`asc`/`desc`), `page`, `limit` (default 10) |
| Delivery partners | `search`, `city`, `vehicleType`, `isActive`, `sort`, `order`, `page`, `limit` (default 10) |

**Order specifics**

- `POST /api/orders` needs `customerId`, `restaurantId`, `items` (each with `foodId` and `quantity`), `deliveryAddress` and `paymentMode` (`COD`, `UPI` or `Card`).
- `PUT /api/orders/:id` takes `{ "status": "Preparing" }`.
- `DELETE /api/orders/:id` cancels the order (see rules above).

**Partner update** also accepts `longitude` and `latitude` to move the rider's location.

---

## 9. Try it with curl

Replace `3000` with your port and the `<...>` parts with real IDs from earlier replies.

```bash
# 1. Register a customer
curl -X POST http://localhost:3000/api/customers -H "Content-Type: application/json" -d '{
  "name": "Aarav Shah", "email": "aarav@example.com", "phone": "9876543210",
  "password": "secret123", "address": "12 Ring Road", "city": "Surat"
}'

# 2. Add a restaurant
curl -X POST http://localhost:3000/api/restaurants -H "Content-Type: application/json" -d '{
  "restaurantName": "Banty Dhaba", "ownerName": "Ramesh Patel", "email": "dhaba@example.com",
  "phone": "9123456780", "address": "MG Road", "city": "Surat"
}'

# 3. Add a dish to its menu
curl -X POST http://localhost:3000/api/foods -H "Content-Type: application/json" -d '{
  "restaurantId": "<restaurant_id>", "foodTitle": "Paneer Butter Masala",
  "description": "Creamy tomato gravy", "price": 220, "category": "Main Course"
}'

# 4. Place an order (only food + quantity — the server does the pricing)
curl -X POST http://localhost:3000/api/orders -H "Content-Type: application/json" -d '{
  "customerId": "<customer_id>", "restaurantId": "<restaurant_id>",
  "items": [{ "foodId": "<food_id>", "quantity": 2 }],
  "deliveryAddress": "12 Ring Road, Surat", "paymentMode": "UPI"
}'

# 5. Move it forward
curl -X PUT http://localhost:3000/api/orders/<order_id> -H "Content-Type: application/json" -d '{ "status": "Preparing" }'

# 6. Browse orders: pending ones, biggest first, 5 per page
curl "http://localhost:3000/api/orders?status=Placed&sort=totalAmount&order=desc&page=1&limit=5"
```

---

## 10. Response formats

**Success**
```json
{ "success": true, "message": "Order placed successfully...!!", "data": { } }
```

**Paginated list**
```json
{
  "success": true,
  "pagination": { "totalItems": 42, "currentPage": 1, "totalPages": 5, "itemsPerPage": 10 },
  "count": 10,
  "data": [ ]
}
```

**Validation problem — HTTP 422**
```json
{
  "success": false,
  "errors": [ { "field": "email", "message": "Please provide a valid email structure." } ]
}
```

**Anything else** — `{ "success": false, "message": "..." }` with `404`, `400` or `500` as appropriate. Unknown routes answer `404` with `"Route not found"`.

What the validators check on `POST`: well-formed email, password of at least 6 characters, phone of at least 10 characters, valid Mongo IDs for references, a non-empty `items` array with whole-number quantities, `paymentMode` in `COD | Card | UPI`, `vehicleType` in `Bike | Scooter | Bicycle`.

---

## 11. Known gaps and ideas

Done in this edition: server-side API pricing · rider assignment · overview statistics · rider-delete and order-cancel bug fixes · `/health` route · `.gitignore` · new teal theme.

Still open:

- [ ] Login and roles — the API and admin panel are open to everyone, and `loginCustomer` is only a stub (JWT would be the next step)
- [ ] Image upload — controllers read `req.file`, but no upload middleware such as `multer` is set up yet
- [ ] Validation on `PUT` routes
- [ ] Restrict CORS (currently `*`) before deploying
- [ ] "Nearest rider" suggestion using the existing `2dsphere` index
- [ ] Hash passwords through one shared helper for both API and admin paths
- [ ] Build Tailwind properly instead of using the CDN
- [ ] Automated tests (Jest + Supertest) and Swagger docs

---

## 12. About

**Banty** — full-stack web development student at RW Skill Education.

Released under the MIT License (see `LICENSE`).
