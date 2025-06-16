# Project Setup Instructions

This guide provides step-by-step instructions for setting up and running this project from scratch on a new computer.

## Prerequisites

- Python 3.8 or newer
- `git` installed on your system

## 1. Clone the Repository

First, clone the project repository to your local machine:

```bash
git clone <your-repository-url>
cd psi_project
```

Replace `<your-repository-url>` with the actual URL of your Git repository.

## 2. Create and Activate a Virtual Environment

It is highly recommended to use a virtual environment to manage project dependencies. This keeps your global Python installation clean.

```bash
# Create a virtual environment named 'venv'
python3 -m venv venv

# Activate the virtual environment
# On macOS and Linux:
source venv/bin/activate

# On Windows:
.\venv\Scripts\activate
```

## 3. Install Dependencies

Install all the required Python packages using the `requirements.txt` file:

```bash
pip install -r requirements.txt
```

## 4. Create the Database

Django uses migrations to create and update the database schema. Run the following command to create the necessary tables:

```bash
python manage.py migrate
```

This will create a `db.sqlite3` file in your project directory, which is the default database for this setup.

## 5. Generate and Populate the Database

To fill the database with comprehensive sample data, you need to run two custom management commands.

First, generate the sample XML report files:

```bash
python manage.py generate_sample_data
```

Next, run the population script. This will clear any existing data and populate the database from the newly generated XML files. You will be asked for confirmation before it proceeds.

```bash
python manage.py populate_db
```

When prompted, type `y` and press Enter to confirm.

## 6. Run the Development Server

Your setup is now complete! You can run the Django development server to see the application in action:

```bash
python manage.py runserver
```

The application will be available at [http://127.0.0.1:8000](http://127.0.0.1:8000) in your web browser.
