#!/usr/bin/env bash
# exit on error
set -o errexit

pip install -r requirements.txt

python manage.py collectstatic --no-input
python manage.py migrate

# Load the example XML reports from sample_data/ so the dashboard has data to show.
# --if-empty leaves an existing database (e.g. Postgres with uploaded reports) untouched.
python manage.py populate_db --noinput --if-empty
