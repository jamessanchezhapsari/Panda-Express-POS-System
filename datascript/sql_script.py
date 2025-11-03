import random
import datetime
import argparse
import psycopg2
from faker import Faker

# -------------------------
# CONFIG
# -------------------------
NUM_EMPLOYEES = 20
TARGET_REVENUE = 1_000_000  # edit to change total revenue target
START_DATE = datetime.date.today() - datetime.timedelta(weeks=52)
END_DATE = datetime.date.today()

# Panda Express Menu
MENU_ITEM_PRICES = [
    # Entrees
    ("Orange Chicken", 7.50, "entree"),
    ("Beijing Beef", 7.75, "entree"),
    ("Kung Pao Chicken", 7.25, "entree"),
    ("Mushroom Chicken", 7.25, "entree"),
    ("Broccoli Beef", 7.50, "entree"),
    ("SweetFire Chicken Breast", 7.25, "entree"),
    ("Grilled Teriyaki Chicken", 7.75, "entree"),
    ("Honey Walnut Shrimp", 8.95, "entree"),

    # Sides
    ("Fried Rice", 3.50, "side"),
    ("Chow Mein", 3.50, "side"),
    ("White Steamed Rice", 2.75, "side"),
    ("Brown Steamed Rice", 2.75, "side"),
    ("Super Greens", 3.25, "side"),

    # Appetizers
    ("Chicken Egg Roll", 2.25, "appetizer"),
    ("Veggie Spring Roll", 2.25, "appetizer"),
    ("Cream Cheese Rangoon", 2.25, "appetizer"),
    # Seasonal item
    ("Pumpkin Spice Spring Roll", 2.95, "appetizer", True),

    # Drinks
    ("Fountain Drink", 1.99, "drink"),
    ("Bottled Water", 1.50, "drink"),

    # Dessert
    ("Fortune Cookie", 0.50, "dessert"),
]


# Combo definitions (similar to Panda Express)
COMBO_TYPES = {
    1: {"name": "Bowl", "entrees": 1, "sides": 1, "base_price": 7.50},
    2: {"name": "Plate", "entrees": 2, "sides": 1, "base_price": 9.50},
    3: {"name": "Bigger Plate", "entrees": 3, "sides": 1, "base_price": 11.50},
    4: {"name": "Family Meal", "entrees": 3, "sides": 2, "base_price": 29.00}
}

PAYMENT_TYPES = ["cash", "card", "mobile"]

# -------------------------
# PEAK MODELING
# -------------------------
SEMESTER_START_PEAK = (8, 25)   # August 25
BIG_GAME_PEAK = (10, 12)        # October 12

def get_base_order_count(day: datetime.date) -> int:
    """Baseline orders per day with peak adjustments."""
    base = random.randint(150, 250)
    if day.weekday() == 5 and 9 <= day.month <= 12:  # Game days (Sat, Sep–Dec)
        base *= 1.8
    if (day.month == 8 and 15 <= day.day <= 31) or (day.month == 1 and 10 <= day.day <= 25):  # Semester start
        base *= 2.0
    # Explicit PEAK DAYS
    if (day.month, day.day) == SEMESTER_START_PEAK:
        base *= 10
    if (day.month, day.day) == BIG_GAME_PEAK:
        base *= 10
    if random.random() < 0.05:  # Random surges
        base *= 1.5
    return int(base)

def get_order_time(day: datetime.date) -> datetime.datetime:
    """Generate realistic order times (lunch/dinner peaks)."""
    roll = random.random()
    if roll < 0.5:  # Lunch peak
        hour = random.randint(11, 13)
    elif roll < 0.8:  # Dinner peak
        hour = random.randint(18, 20)
    else:  # Off-peak
        hour = random.choice([10, 14, 15, 16, 17, 21])
    return datetime.datetime.combine(day, datetime.time(hour, random.randint(0, 59), random.randint(0, 59)))

def generate_sql_files():
    fake = Faker()
    # -------------------------
    # GENERATE SQL
    # -------------------------
    employees, menu_items, inventory, current_employee = [], [], [], []
    orders, order_combos, combo_items, payments, combo_type_inserts = [], [], [], [], []
    inventory_restocks = []

    # Generate random 5-digit employee IDs (excluding 99999 for admin)
    employee_ids = set()
    while len(employee_ids) < NUM_EMPLOYEES:
        eid = random.randint(10000, 99998)  # 5-digit numbers excluding 99999
        employee_ids.add(eid)

    employee_ids = list(employee_ids)

    # Generate employees with limited roles
    roles = ["cashier", "cook", "manager"]
    for i, eid in enumerate(employee_ids):
        role = random.choice(roles)
        name = fake.name().replace("'", "''")  # Escape quotes for SQL
        employees.append(
            f"INSERT INTO employee (id, name, role) VALUES ({eid}, '{name}', '{role}');"
        )

    # Add the special admin employee
    employees.append(f"INSERT INTO employee (id, name, role) "
                     f"VALUES (99999, 'admin', 'admin');")

    # Menu Items - Generate 4-digit random IDs
    menu_item_ids = {}
    used_menu_ids = set()

    for i, item in enumerate(MENU_ITEM_PRICES):
        # Check if this is the seasonal item (has 4 elements)
        if len(item) == 4 and item[3] is True:
            name, price, category, _ = item
            start_date = "2025-10-01"
            end_date = "2025-11-30"
        else:
            name, price, category = item[:3]
            start_date = "2000-01-01"
            end_date = "9999-12-31"
        while True:
            mid = random.randint(1000, 9999)  # 4-digit numbers
            if mid not in used_menu_ids:
                used_menu_ids.add(mid)
                menu_item_ids[name] = mid
                break

        menu_items.append(f"INSERT INTO menu_item (id, name, category, price, availability, start_date, end_date) "
                          f"VALUES ({mid}, '{name}', '{category}', {price}, TRUE, '{start_date}', '{end_date}');")

    # Inventory

    #### Fountain drink item could be many things like tea or coke,
    # how are we gonna link 1 fountain drink to inventory item?
    # Storing as "Fountain Drink" for now
    INVENTORY_ITEMS = [
        # Proteins
        ("Chicken", "protein", "lbs"),
        ("Beef", "protein", "lbs"),
        ("Shrimp", "protein", "lbs"),
        ("Eggs", "protein", "each"),

        # Vegetables
        ("Broccoli", "vegetable", "lbs"),
        ("Mushrooms", "vegetable", "lbs"),
        ("Peppers", "vegetable", "lbs"),
        ("Onions", "vegetable", "lbs"),
        ("Garlic", "vegetable", "lbs"),
        ("Ginger", "vegetable", "lbs"),
        ("Zucchini", "vegetable", "lbs"),
        ("Peas", "vegetable", "lbs"),
        ("Carrots", "vegetable", "lbs"),
        ("Green Onions", "vegetable", "lbs"),
        ("Cabbage", "vegetable", "lbs"),
        ("Celery", "vegetable", "lbs"),
        ("Kale", "vegetable", "lbs"),
        ("Pineapple", "vegetable", "lbs"),

        # Starches
        ("Rice", "starch", "lbs"),
        ("White Rice", "starch", "lbs"),
        ("Brown Rice", "starch", "lbs"),
        ("Noodles", "starch", "lbs"),
        ("Flour/Cornstarch", "starch", "lbs"),
        ("Spring Roll Wrappers", "starch", "each"),
        ("Wonton Wrappers", "starch", "each"),

        # Sauces
        ("Soy Sauce", "sauce", "oz"),
        ("Teriyaki Sauce", "sauce", "oz"),
        ("Sweet & Sour Sauce", "sauce", "oz"),
        ("Orange Sauce", "sauce", "oz"),
        ("Honey Sauce", "sauce", "oz"),

        # Nuts & Condiments
        ("Peanuts", "garnish/nuts", "oz"),
        ("Walnuts", "garnish/nuts", "oz"),
        ("Honey", "condiment", "oz"),
        ("Cooking Oil", "condiment", "oz"),
        ("Cream Cheese", "condiment", "oz"),

        # Drinks & Dessert
        ("Fountain Drink", "drink", "oz"),
        ("Bottled Water", "drink", "each"),
        ("Fortune Cookies", "dessert", "each"),

        # Packaging
        ("Napkins", "packaging", "each"),
        ("Cups", "packaging", "each"),
        ("To-Go Boxes", "packaging", "each"),
    ]

    # Inventory - Generate 4-digit random IDs and reasonable reorder thresholds
    inventory_item_ids = {}
    used_inventory_ids = set()

    # Define reasonable reorder thresholds by category
    reorder_thresholds = {
        "protein": 50,      # lbs - need to reorder when 50 lbs remaining
        "vegetable": 30,    # lbs - vegetables spoil faster, lower threshold
        "starch": 100,      # lbs - rice, noodles, flour - bulk items
        "sauce": 20,        # oz - sauces last longer but need consistency
        "garnish/nuts": 15, # oz - nuts and garnishes
        "condiment": 25,    # oz - cooking oil, honey, etc.
        "drink": 50,        # each/oz - fountain drinks and water
        "dessert": 100,     # each - fortune cookies
        "packaging": 200    # each - napkins, cups, boxes
    }

    inventory_initial_data = []  # Store for restock history generation

    for i, (name, category, unit) in enumerate(INVENTORY_ITEMS):
        while True:
            iid = random.randint(1000, 9999)  # 4-digit numbers
            if iid not in used_inventory_ids:
                used_inventory_ids.add(iid)
                inventory_item_ids[name] = iid
                break

        # Set reasonable reorder threshold based on category
        threshold = reorder_thresholds.get(category, 50)  # default to 50 if category not found

        # Adjust quantity to be reasonable for the threshold
        if unit == "each":
            quantity = random.randint(threshold * 5, threshold * 20)  # 5-20x the threshold
        elif unit == "lbs":
            quantity = random.randint(threshold * 3, threshold * 10)  # 3-10x the threshold
        else:  # oz
            quantity = random.randint(threshold * 4, threshold * 15)  # 4-15x the threshold

        inventory_initial_data.append((iid, name, quantity, category, unit, threshold))

    # Generate restock history over the past year
    restock_id = 1
    for iid, name, initial_qty, category, unit, threshold in inventory_initial_data:
        # Simulate consumption and restocks over the year
        current_qty = initial_qty
        restock_date = START_DATE + datetime.timedelta(days=random.randint(0, 30))

        # Generate 8-15 restocks per item over the year
        num_restocks = random.randint(8, 15)

        for _ in range(num_restocks):
            # Move forward 20-35 days
            days_forward = random.randint(20, 35)
            restock_date += datetime.timedelta(days=days_forward)

            if restock_date > END_DATE:
                break

            # Restock quantity: 2-5x the threshold
            restock_qty = random.randint(int(threshold * 2), int(threshold * 5))
            current_qty += restock_qty

            # Add restock record
            restock_time = datetime.datetime.combine(
                restock_date,
                datetime.time(random.randint(6, 10), random.randint(0, 59))
            )
            inventory_restocks.append(
                f"INSERT INTO inventory_restock (id, inventory_id, quantity, restock_timestamp) "
                f"VALUES ({restock_id}, {iid}, {restock_qty}, '{restock_time}');"
            )
            restock_id += 1

            # Simulate consumption between restocks
            consumption = random.randint(int(threshold * 1.5), int(restock_qty * 1.2))
            current_qty -= consumption

        inventory.append(f"INSERT INTO inventory (id, name, quantity, category, unit, reorder_threshold) "
                         f"VALUES ({iid}, '{name}', {max(0, current_qty)}, '{category}', '{unit}', {threshold});")

    # Now force 1-2 items to be below reorder threshold
    items_to_deplete = random.sample(inventory_initial_data, random.randint(1, 2))

    for iid, name, _, category, unit, threshold in items_to_deplete:
        # Find and replace the inventory entry for this item
        low_qty = random.randint(int(threshold * 0.1), int(threshold * 0.8))  # 10-80% of threshold

        # Remove old entry
        inventory = [inv for inv in inventory if f"VALUES ({iid}," not in inv]

        # Add new entry with low quantity
        inventory.append(f"INSERT INTO inventory (id, name, quantity, category, unit, reorder_threshold) "
                         f"VALUES ({iid}, '{name}', {low_qty}, '{category}', '{unit}', {threshold});")

        print(f"⚠️  Low stock alert: '{name}' has {low_qty} {unit} (threshold: {threshold} {unit})")

    # Combo Types
    for cid, details in COMBO_TYPES.items():
        combo_type_inserts.append(
            f"INSERT INTO combo_type (id, name, num_entrees, num_sides, base_price) "
            f"VALUES ({cid}, '{details['name']}', {details['entrees']}, {details['sides']}, {details['base_price']});"
        )

    # menu_item_ingredients Junction table
    # Junction table inserts: menu_item_ingredient
    menu_item_ingredients = []

    # Map each menu item to its ingredients
    MENU_ITEM_TO_INGREDIENTS = {
        "Orange Chicken": [
            ("Chicken", 0.25, "lbs"),
            ("Peppers", 0.05, "lbs"),
            ("Onions", 0.05, "lbs"),
            ("Orange Sauce", 2, "oz"),
            ("Cooking Oil", 1, "oz"),
        ],
        "Beijing Beef": [
            ("Beef", 0.25, "lbs"),
            ("Peppers", 0.05, "lbs"),
            ("Onions", 0.05, "lbs"),
            ("Sweet & Sour Sauce", 2, "oz"),
            ("Cooking Oil", 1, "oz"),
        ],
        "Kung Pao Chicken": [
            ("Chicken", 0.25, "lbs"),
            ("Peppers", 0.05, "lbs"),
            ("Zucchini", 0.05, "lbs"),
            ("Garlic", 0.02, "lbs"),
            ("Peanuts", 1, "oz"),
            ("Soy Sauce", 2, "oz"),
        ],
        "Mushroom Chicken": [
            ("Chicken", 0.25, "lbs"),
            ("Mushrooms", 0.05, "lbs"),
            ("Zucchini", 0.05, "lbs"),
            ("Soy Sauce", 2, "oz"),
        ],
        "Broccoli Beef": [
            ("Beef", 0.25, "lbs"),
            ("Broccoli", 0.1, "lbs"),
            ("Garlic", 0.02, "lbs"),
            ("Soy Sauce", 2, "oz"),
        ],
        "SweetFire Chicken Breast": [
            ("Chicken", 0.25, "lbs"),
            ("Pineapple", 0.05, "lbs"),
            ("Peppers", 0.05, "lbs"),
            ("Sweet & Sour Sauce", 2, "oz"),
        ],
        "Grilled Teriyaki Chicken": [
            ("Chicken", 0.3, "lbs"),
            ("Teriyaki Sauce", 3, "oz"),
        ],
        "Honey Walnut Shrimp": [
            ("Shrimp", 0.25, "lbs"),
            ("Walnuts", 1, "oz"),
            ("Honey Sauce", 2, "oz"),
            ("Cooking Oil", 1, "oz"),
        ],
        "Fried Rice": [
            ("Rice", 0.25, "lbs"),
            ("Peas", 0.05, "lbs"),
            ("Carrots", 0.05, "lbs"),
            ("Green Onions", 0.02, "lbs"),
            ("Eggs", 1, "each"),
            ("Soy Sauce", 2, "oz"),
            ("Cooking Oil", 1, "oz"),
        ],
        "Chow Mein": [
            ("Noodles", 0.25, "lbs"),
            ("Cabbage", 0.05, "lbs"),
            ("Celery", 0.05, "lbs"),
            ("Onions", 0.05, "lbs"),
            ("Soy Sauce", 2, "oz"),
            ("Cooking Oil", 1, "oz"),
        ],
        "White Steamed Rice": [
            ("White Rice", 0.25, "lbs"),
        ],
        "Brown Steamed Rice": [
            ("Brown Rice", 0.25, "lbs"),
        ],
        "Super Greens": [
            ("Broccoli", 0.05, "lbs"),
            ("Kale", 0.05, "lbs"),
            ("Cabbage", 0.05, "lbs"),
        ],
        "Chicken Egg Roll": [
            ("Chicken", 0.1, "lbs"),
            ("Cabbage", 0.05, "lbs"),
            ("Carrots", 0.05, "lbs"),
            ("Spring Roll Wrappers", 1, "each"),
            ("Cooking Oil", 1, "oz"),
        ],
        "Veggie Spring Roll": [
            ("Cabbage", 0.05, "lbs"),
            ("Carrots", 0.05, "lbs"),
            ("Spring Roll Wrappers", 1, "each"),
            ("Cooking Oil", 1, "oz"),
        ],
        "Cream Cheese Rangoon": [
            ("Cream Cheese", 0.05, "lbs"),
            ("Wonton Wrappers", 1, "each"),
            ("Cooking Oil", 1, "oz"),
        ],
        "Fountain Drink": [
            ("Fountain Drink", 16, "oz"),
            ("Cups", 1, "each"),
        ],
        "Bottled Water": [
            ("Bottled Water", 1, "each"),
        ],
        "Fortune Cookie": [
            ("Fortune Cookies", 1, "each"),
        ],
    }

    ingid = 1
    for item in MENU_ITEM_PRICES:
        name, price, category = item[:3]
        if name not in MENU_ITEM_TO_INGREDIENTS:  # just in case
            continue

        mid = menu_item_ids[name]  # Get the random 4-digit ID

        for inv_name, qty, unit in MENU_ITEM_TO_INGREDIENTS[name]:
            # Find inventory_id from our generated random IDs
            if inv_name not in inventory_item_ids:
                print(f"Inventory item '{inv_name}' not found for menu item '{name}'")
                continue

            iid = inventory_item_ids[inv_name]

            menu_item_ingredients.append(
                f"INSERT INTO menu_item_ingredient (id, menu_item_id, inventory_id, quantity, unit) "
                f"VALUES ({ingid}, {mid}, {iid}, {qty}, '{unit}');"
            )
            ingid += 1


    # Orders & Combos
    oid, ocid, ciid = 1, 1, 1
    day = START_DATE
    total_revenue = 0
    days_data = []

    # First pass: collect base orders + revenue estimates
    while day <= END_DATE:
        order_count = get_base_order_count(day)
        days_data.append((day, order_count))
        day += datetime.timedelta(days=1)

    # Scale factor to hit ~ $1M
    avg_combo_price = sum([c["base_price"] for c in COMBO_TYPES.values()]) / len(COMBO_TYPES)
    est_revenue = sum(count * avg_combo_price for _, count in days_data)
    scale = TARGET_REVENUE / est_revenue

    # Second pass: generate actual SQL
    all_employee_ids = employee_ids + [99999]  # Include all employees including admin
    for (day, base_orders) in days_data:
        scaled_orders = int(base_orders * scale)  # scaled to target $1M
        for _ in range(scaled_orders):
            eid = random.choice(all_employee_ids)
            ts = get_order_time(day)

            combo_id = random.choice(list(COMBO_TYPES.keys()))
            combo = COMBO_TYPES[combo_id]
            total_price = combo["base_price"]

            # Fill Combo with items - use our random menu item IDs
            entree_items = [(menu_item_ids[item[0]], item[0], item[1], item[2]) for item in MENU_ITEM_PRICES if item[2] == "entree"]
            side_items = [(menu_item_ids[item[0]], item[0], item[1], item[2]) for item in MENU_ITEM_PRICES if item[2] == "side"]

            entrees = random.sample([mid for mid, _, _, _ in entree_items], combo["entrees"])
            sides = random.sample([mid for mid, _, _, _ in side_items], combo["sides"])

            for mid in entrees:
                combo_items.append(f"INSERT INTO combo_item (id, combo_id, menu_item_id, item_type) "
                                   f"VALUES ({ciid}, {ocid}, {mid}, 'entree');")
                ciid += 1
            for mid in sides:
                combo_items.append(f"INSERT INTO combo_item (id, combo_id, menu_item_id, item_type) "
                                   f"VALUES ({ciid}, {ocid}, {mid}, 'side');")
                ciid += 1
            # add ons have random chance to be in combo
            for category in ["appetizer", "drink", "dessert"]:
                if random.random() < 0.3:
                    category_items = [(menu_item_ids[item[0]], item[0], item[1], item[2]) for item in MENU_ITEM_PRICES if item[2] == category]
                    if category_items:
                        mid_choice, name, price, _ = random.choice(category_items)
                        total_price += price

                    combo_items.append(f"INSERT INTO combo_item (id, combo_id, menu_item_id, item_type) "
                                   f"VALUES ({ciid}, {ocid}, {mid_choice}, '{category}');")
                    ciid += 1

            orders.append(f"INSERT INTO \"order\" (id, employee_id, order_type, total_price, order_status, order_timestamp) "
                          f"VALUES ({oid}, {eid}, {random.randint(1,3)}, {round(total_price,2)}, 'completed', '{ts}');")

            order_combos.append(f"INSERT INTO order_combo (id, order_id, combo_type_id, price) "
                                f"VALUES ({ocid}, {oid}, {combo_id}, {round(total_price,2)});")

            payments.append(f"INSERT INTO payment (id, order_id, payment_type, amount, timestamp) "
                            f"VALUES ({oid}, {oid}, '{random.choice(PAYMENT_TYPES)}', {round(total_price,2)}, '{ts}');")

            total_revenue += total_price
            oid += 1
            ocid += 1

    # Generate app_user table entries
    app_users = []

    # Regular employees - generate passwords based on their employee ID
    for eid in employee_ids:
        # Find the employee's name and role
        employee_info = None
        for emp_sql in employees[:-1]:  # All except the admin
            if f"VALUES ({eid}," in emp_sql:
                parts = emp_sql.split("'")
                name = parts[1]
                role = parts[3]
                employee_info = (name, role)
                break

        if employee_info:
            name, role = employee_info
            password = f"pass{eid}"  # Simple password based on employee ID
            app_users.append(f"INSERT INTO app_user (employee_id, name, role, password) "
                           f"VALUES ({eid}, '{name}', '{role}', '{password}');")

    # Special admin user
    app_users.append(f"INSERT INTO app_user (employee_id, name, role, password) "
                     f"VALUES (99999, 'admin', 'admin', 'admin');")

    # -------------------------
    # SAVE FILES
    # -------------------------
    create_table_statements = {
        "employees.sql": """DROP TABLE IF EXISTS employee CASCADE;
CREATE TABLE IF NOT EXISTS employee (
    id BIGINT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(50),
    active BOOLEAN NOT NULL DEFAULT TRUE
);
""",
        "menu_items.sql": """DROP TABLE IF EXISTS menu_item CASCADE;
CREATE TABLE IF NOT EXISTS menu_item (
    id BIGINT PRIMARY KEY,
    name VARCHAR(100),
    category VARCHAR(50),
    price DECIMAL(10,2),
    availability BOOLEAN DEFAULT TRUE,
    start_date DATE DEFAULT '2000-01-01',
    end_date DATE DEFAULT '9999-12-31'
);
""",
        "inventory.sql": """DROP TABLE IF EXISTS inventory CASCADE;
CREATE TABLE IF NOT EXISTS inventory (
    id BIGINT PRIMARY KEY,
    name VARCHAR(100),
    quantity NUMERIC(10,2),
    category VARCHAR(50),
    unit VARCHAR(20),
    reorder_threshold INT,
    availability BOOLEAN DEFAULT TRUE
);
""",
        "inventory_restock.sql": """DROP TABLE IF EXISTS inventory_restock CASCADE;
CREATE TABLE IF NOT EXISTS inventory_restock (
    id BIGINT PRIMARY KEY,
    inventory_id BIGINT REFERENCES inventory(id),
    quantity NUMERIC(10,2) NOT NULL,
    restock_timestamp TIMESTAMP NOT NULL
);
""",
        "combo_types.sql": """DROP TABLE IF EXISTS combo_type CASCADE;
CREATE TABLE IF NOT EXISTS combo_type (
    id BIGINT PRIMARY KEY,
    name VARCHAR(50),
    num_entrees INT,
    num_sides INT,
    base_price DECIMAL(10,2)
);
""",
        "orders.sql": """DROP TABLE IF EXISTS "order" CASCADE;
CREATE TABLE IF NOT EXISTS "order" (
    id BIGINT PRIMARY KEY,
    employee_id BIGINT REFERENCES employee(id),
    order_type INT,
    total_price DECIMAL(10,2),
    order_status VARCHAR(20),
    order_timestamp TIMESTAMP
);
""",
        "order_combos.sql": """DROP TABLE IF EXISTS order_combo CASCADE;
CREATE TABLE IF NOT EXISTS order_combo (
    id BIGINT PRIMARY KEY,
    order_id BIGINT REFERENCES "order"(id),
    combo_type_id BIGINT REFERENCES combo_type(id),
    price DECIMAL(10,2)
);
""",
        "combo_items.sql": """DROP TABLE IF EXISTS combo_item CASCADE;
CREATE TABLE IF NOT EXISTS combo_item (
    id BIGINT PRIMARY KEY,
    combo_id BIGINT REFERENCES order_combo(id),
    menu_item_id BIGINT REFERENCES menu_item(id),
    item_type VARCHAR(20)
);
""",
        "payments.sql": """DROP TABLE IF EXISTS payment CASCADE;
CREATE TABLE IF NOT EXISTS payment (
    id BIGINT PRIMARY KEY,
    order_id BIGINT REFERENCES "order"(id),
    payment_type VARCHAR(20),
    amount DECIMAL(10,2),
    timestamp TIMESTAMP
);
""",
        "menu_item_ingredient.sql": """ DROP TABLE IF EXISTS menu_item_ingredient CASCADE;
CREATE TABLE menu_item_ingredient (
    id SERIAL PRIMARY KEY,
    menu_item_id INT NOT NULL REFERENCES menu_item(id),
    inventory_id INT NOT NULL REFERENCES inventory(id),
    quantity NUMERIC(10,2) NOT NULL,
    unit VARCHAR(50) NOT NULL
);
""",

    "current_employee.sql": """ DROP TABLE IF EXISTS current_employee CASCADE;
CREATE TABLE current_employee (
    id BIGINT REFERENCES employee(id),
    timestamp TIMESTAMP NOT NULL DEFAULT NOW()
);
""",

    "app_user.sql": """ DROP TABLE IF EXISTS app_user CASCADE;
CREATE TABLE app_user (
    employee_id INT NOT NULL REFERENCES employee(id),
    name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL,
    password VARCHAR(100) NOT NULL
);
""",
    }

    with open("employees.sql", "w") as f:
        f.write(create_table_statements["employees.sql"] + "\n" + "\n".join(employees))
    with open("menu_items.sql", "w") as f:
        f.write(create_table_statements["menu_items.sql"] + "\n" + "\n".join(menu_items))
    with open("inventory.sql", "w") as f:
        f.write(create_table_statements["inventory.sql"] + "\n" + "\n".join(inventory))
    with open("inventory_restock.sql", "w") as f:
        f.write(create_table_statements["inventory_restock.sql"] + "\n" + "\n".join(inventory_restocks))
    with open("combo_types.sql", "w") as f:
        f.write(create_table_statements["combo_types.sql"] + "\n" + "\n".join(combo_type_inserts))
    with open("orders.sql", "w") as f:
        f.write(create_table_statements["orders.sql"] + "\n" + "\n".join(orders))
    with open("order_combos.sql", "w") as f:
        f.write(create_table_statements["order_combos.sql"] + "\n" + "\n".join(order_combos))
    with open("combo_items.sql", "w") as f:
        f.write(create_table_statements["combo_items.sql"] + "\n" + "\n".join(combo_items))
    with open("payments.sql", "w") as f:
        f.write(create_table_statements["payments.sql"] + "\n" + "\n".join(payments))
    with open("menu_item_ingredient.sql", "w") as f:
        f.write(create_table_statements["menu_item_ingredient.sql"] + "\n" + "\n".join(menu_item_ingredients))
    with open("menu_item_ingredient.sql", "a") as f: # fixes issue when editing menu item ingredient thru Edit Ingredient button in Manager 
        f.write("\nSELECT setval(pg_get_serial_sequence('menu_item_ingredient', 'id'), COALESCE(MAX(id), 1)) FROM menu_item_ingredient;\n")
    with open("current_employee.sql", "w") as f:
        f.write(create_table_statements["current_employee.sql"] + "\n" + "\n".join(current_employee))
    with open("app_user.sql", "w") as f:
        f.write(create_table_statements["app_user.sql"] + "\n" + "\n".join(app_users))

    print(f"SQL files generated! Final revenue ≈ ${round(total_revenue,2)}")
    print(f"Generated {len(inventory_restocks)} restock records over the past year.")

def load_data_to_db():
    # Database connection parameters - update as needed
    DB_PARAMS = {
        'host': 'csce-315-db.engr.tamu.edu',
        'port': 5432,
        'dbname': 'team_33_db',
        'user': 'team_33',
        'password': 'heavytoe33'
    }

    sql_files = [
        "employees.sql",
        "menu_items.sql",
        "inventory.sql",
        "inventory_restock.sql",
        "menu_item_ingredient.sql",
        "combo_types.sql",
        "orders.sql",
        "order_combos.sql",
        "combo_items.sql",
        "payments.sql",
        "current_employee.sql",
        "app_user.sql"
    ]

    try:
        conn = psycopg2.connect(**DB_PARAMS)
        cur = conn.cursor()
        for file in sql_files:
            with open(file, 'r') as f:
                sql = f.read()
                try:
                    cur.execute(sql)
                    conn.commit()
                    print(f"Loaded {file} successfully.")
                except Exception as e:
                    conn.rollback()
                    print(f"Error loading {file}: {e}")
                    raise
        cur.close()
        conn.close()
    except Exception as e:
        print(f"Database connection or execution error: {e}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generate or load Panda Express SQL data.")
    parser.add_argument("mode", choices=["generate", "load"], help="Mode to run the script in.")
    args = parser.parse_args()

    if args.mode == "generate":
        generate_sql_files()
    elif args.mode == "load":
        load_data_to_db()
