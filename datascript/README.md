# Datascript Utilities

This folder contains scripts to generate seed data and load it into the project database.

## Prerequisites
- Python 3.10+
- Install dependencies:

```
pip install -r requirements.txt
```

## Modules
- `datascript/sql_script.py` – generates SQL files for data and can load them into the DB.
- `datascript/generate_tables.py` – creates base tables and seeds inventory/customers/employees/combos (simple path).
- `datascript/constants.py` – constants used by generate_tables.

## How to run

From the repository root (so imports resolve):

- Generate SQL files (1-year of sales data):
```
python -m datascript.sql_script generate
```

- Load generated SQL files into the database:
```
python -m datascript.sql_script load
```

- Create base tables and seed (inventory/customers/employees/combos):
```
python -m datascript.generate_tables
```

## Config
- Database credentials are referenced inside the scripts. Update them as needed for your environment.

## Notes
- psycopg2 and Faker are required. Use `psycopg2-binary` for local development.
- Ensure you run from repo root to resolve `datascript` imports.
- **Timestamps are generated in Central Time (America/Chicago)** to match the restaurant's operating hours (10 AM - 9 PM CST).
- If you regenerate data, all order and restock timestamps will be timezone-aware and correctly display in manager reports.
