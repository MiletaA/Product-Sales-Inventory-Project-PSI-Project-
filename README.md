# PSI — Product Sales & Inventory

A sales analytics dashboard for electronics retail chains. Stores send weekly sales reports as XML files; the app imports them into a database and turns them into KPIs, charts, store and product drill-downs, week-to-week comparisons and search.

**Live demo:** https://product-sales-inventory-project-psi.vercel.app

> The backend runs on Render's free tier, which sleeps after 15 minutes without traffic. If the dashboard shows "Loading..." for a while, the backend is waking up — give it 30–60 seconds.

> **About the data:** the example data uses the names of real Serbian retailers (Gigatron, Tehnomanija, WinWin, BC Group, Dr Techno, Comtrade Shop) and real products purely as realistic placeholders. **All sales figures are randomly generated** by `generate_sample_data.py`. They are not real sales data, and this project is not affiliated with or endorsed by any of these companies.

![Dashboard](docs/screenshots/dashboard.png)

| Store detail | Product detail |
|---|---|
| ![Store detail](docs/screenshots/store-detail.png) | ![Product detail](docs/screenshots/product-detail.png) |

## Features

- **Dashboard** — total revenue, quantity sold, active stores and unique products; weekly revenue/quantity chart; revenue by category; top 10 products; sales by store.
- **Stores & companies** — overview of every store and company with revenue and quantity totals.
- **Store detail** — all-time totals, weekly trend chart and the list of weekly reports.
- **Week comparison** — pick any two weekly reports of a store and compare them product by product.
- **Product detail** — weekly sales history of a single product across all stores.
- **Search** — find sales by product name, EAN, brand, category, store or company.
- **Upload** — import a new weekly XML report from the browser.

## Tech stack

| Part | Technology |
|---|---|
| Backend | Python 3.11, Django 3.2 (JSON API), gunicorn, WhiteNoise |
| Database | SQLite by default, PostgreSQL via `DATABASE_URL` |
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS 4, Chart.js |
| Hosting | Render (backend), Vercel (frontend) |

## How it fits together

```
Browser ──> Vercel (Next.js) ──/api/*──> Render (Django) ──> Database
```

The frontend only ever calls relative `/api/...` URLs. Next.js forwards them to the Django backend (see `Frontend/next.config.mjs`), so the browser never talks to Render directly and no CORS setup is needed. The backend address comes from the `BACKEND_URL` environment variable and defaults to `http://127.0.0.1:8000`.

## Project structure

```
├── Frontend/                     Next.js app
│   ├── next.config.mjs           /api/* proxy to the backend
│   └── src/app/                  pages: dashboard, stores, companies, store/[id],
│                                 report/[id], comparison/[a]/[b], product/[ean], search, upload
├── psi_project/                  Django project
│   ├── build.sh                  Render build: install, collectstatic, migrate, load sample data
│   ├── psi/
│   │   ├── models.py             data model
│   │   ├── api.py                all API views
│   │   ├── utils.py              XML report parser
│   │   └── management/commands/  populate_db, generate_sample_data
│   ├── psi_project/settings.py
│   └── sample_data/xml_reports/  88 example weekly reports
└── docs/screenshots/
```

## Running locally

You need **Python 3.11** (Django 3.2 does not run on Python 3.13 or newer) and **Node.js 18+**.

### 1. Backend

```bash
cd psi_project
python3.11 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py populate_db --noinput
DEBUG=True python manage.py runserver
```

The API is now at http://127.0.0.1:8000/api/dashboard/.

If your system only has a newer Python, [uv](https://docs.astral.sh/uv/) can create a 3.11 environment for you: `uv venv -p 3.11 venv`.

### 2. Frontend

In a second terminal:

```bash
cd Frontend
npm install
npm run dev
```

Open http://localhost:3000.

## Sample data

`sample_data/xml_reports/` holds 88 weekly reports (weeks 15–24 of 2024) for 12 stores of 6 companies, covering 18 products. Load them with:

```bash
python manage.py populate_db --noinput
```

| Command | What it does |
|---|---|
| `populate_db` | Deletes all companies, stores, products and reports, then loads every file in `sample_data/xml_reports/`. Asks for confirmation unless you pass `--noinput`. With `--if-empty` it does nothing when reports already exist. |
| `generate_sample_data` | Replaces the files in `sample_data/xml_reports/` with a new random set. Run `populate_db` afterwards to load them. |

## Uploading a report

The **Upload** page (or `POST /api/upload/` with a multipart `file` field) accepts XML in this format. `psi_project/test_upload_2.xml` is a working example.

```xml
<psi_report>
  <store_name>Tech Haven</store_name>
  <store_address>456 Tech Street, Techville 54321</store_address>
  <company_name>Tech Solutions Inc.</company_name>
  <week_number>26</week_number>
  <year>2024</year>
  <products>
    <product ean="1122334455667" sku="TH-LAP-001">
      <name>SuperFast Laptop 15"</name>
      <category>Laptops</category>
      <brand>Innovate</brand>
      <quantity_sold>5</quantity_sold>
      <unit_price>1299.99</unit_price>
    </product>
  </products>
</psi_report>
```

- Company, store, brand, category and product records are created automatically when they don't exist yet.
- Revenue is calculated as `quantity_sold × unit_price`.
- Uploading a second report for the same store, week and year is rejected (HTTP 409).
- The files in `sample_data/` have no `<company_name>`, so they can be loaded with `populate_db` but not through the Upload page.

## API

| Method | Endpoint | Returns |
|---|---|---|
| GET | `/api/dashboard/` | KPIs, top 10 products, sales by store, weekly and category chart data. Optional filters: `company`, `store`, `year`; sorting: `sort_by` (`company`, `store`, `revenue`, `quantity`) and `sort_order` (`asc`, `desc`). |
| GET | `/api/stores/` | All stores with total revenue and quantity |
| GET | `/api/companies/` | All companies with their number of stores |
| GET | `/api/store/<id>/` | One store and its weekly reports |
| GET | `/api/report/<id>/` | One weekly report with its product lines |
| GET | `/api/comparison/<id1>/<id2>/` | Product-by-product comparison of two reports |
| GET | `/api/product/<ean>/` | One product with its weekly sales history |
| GET | `/api/search/?q=<text>` | Up to 50 matching sales lines |
| POST | `/api/upload/` | Imports an XML report (multipart field `file`) |

## Data model

```mermaid
erDiagram
    Company ||--o{ Store : has
    Store ||--o{ WeeklyReport : sends
    WeeklyReport ||--o{ SalesData : contains
    Product ||--o{ SalesData : "sold in"
    Brand ||--o{ Product : makes
    Category ||--o{ Product : groups
```

- **WeeklyReport** is unique per store, week and year.
- **SalesData** holds `quantity_sold` and `total_revenue` for one product in one report.
- **Product** is identified by its EAN barcode.

## Deployment

### Backend on Render

Create a **Web Service** from this repository with:

| Setting | Value |
|---|---|
| Root Directory | `psi_project` |
| Build Command | `./build.sh` |
| Start Command | `gunicorn psi_project.wsgi:application` |

Environment variables:

| Variable | Value |
|---|---|
| `PYTHON_VERSION` | `3.11.11` |
| `SECRET_KEY` | any long random string |
| `DATABASE_URL` | optional — leave unset to use SQLite |

`build.sh` runs `migrate` and then `populate_db --noinput --if-empty` on every deploy, so the example data is always there:

- **Without `DATABASE_URL`** the SQLite database is created and filled during the build and shipped with it. Every restart starts from the same example data. Reports uploaded on the live site are lost on the next restart.
- **With `DATABASE_URL`** (PostgreSQL) the data is kept between deploys. The example data is only loaded while the database is empty.

### Frontend on Vercel

Import the repository with:

| Setting | Value |
|---|---|
| Root Directory | `Frontend` |
| Framework Preset | Next.js |
| Environment variable `BACKEND_URL` | your Render URL, e.g. `https://product-sales-inventory-project-psi.onrender.com` |

`BACKEND_URL` is read at build time, so **redeploy** after changing it.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| "Loading..." for up to a minute | The free Render backend is waking up. Wait, or keep it awake with an uptime monitor that requests `/api/search/` every 10 minutes. |
| Dashboard shows an error | Open `https://<your-render-url>/api/dashboard/` directly. A **500** means `build.sh` did not run — check the Render Build Command and redeploy. A **404** or redirect loop through Vercel means `BACKEND_URL` is wrong or the frontend was not redeployed after changing it. |
| Render build fails at `migrate` | `DATABASE_URL` points to a database that no longer exists (free Render PostgreSQL databases expire after 30 days). Remove the variable or create a new database. |
| `ModuleNotFoundError: No module named 'cgi'` | You are on Python 3.13+. Use Python 3.11. |
