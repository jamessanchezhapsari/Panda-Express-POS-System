import psycopg2
import random
from datetime import datetime, timedelta
from .constants import *   # contains all our item names, units, etc. "constant values"
from faker import Faker

fake = Faker()

conn = psycopg2.connect(auth_string)
cur = conn.cursor()

# Drop tables in reverse order of build
for table in drop_order:
    cur.execute(psycopg2.sql.SQL("DROP TABLE IF EXISTS {} CASCADE").format(psycopg2.sql.SQL(table)))

# INVENTORY table
cur.execute("""
CREATE TABLE IF NOT EXISTS inventory (
    inventory_id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    quantity_on_hand INTEGER NOT NULL CHECK (quantity_on_hand >= 0),
    reorder_threshold INTEGER NOT NULL CHECK (reorder_threshold >= 0),
    reorder_amount INTEGER NOT NULL CHECK (reorder_amount > 0),
    last_restocked TIMESTAMPTZ NULL,
    unit VARCHAR(30) NULL
)
""")

# Seed inventory items
for (name, unit) in INVENTORY_ITEMS:
    quantity_on_hand = random.randint(0, 100)
    reorder_threshold = random.randint(5, 20)
    reorder_amount = random.randint(10, 100)
    last_restocked = datetime.now() - timedelta(days=random.randint(0, 365))

    cur.execute(
        """
        INSERT INTO inventory
        (name, quantity_on_hand, reorder_threshold, reorder_amount, last_restocked, unit)
        VALUES (%s, %s, %s, %s, %s, %s)
        """,
        (name, quantity_on_hand, reorder_threshold, reorder_amount, last_restocked, unit)
    )

# CUSTOMER table
cur.execute(
    """
CREATE TABLE customer (
    customer_id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL
);
"""
)

for i in range(5000):
    fake_name = fake.unique.name()
    cur.execute("INSERT INTO customer (name) VALUES (%s)", (fake_name,))

# EMPLOYEE table
cur.execute(
    """
CREATE TABLE employee (
    employee_id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('cashier','manager')),
    shift VARCHAR(50) NOT NULL,
    salary DECIMAL(10,2) NOT NULL CHECK (salary >= 0)
);
"""
)

for (name, role, shift, salary) in EMPLOYEE_LIST:
    cur.execute(
        """
        INSERT INTO employee
        (name, role, shift, salary)
        VALUES (%s, %s, %s, %s)
        """,
        (name, role, shift, salary)
    )

# COMBO table
cur.execute(
    """
CREATE TABLE combo (
    combo_id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    combo_price DECIMAL(6,2) NOT NULL CHECK (combo_price >= 0),
    num_entrees INT NOT NULL CHECK (num_entrees >= 0),
    num_sides INT NOT NULL CHECK (num_sides >= 0)
);
"""
)

for (name, combo_price, num_entrees, num_sides) in COMBO_LIST:
    cur.execute(
        """
        INSERT INTO combo
        (name, combo_price, num_entrees, num_sides)
        VALUES (%s, %s, %s, %s)
        """,
        (name, combo_price, num_entrees, num_sides)
    )

# Finish
conn.commit()
cur.close()
conn.close()
