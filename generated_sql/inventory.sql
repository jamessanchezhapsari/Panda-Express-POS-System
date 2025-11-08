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

INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Chicken', 760, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Beef', 359, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Shrimp', 652, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Eggs', 811, 'protein', 'each', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Broccoli', 382, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Mushrooms', 276, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peppers', 264, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Onions', 360, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Garlic', 298, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Ginger', 340, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Zucchini', 355, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peas', 331, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Carrots', 402, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Green Onions', 191, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cabbage', 443, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Celery', 591, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Kale', 448, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Pineapple', 366, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Rice', 1584, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('White Rice', 1694, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Brown Rice', 1158, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Noodles', 1240, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Flour/Cornstarch', 1286, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Spring Roll Wrappers', 1453, 'starch', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Wonton Wrappers', 1837, 'starch', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Soy Sauce', 335, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Sweet & Sour Sauce', 380, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Orange Sauce', 256, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Honey Sauce', 337, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peanuts', 373, 'garnish/nuts', 'oz', 15);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Walnuts', 245, 'garnish/nuts', 'oz', 15);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Honey', 245, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cooking Oil', 312, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cream Cheese', 609, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Fountain Drink', 983, 'drink', 'oz', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Bottled Water', 1304, 'drink', 'each', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Fortune Cookies', 2109, 'dessert', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Napkins', 2265, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cups', 4954, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('To-Go Boxes', 4331, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Teriyaki Sauce', 9, 'sauce', 'oz', 20);