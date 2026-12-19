# StockRoom

Inventory tracking for small shops, built with MongoDB, Express, React and Node.js.

Small shops often keep stock in a spreadsheet. Counts drift because nobody records why a number changed, and popular items run out before anyone notices. StockRoom fixes both: **every stock change is a ledger entry with a reason**, and the overview shows **what to order next, how much, and what it will cost**.

![Overview with stock totals and the reorder list](docs/screenshots/overview.png)

## Features

- **Products:** add, edit and archive products, each with a SKU, category, supplier, cost, price and reorder level.
- **Stock movements:** record sales, deliveries, write-offs and shelf counts. The form previews the new balance before you save.
- **History:** every movement shows its change, resulting balance, time and note. Entries are never edited or deleted.
- **Order next:** lists low and out-of-stock products, the most urgent first, with estimated days left and a suggested order based on recent sales. The list can be downloaded as CSV.
- **Search and filters:** search by name, SKU or supplier; filter by category and stock level. Filters are kept in the URL, so they survive a refresh.
- **Accounts:** each user sees only their own data.
- **Responsive:** works on phones as well as desktops.

| Product and history | Adding a product |
| --- | --- |
| ![Product page with movement form](docs/screenshots/product.png) | ![Product form showing a duplicate SKU error](docs/screenshots/product-form.png) |

## Quick start

You need [Node.js](https://nodejs.org) 22 or newer. MongoDB is not required for the demo.

```bash
npm install
npm run demo
```

Open <http://localhost:5173> and sign in with `demo@stockroom.test` / `stockroom-demo`.

The demo uses a temporary MongoDB filled with sample data, which is discarded when you stop it. The first run downloads a MongoDB binary (about 900 MB on Windows), so it can take a few minutes.

## Running with your own database

1. Copy `server/.env.example` to `server/.env`.
2. Set `MONGODB_URI` to a local MongoDB or an Atlas connection string.
3. Set `JWT_SECRET` to a random value. The file contains a command that generates one.
4. Run:

```bash
npm run seed   # optional: creates the demo account and sample products
npm run dev    # API on port 5000, web app on port 5173
```

For production, set `NODE_ENV=production`, then run `npm run build` and `npm start`. Express serves the API and the built web app together. Use HTTPS, because the session cookie is only sent over secure connections.

Prices are shown in USD. To change this, create `client/.env` containing, for example, `VITE_CURRENCY=INR`.

| Command | Purpose |
| --- | --- |
| `npm run demo` | Run with a temporary database and sample data |
| `npm run dev` | Run against the database in `server/.env` |
| `npm test` | Run all server and client tests |
| `npm run lint` | Check the code with ESLint |

## Technologies

| Layer | Tools |
| --- | --- |
| Frontend | React 19, React Router, Vite, plain CSS |
| Backend | Node.js, Express 5, Zod, JSON Web Tokens, bcrypt, Helmet |
| Database | MongoDB with Mongoose |
| Testing | Node test runner, Supertest, mongodb-memory-server, Vitest, Testing Library |

## Architecture

```
React page -> api/client.js -> Express route -> validate -> controller -> service -> MongoDB
```

```
server/src
  config/        environment and database connection
  routes/        URLs and their middleware
  validators/    Zod schemas for every request
  middleware/    authentication, validation, error handling
  controllers/   translate between HTTP and services
  services/      business rules and database access
  models/        Mongoose schemas and indexes
  scripts/       demo mode and sample data
client/src
  pages/         one component per screen
  components/    shared interface parts
  hooks/         data loading and form state
  context/       signed-in user
  api/           the only place that calls fetch
```

### Design decisions

**Stock cannot be oversold.** Reading a quantity, checking it and saving the result lets two simultaneous sales both take the last unit. [`stockService.js`](server/src/services/stockService.js) puts the check in the update filter (`quantity >= requested`), so MongoDB checks and subtracts in one atomic step. A test runs 25 sales at once against 10 units: exactly 10 succeed.

**Quantity has one way to change.** The product update endpoint rejects `quantity`, so stock changes always go through a movement and the history explains the current number.

**Money is stored as whole cents.** This avoids floating-point errors such as `19.99 * 100 = 1998.9999999999998`.

**Products are archived, not deleted.** History stays intact, and a partial unique index lets an archived SKU be used again.

**Reorder suggestions are simple on purpose.** The target is 30 days of recent sales or twice the reorder level, whichever is larger. The rule is a small pure function in [`reorder.js`](server/src/utils/reorder.js).

**Sessions use an httpOnly cookie.** Page scripts cannot read the token, unlike one kept in `localStorage`.

## API

All routes except register, login, logout and health need a session.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register`, `/login`, `/logout` | Manage the session |
| GET | `/api/auth/me` | Current user |
| GET | `/api/products` | List; accepts `search`, `category`, `status`, `sort`, `page`, `limit` |
| POST | `/api/products` | Create |
| GET, PATCH, DELETE | `/api/products/:id` | Read, update, archive |
| GET, POST | `/api/products/:id/movements` | History; record a movement |
| GET | `/api/dashboard` | Totals, reorder list, latest movements |
| GET | `/api/health` | Server and database status |

Errors share one format. `fields` is included when specific inputs are at fault:

```json
{
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Only 3 in stock",
    "fields": { "quantity": "Only 3 in stock" }
  }
}
```

## Testing

`npm test` runs 28 server tests and 19 client tests. The server tests call the API against a real temporary MongoDB, not mocks. They cover validation, sessions, access between accounts, search, simultaneous sales, recovery from a failed write, and dashboard totals. The main workflows were also checked in Chrome at desktop and phone sizes.

Bugs found and fixed during testing:

- **Clearing filters left old text in the search box.** The router applies URL changes slightly later than local state, so the box was refilled from the old URL. It now follows the URL, except while someone is typing.
- **Sign-in errors stayed visible after switching to "Create an account".** Each mode now has its own form.

## Known limitations

- A stock change and its ledger entry are two writes, not one transaction. If the second fails, the first is reversed, but:
  - a server crash between them leaves the quantity without a matching entry;
  - if another movement lands before the reversal, the quantity can end up negative, or a shelf count can be overridden.

  MongoDB transactions would fix both, but need a replica set, which a basic local install does not have.
- If a movement is saved but the response is lost, submitting it again records it twice.
- Signing out clears the browser's cookie, but a copied token stays valid until it expires after 7 days. The same applies to a deleted user's token.
- There is no password reset, email verification or shared access to one shop.
- Archived products cannot be restored from the app.
- The sign-in rate limit is kept in memory, so it resets on restart and is not shared between servers.
- Page-level React components have no automated tests.

## AI development experience

[Code0](https://marketplace.visualstudio.com/items?itemName=frigga.code0) (CodeZero) was used in VS Code after the first version was working, to understand the code, review it and add a feature.

| # | Activity | How Code0 helped | What I verified myself | Outcome |
| --- | --- | --- | --- | --- |
| 1 | **Understanding the code:** trace a sale from `MovementForm.jsx` to MongoDB | Listed each step with file and line references, from the form through authentication and validation to the two database writes. It also pointed out two weak spots: the writes are not in a transaction, and a retry can record a sale twice. | Tried to sell 50 units of a product with 42 in stock. The app refused the sale, showed how many were left, and the stock stayed at 42. | A clear picture of the main workflow. The double-recording risk was new and is now listed under known limitations. |
| 2 | **Security and concurrency review** of `authService.js` and `stockService.js` | Its Security Reviewer agent checked security while the main agent checked concurrency. It found no login bypass, injection or access to other users' data. It did find that reversing a failed movement can make stock negative or override a shelf count, and that a deleted user's session keeps working. | Read the undo step in `stockService.js` and worked through an example: stock 10, receive 5, sell 12, then undo the receipt. The result is -2, which confirms the finding. | No code was changed. The findings are listed under known limitations, with transactions as the recommended fix. |
| 3 | **New feature:** download the "Order next" list as CSV | Wrote `csv.js`, the button on the overview page and 4 tests. It also handled details that were not in the request: quoting commas, and stopping product names from running as spreadsheet formulas. | Downloaded the file from the running app, opened it and compared its rows with the table on the overview page. They matched. | Finished and committed in two steps. Client tests went from 15 to 19. |
