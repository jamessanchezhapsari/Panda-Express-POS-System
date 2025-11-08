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

INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Chicken', 614, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Shrimp', 756, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Eggs', 838, 'protein', 'each', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Broccoli', 451, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Mushrooms', 288, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peppers', 294, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Onions', 234, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Garlic', 472, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Ginger', 332, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Zucchini', 326, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peas', 435, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Carrots', 535, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Green Onions', 376, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cabbage', 257, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Celery', 460, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Kale', 511, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Pineapple', 563, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Rice', 2032, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('White Rice', 1031, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Brown Rice', 656, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Noodles', 1220, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Flour/Cornstarch', 1056, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Spring Roll Wrappers', 1913, 'starch', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Wonton Wrappers', 1551, 'starch', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Soy Sauce', 513, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Teriyaki Sauce', 364, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Sweet & Sour Sauce', 437, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Orange Sauce', 286, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Honey Sauce', 469, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peanuts', 185, 'garnish/nuts', 'oz', 15);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Walnuts', 167, 'garnish/nuts', 'oz', 15);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Honey', 753, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cooking Oil', 445, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cream Cheese', 560, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Fountain Drink', 730, 'drink', 'oz', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Bottled Water', 720, 'drink', 'each', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Fortune Cookies', 1181, 'dessert', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Napkins', 4954, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cups', 3808, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Beef', 17, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('To-Go Boxes', 157, 'packaging', 'each', 200);