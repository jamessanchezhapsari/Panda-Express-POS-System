import random
import datetime
import argparse
import psycopg2
import os
from faker import Faker
from zoneinfo import ZoneInfo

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
    ("Orange Chicken", 5.40, "entree", False),
    ("Beijing Beef", 5.40, "entree", False),
    ("Kung Pao Chicken", 5.40, "entree", False),
    ("Mushroom Chicken", 5.40, "entree", False),
    ("Broccoli Beef", 5.40, "entree", False),
    ("Honey Sesame Chicken Breast", 5.40, "entree", False),
    ("Grilled Teriyaki Chicken", 5.40, "entree", False),
    ("Honey Walnut Shrimp", 6.90, "entree", True),  # Premium item

    # Sides
    ("Fried Rice", 4.60, "side", False),
    ("Chow Mein", 4.60, "side", False),
    ("White Steamed Rice", 4.60, "side", False),
    ("Super Greens", 4.60, "side", False),

    # Appetizers
    ("Chicken Egg Roll", 2.10, "appetizer", False),
    ("Veggie Spring Roll", 2.10, "appetizer", False),
    ("Cream Cheese Rangoon", 2.10, "appetizer", False),
    # Seasonal item
    ("Gingerbread Cream Cheese Rangoon", 2.95, "appetizer", False, True),

    # Drinks
    ("Fountain Drink", 1.99, "drink", False),
    ("Bottled Water", 1.50, "drink", False),
]

# Premium entree charge
PREMIUM_CHARGE = 1.50


# Combo definitions (similar to Panda Express)
COMBO_TYPES = {
    1: {"name": "Bowl", "entrees": 1, "sides": 1, "base_price": 8.50},
    2: {"name": "Plate", "entrees": 2, "sides": 1, "base_price": 10.10},
    3: {"name": "Bigger Plate", "entrees": 3, "sides": 1, "base_price": 11.70},
    4: {"name": "Family Meal", "entrees": 3, "sides": 2, "base_price": 44.00},
    5: {"name": "A La Carte", "entrees": 0, "sides": 0, "base_price": 0.00}
}

PAYMENT_TYPES = ["cash", "card", "mobile"]
# Portion of orders that should come from the kiosk (no cashier/employee)
KIOSK_ORDER_SHARE = 0.35
KIOSK_ORDER_TYPE = 2  # matches kiosk endpoint default
# Cashier terminal order types (dine-in or to-go only - no online orders)
CASHIER_ORDER_TYPES = [1, 2]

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
    """Generate realistic order times (lunch/dinner peaks) in Central Time."""
    roll = random.random()
    if roll < 0.5:  # Lunch peak
        hour = random.randint(11, 13)
    elif roll < 0.8:  # Dinner peak
        hour = random.randint(18, 20)
    else:  # Off-peak
        hour = random.choice([10, 14, 15, 16, 17, 21])

    # Create timezone-aware datetime in Central Time
    naive_dt = datetime.datetime.combine(day, datetime.time(hour, random.randint(0, 59), random.randint(0, 59)))
    order_time = naive_dt.replace(tzinfo=ZoneInfo("America/Chicago"))

    # If this is today, ensure the order time is not in the future
    now = datetime.datetime.now(ZoneInfo("America/Chicago"))
    if day == datetime.date.today() and order_time > now:
        # Generate a time earlier today instead
        max_hour = now.hour
        if max_hour < 10:  # If it's too early, skip this order
            return None

        # Generate a time between 10 AM and current hour
        hour = random.randint(10, max_hour)
        if hour == max_hour:
            minute = random.randint(0, now.minute)
        else:
            minute = random.randint(0, 59)

        naive_dt = datetime.datetime.combine(day, datetime.time(hour, minute, random.randint(0, 59)))
        order_time = naive_dt.replace(tzinfo=ZoneInfo("America/Chicago"))

    return order_time

def generate_sql_files():
    fake = Faker()
    # -------------------------
    # GENERATE SQL
    # -------------------------
    employees, menu_items, inventory = [], [], []
    orders, order_combos, combo_items, payments, combo_type_inserts = [], [], [], [], []
    inventory_restocks = []

    # Store employee credentials for demo purposes
    employee_credentials = []
    used_pins = set()  # Track used PINs to ensure uniqueness

    def generate_unique_pin():
        """Generate a unique 6-digit PIN."""
        while True:
            pin = f"{random.randint(0, 999999):06d}"
            if pin not in used_pins:
                used_pins.add(pin)
                return pin

    # Generate employees with limited roles (now uses 6-digit PINs)
    # Add the special admin employee FIRST - will get ID 1
    admin_pin = "000000"
    used_pins.add(admin_pin)
    employees.append(f"INSERT INTO employee (name, role, pin) "
                     f"VALUES ('admin', 'admin', '{admin_pin}');")
    employee_credentials.append({
        'id': 1,
        'name': 'admin',
        'role': 'admin',
        'pin': admin_pin
    })

    # Add fixed demo employees with guaranteed roles (IDs 2, 3, 4)
    demo_employees = [
        (2, "Demo Manager", "manager", "111111"),
        (3, "Demo Cashier", "cashier", "222222"),
        (4, "Demo Cook", "cook", "333333"),
    ]
    for emp_id, name, role, pin in demo_employees:
        used_pins.add(pin)
        employees.append(
            f"INSERT INTO employee (name, role, pin) VALUES ('{name}', '{role}', '{pin}');"
        )
        employee_credentials.append({
            'id': emp_id,
            'name': name,
            'role': role,
            'pin': pin
        })

    # Generate random employees (IDs 5 through NUM_EMPLOYEES + 4)
    roles = ["cashier", "cook", "manager"]
    for i in range(NUM_EMPLOYEES):
        role = random.choice(roles)
        name = fake.name().replace("'", "''")  # Escape quotes for SQL
        emp_id = i + 5  # IDs start at 5 (1=admin, 2-4=demo employees)
        pin = generate_unique_pin()
        employees.append(
            f"INSERT INTO employee (name, role, pin) VALUES ('{name}', '{role}', '{pin}');"
        )
        employee_credentials.append({
            'id': emp_id,
            'name': name.replace("''", "'"),  # Unescape for display
            'role': role,
            'pin': pin
        })

    # Menu Items - Sequential IDs starting from 1
    menu_item_ids = {}
    premium_items = set()  # Track which items are premium

    for i, item in enumerate(MENU_ITEM_PRICES, start=1):
        # Parse item tuple - handle both regular and seasonal items
        is_seasonal = False
        if len(item) >= 5 and item[4] is True:
            # Seasonal item with 5 elements
            name, price, category, is_premium, _ = item
            is_seasonal = True
        elif len(item) == 4:
            # Regular item with 4 elements (name, price, category, is_premium)
            name, price, category, is_premium = item
        else:
            # Fallback for unexpected format
            name, price, category = item[:3]
            is_premium = False

        menu_item_ids[name] = i
        if is_premium:
            premium_items.add(i)

        # Set premium charge only for premium items (e.g., Honey Walnut Shrimp)
        premium_charge_value = PREMIUM_CHARGE if is_premium else 0

        menu_items.append(
            f"INSERT INTO menu_item (name, category, price, availability, is_seasonal, is_premium, premium_charge) "
            f"VALUES ('{name}', '{category}', {price}, TRUE, {str(is_seasonal).upper()}, {str(is_premium).upper()}, {premium_charge_value});"
        )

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

    # Inventory - Sequential IDs starting from 1 and reasonable reorder thresholds
    inventory_item_ids = {}
    inventory_category_by_name: dict[str, str] = {}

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

    for i, (name, category, unit) in enumerate(INVENTORY_ITEMS, start=1):
        inventory_item_ids[name] = i
        inventory_category_by_name[name] = category

        # Set reasonable reorder threshold based on category
        threshold = reorder_thresholds.get(category, 50)  # default to 50 if category not found

        # Adjust quantity to be reasonable for the threshold
        if unit == "each":
            quantity = random.randint(threshold * 5, threshold * 20)  # 5-20x the threshold
        elif unit == "lbs":
            quantity = random.randint(threshold * 3, threshold * 10)  # 3-10x the threshold
        else:  # oz
            quantity = random.randint(threshold * 4, threshold * 15)  # 4-15x the threshold

        inventory_initial_data.append((i, name, quantity, category, unit, threshold))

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

            # Add restock record with timezone-aware timestamp
            restock_hour = random.randint(6, 10)
            restock_minute = random.randint(0, 59)

            # Check if this is today and ensure time is not in the future
            if restock_date == datetime.date.today():
                now = datetime.datetime.now(ZoneInfo("America/Chicago"))
                # If the random time would be in the future, use an earlier time today
                if restock_hour > now.hour or (restock_hour == now.hour and restock_minute > now.minute):
                    if now.hour < 6:  # If current time is before 6 AM, skip this restock
                        continue
                    restock_hour = random.randint(6, min(now.hour, 10))
                    if restock_hour == now.hour:
                        restock_minute = random.randint(0, now.minute)

            restock_time = datetime.datetime.combine(
                restock_date,
                datetime.time(restock_hour, restock_minute)
            ).replace(tzinfo=ZoneInfo("America/Chicago"))

            inventory_restocks.append(
                f"INSERT INTO inventory_restock (inventory_id, quantity, restock_timestamp) "
                f"VALUES ({iid}, {restock_qty}, '{restock_time}');"
            )
            restock_id += 1

            # Simulate consumption between restocks
            consumption = random.randint(int(threshold * 1.5), int(restock_qty * 1.2))
            current_qty -= consumption

        inventory.append(f"INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) "
                         f"VALUES ('{name}', {max(0, current_qty)}, '{category}', '{unit}', {threshold});")

    # Now force 1-2 items to be below reorder threshold
    items_to_deplete = random.sample(inventory_initial_data, random.randint(1, 2))

    for iid, name, _, category, unit, threshold in items_to_deplete:
        # Find and replace the inventory entry for this item
        low_qty = random.randint(int(threshold * 0.1), int(threshold * 0.8))  # 10-80% of threshold

        # Remove old entry
        inventory = [inv for inv in inventory if f"VALUES ('{name}'" not in inv]

        # Add new entry with low quantity
        inventory.append(f"INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) "
                         f"VALUES ('{name}', {low_qty}, '{category}', '{unit}', {threshold});")

        print(f"⚠️  Low stock alert: '{name}' has {low_qty} {unit} (threshold: {threshold} {unit})")

    # Combo Types
    for cid, details in COMBO_TYPES.items():
        combo_type_inserts.append(
            f"INSERT INTO combo_type (name, num_entrees, num_sides, base_price) "
            f"VALUES ('{details['name']}', {details['entrees']}, {details['sides']}, {details['base_price']});"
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
                raise ValueError(f"Inventory item '{inv_name}' not found for menu item '{name}'")

            iid = inventory_item_ids[inv_name]
            inv_category = inventory_category_by_name.get(inv_name, "")

            # Guard: prevent drink inventory from being linked to non-drink menu items
            if category != "drink" and inv_category == "drink":
                raise ValueError(
                    f"Refusing to link drink inventory '{inv_name}' to non-drink menu item '{name}'"
                )

            menu_item_ingredients.append(
                f"INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) "
                f"VALUES ({mid}, {iid}, {qty}, '{unit}');"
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
    # Employee IDs: admin is 1, demo employees are 2-4, then 5 through NUM_EMPLOYEES+4 for random employees
    all_employee_ids = list(range(1, NUM_EMPLOYEES + 5))  # Include all employees including admin (ID 1) and demo (2-4)
    for (day, base_orders) in days_data:
        scaled_orders = int(base_orders * scale)  # scaled to target $1M
        for _ in range(scaled_orders):
            ts = get_order_time(day)

            # Skip this order if time is None (happens when it's too early in the day)
            if ts is None:
                continue

            # Decide kiosk vs cashier order origin
            is_kiosk_order = random.random() < KIOSK_ORDER_SHARE
            if is_kiosk_order:
                employee_id_value = "NULL"
                order_type_value = KIOSK_ORDER_TYPE
            else:
                employee_id_value = random.choice(all_employee_ids)
                order_type_value = random.choice(CASHIER_ORDER_TYPES)

            combo_id = random.choice(list(COMBO_TYPES.keys()))
            combo = COMBO_TYPES[combo_id]
            total_price = combo["base_price"]
            combo_price = combo["base_price"]  # Store the combo price before add-ons

            # Fill Combo with items - use our random menu item IDs
            entree_items = [(menu_item_ids[item[0]], item[0], item[1], item[2]) for item in MENU_ITEM_PRICES if item[2] == "entree"]
            side_items = [(menu_item_ids[item[0]], item[0], item[1], item[2]) for item in MENU_ITEM_PRICES if item[2] == "side"]

            entrees = random.sample([mid for mid, _, _, _ in entree_items], combo["entrees"])
            sides = random.sample([mid for mid, _, _, _ in side_items], combo["sides"])

            # Calculate premium charges for entrees
            premium_count = sum(1 for mid in entrees if mid in premium_items)
            premium_charge_total = premium_count * PREMIUM_CHARGE
            combo_price += premium_charge_total
            total_price += premium_charge_total

            # For A La Carte (combo_id 5), ensure at least one item is added
            if combo_id == 5:
                # A La Carte must have at least one item - pick a random category and add one
                addon_categories = ["appetizer", "drink", "dessert", "entree", "side"]
                chosen_category = random.choice(addon_categories)
                category_items = [(menu_item_ids[item[0]], item[0], item[1], item[2]) for item in MENU_ITEM_PRICES if item[2] == chosen_category]
                if category_items:
                    mid_choice, name, price, _ = random.choice(category_items)
                    total_price += price
                    combo_price = price  # For A La Carte, combo price is the item price

                    # Check if the A La Carte item is premium
                    is_premium_applied = mid_choice in premium_items
                    combo_items.append(f"INSERT INTO combo_item (combo_id, menu_item_id, item_type, is_premium_applied) "
                                       f"VALUES ({ocid}, {mid_choice}, '{chosen_category}', {str(is_premium_applied).upper()});")
                    ciid += 1
            else:
                # For regular combos (Bowl, Plate, Bigger Plate, Family Meal), add entrees and sides
                for mid in entrees:
                    is_premium_applied = mid in premium_items
                    combo_items.append(f"INSERT INTO combo_item (combo_id, menu_item_id, item_type, is_premium_applied) "
                                       f"VALUES ({ocid}, {mid}, 'entree', {str(is_premium_applied).upper()});")
                    ciid += 1
                for mid in sides:
                    combo_items.append(f"INSERT INTO combo_item (combo_id, menu_item_id, item_type, is_premium_applied) "
                                       f"VALUES ({ocid}, {mid}, 'side', FALSE);")
                    ciid += 1

            # Insert the main combo FIRST with its base price (not the total price with add-ons)
            # This must happen before add-ons so combo_id references are correct
            order_combos.append(f"INSERT INTO order_combo (order_id, combo_type_id, price) "
                                f"VALUES ({oid}, {combo_id}, {round(combo_price, 2)});")
            ocid += 1

            # Add-ons (appetizer, drink, dessert) are created as SEPARATE A La Carte combos
            # This keeps meal combos clean and add-ons properly tracked
            for category in ["appetizer", "drink", "dessert"]:
                if random.random() < 0.3:
                    category_items = [(menu_item_ids[item[0]], item[0], item[1], item[2]) for item in MENU_ITEM_PRICES if item[2] == category]
                    if category_items:
                        mid_choice, name, addon_price, _ = random.choice(category_items)
                        total_price += addon_price

                        # Create a new A La Carte order_combo for this add-on
                        order_combos.append(f"INSERT INTO order_combo (order_id, combo_type_id, price) "
                                            f"VALUES ({oid}, 5, {round(addon_price, 2)});")
                        combo_items.append(f"INSERT INTO combo_item (combo_id, menu_item_id, item_type, is_premium_applied) "
                                           f"VALUES ({ocid}, {mid_choice}, '{category}', FALSE);")
                        ciid += 1
                        ocid += 1

            # customer_id is NULL for all generated historical orders (both kiosk and cashier)
            # Real kiosk orders with logged-in customers will have customer_id populated at runtime
            orders.append(f"INSERT INTO \"order\" (employee_id, customer_id, order_type, total_price, order_status, order_timestamp) "
                          f"VALUES ({employee_id_value}, NULL, {order_type_value}, {round(total_price,2)}, 'completed', '{ts}');")

            payments.append(f"INSERT INTO payment (order_id, payment_type, amount, timestamp) "
                            f"VALUES ({oid}, '{random.choice(PAYMENT_TYPES)}', {round(total_price,2)}, '{ts}');")

            total_revenue += total_price
            oid += 1

    # -------------------------
    # SAVE FILES
    # -------------------------
    create_table_statements = {
        "employees.sql": """DROP TABLE IF EXISTS employee CASCADE;
CREATE TABLE IF NOT EXISTS employee (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(50),
    pin VARCHAR(6) NOT NULL UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE
);
""",
        "menu_items.sql": """DROP TABLE IF EXISTS menu_item CASCADE;
CREATE TABLE IF NOT EXISTS menu_item (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100),
    category VARCHAR(50),
    price DECIMAL(10,2),
    availability BOOLEAN DEFAULT TRUE,
    is_seasonal BOOLEAN DEFAULT FALSE,
    is_premium BOOLEAN DEFAULT FALSE,
    premium_charge DECIMAL(10,2) DEFAULT 1.50,
    image_url VARCHAR(500)
);
""",
        "inventory.sql": """DROP TABLE IF EXISTS inventory CASCADE;
CREATE TABLE IF NOT EXISTS inventory (
    id BIGSERIAL PRIMARY KEY,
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
    id BIGSERIAL PRIMARY KEY,
    inventory_id BIGINT REFERENCES inventory(id),
    quantity NUMERIC(10,2) NOT NULL,
    restock_timestamp TIMESTAMPTZ NOT NULL
);
""",
        "combo_types.sql": """DROP TABLE IF EXISTS combo_type CASCADE;
CREATE TABLE IF NOT EXISTS combo_type (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50),
    num_entrees INT,
    num_sides INT,
    base_price DECIMAL(10,2)
);
""",
        "orders.sql": """DROP TABLE IF EXISTS "order" CASCADE;
CREATE TABLE IF NOT EXISTS "order" (
    id BIGSERIAL PRIMARY KEY,
    employee_id BIGINT REFERENCES employee(id),
    customer_id BIGINT REFERENCES app_user2(user_id),
    order_type INT,
    total_price NUMERIC(6, 2),
    order_status VARCHAR(20),
    order_timestamp TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_order_customer_id ON "order"(customer_id);
""",
        "order_combos.sql": """DROP TABLE IF EXISTS order_combo CASCADE;
CREATE TABLE IF NOT EXISTS order_combo (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT REFERENCES "order"(id),
    combo_type_id BIGINT REFERENCES combo_type(id),
    price DECIMAL(10,2)
);
""",
        "combo_items.sql": """DROP TABLE IF EXISTS combo_item CASCADE;
CREATE TABLE IF NOT EXISTS combo_item (
    id BIGSERIAL PRIMARY KEY,
    combo_id BIGINT REFERENCES order_combo(id),
    menu_item_id BIGINT REFERENCES menu_item(id),
    item_type VARCHAR(20),
    is_premium_applied BOOLEAN DEFAULT FALSE
);

DROP TABLE IF EXISTS order_item CASCADE;
CREATE TABLE IF NOT EXISTS order_item (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT REFERENCES "order"(id),
    menu_item_id BIGINT REFERENCES menu_item(id),
    qty INT NOT NULL DEFAULT 1,
    unit_price DECIMAL(10,2)
);
""",
        "payments.sql": """DROP TABLE IF EXISTS payment CASCADE;
CREATE TABLE IF NOT EXISTS payment (
    id BIGSERIAL PRIMARY KEY,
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
        "kiosks.sql": """DROP TABLE IF EXISTS kiosk CASCADE;
CREATE TABLE IF NOT EXISTS kiosk (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    location VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'locked', 'maintenance', 'offline')),
    last_ping TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
""",
        "kitchen_status.sql": """DROP TABLE IF EXISTS kitchen_status CASCADE;
CREATE TABLE IF NOT EXISTS kitchen_status (
    id SERIAL PRIMARY KEY,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'locked', 'maintenance', 'offline')),
    last_ping TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
""",
    }

    # Create output directory if it doesn't exist
    output_dir = "generated_sql"
    os.makedirs(output_dir, exist_ok=True)

    with open(os.path.join(output_dir, "employees.sql"), "w") as f:
        f.write(create_table_statements["employees.sql"] + "\n" + "\n".join(employees))
    with open(os.path.join(output_dir, "menu_items.sql"), "w") as f:
        f.write(create_table_statements["menu_items.sql"] + "\n" + "\n".join(menu_items))
    with open(os.path.join(output_dir, "inventory.sql"), "w") as f:
        f.write(create_table_statements["inventory.sql"] + "\n" + "\n".join(inventory))
    with open(os.path.join(output_dir, "inventory_restock.sql"), "w") as f:
        f.write(create_table_statements["inventory_restock.sql"] + "\n" + "\n".join(inventory_restocks))
    with open(os.path.join(output_dir, "combo_types.sql"), "w") as f:
        f.write(create_table_statements["combo_types.sql"] + "\n" + "\n".join(combo_type_inserts))
    with open(os.path.join(output_dir, "orders.sql"), "w") as f:
        f.write(create_table_statements["orders.sql"] + "\n" + "\n".join(orders))
    with open(os.path.join(output_dir, "order_combos.sql"), "w") as f:
        f.write(create_table_statements["order_combos.sql"] + "\n" + "\n".join(order_combos))
    with open(os.path.join(output_dir, "combo_items.sql"), "w") as f:
        f.write(create_table_statements["combo_items.sql"] + "\n" + "\n".join(combo_items))
    with open(os.path.join(output_dir, "payments.sql"), "w") as f:
        f.write(create_table_statements["payments.sql"] + "\n" + "\n".join(payments))
    with open(os.path.join(output_dir, "menu_item_ingredient.sql"), "w") as f:
        f.write(create_table_statements["menu_item_ingredient.sql"] + "\n" + "\n".join(menu_item_ingredients))
    with open(os.path.join(output_dir, "menu_item_ingredient.sql"), "a") as f: # fixes issue when editing menu item ingredient thru Edit Ingredient button in Manager
        f.write("\nSELECT setval(pg_get_serial_sequence('menu_item_ingredient', 'id'), COALESCE(MAX(id), 1)) FROM menu_item_ingredient;\n")

    # Generate kiosk seed data - 3 kiosks in the Lobby
    kiosk_inserts = [
        "INSERT INTO kiosk (name, location, status) VALUES ('Kiosk 1', 'Lobby', 'active');",
        "INSERT INTO kiosk (name, location, status) VALUES ('Kiosk 2', 'Lobby', 'active');",
        "INSERT INTO kiosk (name, location, status) VALUES ('Kiosk 3', 'Lobby', 'active');",
    ]
    with open(os.path.join(output_dir, "kiosks.sql"), "w") as f:
        f.write(create_table_statements["kiosks.sql"] + "\n" + "\n".join(kiosk_inserts))

    # Generate kitchen status seed data - single record for the one kitchen display
    kitchen_status_inserts = [
        "INSERT INTO kitchen_status (id, status) VALUES (1, 'active');",
    ]
    with open(os.path.join(output_dir, "kitchen_status.sql"), "w") as f:
        f.write(create_table_statements["kitchen_status.sql"] + "\n" + "\n".join(kitchen_status_inserts))

    # Write employee credentials to a text file for demo purposes
    with open(os.path.join(output_dir, "CREDENTIALS.txt"), "w") as f:
        f.write("=" * 80 + "\n")
        f.write("EMPLOYEE CREDENTIALS FOR DEMO\n")
        f.write("=" * 80 + "\n\n")
        f.write(f"{'ID':<5} {'Name':<25} {'Role':<15} {'PIN':<10}\n")
        f.write("-" * 80 + "\n")
        for cred in employee_credentials:
            f.write(f"{cred['id']:<5} {cred['name']:<25} {cred['role']:<15} {cred['pin']:<10}\n")
        f.write("\n" + "=" * 80 + "\n")
        f.write("Note: PINs are stored as plain 6-digit codes in the database.\n")
        f.write("Each PIN must be unique across all employees.\n")
        f.write("=" * 80 + "\n")

    print(f"SQL files generated in '{output_dir}/' directory!")
    print(f"Credentials file: {output_dir}/CREDENTIALS.txt")
    print(f"Final revenue ≈ ${round(total_revenue,2)}")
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

    output_dir = "generated_sql"
    sql_files = [
        "employees.sql",
        "kiosks.sql",
        "kitchen_status.sql",
        "menu_items.sql",
        "inventory.sql",
        "inventory_restock.sql",
        "menu_item_ingredient.sql",
        "combo_types.sql",
        "orders.sql",
        "order_combos.sql",
        "combo_items.sql",
        "payments.sql"
    ]

    try:
        conn = psycopg2.connect(**DB_PARAMS)
        cur = conn.cursor()
        for file in sql_files:
            file_path = os.path.join(output_dir, file)
            with open(file_path, 'r') as f:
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
