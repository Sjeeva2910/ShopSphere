# ShopSphere
Full-stack e-commerce app for the Thiranex internship: Node.js, Express, MySQL, React, JWT, bcrypt. Cash on Delivery only.

## Windows setup (Command Prompt)
1. Install Node.js (LTS) and MySQL Server 8.
2. In the project folder: `mysql -u root -p < database\database.sql` (if `mysql` is not found, run it from MySQL's `bin` folder using full paths).
3. `copy .env.example backend\.env`, then fill in DB_PASSWORD, JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD. Make a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
4. `cd backend`, `npm install`, `npm run seed:admin`, `npm start`. The API runs at http://localhost:5000.
5. Tests: with the server running, open a second window and run `npm test` in `backend` (it adds test data).

6. Frontend: in another window, `cd frontend`, `npm install`, `npm run dev`, then open http://localhost:5173.

To sign in as admin, use the ADMIN_EMAIL and ADMIN_PASSWORD you set. If your database came from an earlier version, run `mysql -u root -p < database\upgrade.sql` once (instead of step 2).

Folders: `backend/` (API), `frontend/` (React), `database/` (SQL), `screenshots/`.

## API (prefix /api)
Send `Authorization: Bearer <token>` for User and Admin routes.

| Method and path | Access | Body or query |
|---|---|---|
| POST /auth/register | Public | name, email, password |
| POST /auth/login | Public | email, password |
| GET /auth/me | User | |
| GET /products | Public | search, category (id), sort=price_asc or price_desc |
| GET /products/:id | Public | |
| POST /products, PUT /products/:id | Admin | name, description, price, stock, category_id, image (multipart file) |
| DELETE /products/:id | Admin | |
| GET /categories | Public | |
| POST /categories, PUT /categories/:id, DELETE /categories/:id | Admin | name |
| GET /cart | User | |
| POST /cart | User | product_id, quantity |
| PUT /cart/:productId | User | quantity |
| DELETE /cart/:productId | User | |
| POST /orders | User | customer_name, address, phone (10 digits) |
| GET /orders, GET /orders/:id | User (admin can open any order) | |
| GET /admin/orders, /admin/stats, /admin/users | Admin | |
| PUT /admin/orders/:id/status | Admin | status: Pending, Confirmed, Shipped, Delivered, Cancelled |

Cancelling an order restores stock and is final. Deleting a product hides it so old orders stay intact. Revenue excludes cancelled orders.

## Validation notes
- Passwords: at least 8 characters and at most 72 bytes (bcrypt's limit). Spaces at the start and end are ignored.
- Images: JPG, PNG or WEBP, up to 2 MB and 25 megapixels. Each file is fully decoded with `sharp`, so run `npm install` in `backend` after updating.
