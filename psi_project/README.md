# PSI Project Documentation

## 1. Project Overview

This project is a sales data analysis and visualization platform. It allows for the import of weekly sales data from XML reports, processes and stores this data in a structured database, and provides a web-based dashboard to visualize key performance indicators (KPIs), sales trends, and other relevant metrics.

The backend is built with Django and Django REST Framework, providing a robust API to the frontend. The system is designed to handle data from multiple companies and their respective stores.

## 2. Database Structure

The application's database is designed to store information about companies, stores, products, and their weekly sales performance. The schema is organized into several related models:

### Database Schema

```
+----------------+      +-----------------+      +-----------------+
|    Company     |      |      Store      |      |  WeeklyReport   |
+----------------+      +-----------------+      +-----------------+
| id (PK)        |      | id (PK)         |      | id (PK)         |
| name (Unique)  |----->| company (FK)    |----->| store (FK)      |
+----------------+      | name            |      | week_number     |
                      | address         |      | year            |
                      +-----------------+      +-----------------+
                                                     |
                                                     v
                                             +-----------------+
                                             |    SalesData    |
                                             +-----------------+
                                             | id (PK)         |
                                             | report (FK)     |
+----------------+      +-----------------+      | product (FK)    |
|     Brand      |      |    Category     |      | quantity_sold   |
+----------------+      +-----------------+      | total_revenue   |
| id (PK)        |      | id (PK)         |      +-----------------+
| name (Unique)  |      | name (Unique)   |                |
+----------------+      +-----------------+                |
       ^                       ^                           |
       |                       |                           |
       +-----------------------+---------------------------+
                               |                           
                               v                           
                       +-----------------+
                       |     Product     |
                       +-----------------+
                       | id (PK)         |
                       | ean (Unique)    |
                       | sku (Unique)    |
                       | name            |
                       | brand (FK)      |
                       | category (FK)   |
                       +-----------------+
```

### Model Descriptions
*   **`Company`**: Stores high-level information about a company.
*   **`Store`**: Represents a physical or online store belonging to a `Company`.
*   **`Brand`**: Stores product brand information.
*   **`Category`**: Stores product category information.
*   **`Product`**: Contains details for each unique product, linked to a `Brand` and `Category`.
*   **`WeeklyReport`**: Represents a sales report for a specific `Store` for a given week and year.
*   **`SalesData`**: The core table that stores the sales figures for each `Product` in a `WeeklyReport`.

## 3. Application Logic

The backend exposes several API endpoints to provide data to the frontend dashboard. The main logic resides in `psi/api.py`.

### Key Calculations

*   **Total Revenue**: The application calculates total revenue by summing the `total_revenue` field from the `SalesData` table. This can be filtered by company, store, or year. The calculation is performed at the database level for efficiency using Django's `Sum` aggregation function.
*   **Other KPIs**: Similar aggregation techniques are used to calculate other Key Performance Indicators (KPIs) like total quantity sold, store count, and product count.

### Main API Endpoints

*   **`GET /api/dashboard/`**: This is the primary endpoint for the main dashboard. It returns a JSON object containing:
    *   KPIs (total revenue, quantity sold, etc.).
    *   Top 10 best-selling products.
    *   Sales data aggregated by store.
    *   Data for weekly performance charts (revenue and quantity over time).
    *   Data for revenue by category charts.
    *   Filter options (available companies, stores, and years).

*   **`GET /api/stores/`**: Lists all stores with their total revenue and quantity sold.
*   **`GET /api/companies/`**: Lists all companies and the number of stores associated with each.
*   **`GET /api/stores/<int:store_id>/`**: Provides detailed information for a single store, including its weekly reports.
*   **`GET /api/reports/compare/<int:report_id1>/<int:report_id2>/`**: Compares sales data between two specific weekly reports.

## 4. Data Import

The data import process is initiated by an API endpoint but relies on a utility function for processing.

1.  **Upload Handling (`psi/api.py`)**: The `upload_xml_report_api` view in `api.py` receives the uploaded XML file. It parses the file to extract high-level details like store, company, and week number to create a `WeeklyReport` instance.

2.  **Data Processing (`psi/utils.py`)**: The `api` view then calls the `process_xml_file` function from `utils.py`, passing it the newly created report object and the XML file. This utility function is responsible for the detailed work of parsing all product entries and populating the `SalesData` table in the database.

### XML Structure

The importer expects an XML file with the following structure:

```xml
<report>
    <products>
        <product ean="1234567890123" sku="SKU001">
            <name>Product Name</name>
            <category>Product Category</category>
            <brand>Product Brand</brand>
            <quantity_sold>100</quantity_sold>
            <unit_price>19.99</unit_price>
        </product>
        <!-- More product elements... -->
    </products>
</report>
```

### Import Process

1.  When an XML is uploaded for a `WeeklyReport`, existing `SalesData` for that report is deleted.
2.  The XML is parsed, and for each product:
    *   `Brand` and `Category` are retrieved or created.
    *   The `Product` is updated or created.
    *   `total_revenue` is calculated (`quantity_sold` * `unit_price`).
    *   A `SalesData` record is created.
3.  The process is transactional to ensure data integrity.

## 5. Request Flow Example (`/api/stores/`)

This illustrates the journey of a request from the user's browser to the database and back:

1.  **Frontend**: A component in `page.tsx` makes a `fetch` request to the `/api/stores/` endpoint.
2.  **Next.js Proxy**: The `next.config.mjs` file is configured to proxy requests from `/api/*` to the Django backend at `http://127.0.0.1:8000/api/*`.
3.  **Django Project (psi_project)**: The main `urls.py` receives the request and forwards it to the `psi` app's URL configuration.
4.  **Django App (psi)**: The `psi/urls.py` file matches the `stores/` pattern and routes the request to the `store_list_api` view.
5.  **View Logic**: The `store_list_api` view queries the `Store` model, annotates it with sales data, serializes the result, and returns it as a `JsonResponse`.



## 7. Future Enhancements

Here are some planned improvements for the project:

*   **Data Backup**: Implement a robust backup strategy for the database to prevent data loss.
*   **Soft Deletes for Stores**: Add an `is_active` boolean field to the `Store` model. This will allow stores to be marked as inactive without deleting their historical data, which is crucial for reporting.
*   **Multi-Report Comparison**: Enhance the comparison feature to allow selecting and comparing more than two XML reports simultaneously.
*   **Advanced Analytics**: Introduce more sophisticated analytics, such as trend analysis, forecasting, and anomaly detection.
*   **User-Initiated Asynchronous Data Import**: Implement a secure endpoint for authenticated users to upload their XML sales reports . Upon upload, the system will trigger an asynchronous background task to validate and process the file, importing the data into the database. This architecture provides immediate feedback to the user and ensures that large files can be processed efficiently without impacting application performance.









## 6. Setup and Installation

### Prerequisites

*   Python 3.8+
*   Node.js and npm (for the frontend)

### Backend Setup

```bash
# 1. Navigate to the backend project directory
cd /path/to/psinew/psi_project

# 2. Create and activate a virtual environment
python -m venv venv
source venv/bin/activate

# 3. Install Python dependencies
pip install -r requirements.txt

# 4. Run database migrations
python manage.py migrate

# 5. Run the development server
python manage.py runserver
# The backend will be available at http://127.0.0.1:8000
```

### Frontend Setup

```bash
# 1. Navigate to the frontend project directory
cd /path/to/psinew/frontend

# 2. Install JavaScript dependencies
npm install

# 3. Run the development server
npm run dev
# The frontend will be available at http://localhost:3000
```