DROP TABLE IF EXISTS inventory CASCADE;
CREATE TABLE IF NOT EXISTS inventory (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100),
    quantity NUMERIC(10,2),
    category VARCHAR(50),
    unit VARCHAR(20),
    reorder_threshold INT,
    availability BOOLEAN DEFAULT TRUE
);

INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Chicken', 560, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Beef', 473, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Shrimp', 549, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Eggs', 546, 'protein', 'each', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Broccoli', 427, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Mushrooms', 407, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peppers', 323, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Onions', 393, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Garlic', 287, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Ginger', 391, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Zucchini', 528, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peas', 408, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Carrots', 346, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Green Onions', 404, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cabbage', 319, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Celery', 430, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Kale', 306, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Pineapple', 205, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Rice', 1302, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('White Rice', 1144, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Brown Rice', 1338, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Noodles', 1114, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Flour/Cornstarch', 969, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Spring Roll Wrappers', 2513, 'starch', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Wonton Wrappers', 1856, 'starch', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Soy Sauce', 409, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Teriyaki Sauce', 476, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Sweet & Sour Sauce', 326, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Orange Sauce', 268, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Honey Sauce', 367, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peanuts', 209, 'garnish/nuts', 'oz', 15);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Walnuts', 364, 'garnish/nuts', 'oz', 15);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cooking Oil', 543, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cream Cheese', 399, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Fountain Drink', 962, 'drink', 'oz', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Bottled Water', 1275, 'drink', 'each', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Fortune Cookies', 1226, 'dessert', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Napkins', 1891, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cups', 5301, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('To-Go Boxes', 2637, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Honey', 15, 'condiment', 'oz', 25);