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

INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Chicken', 747, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Beef', 640, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Shrimp', 634, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Eggs', 1281, 'protein', 'each', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Broccoli', 482, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Mushrooms', 484, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peppers', 331, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Onions', 409, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Garlic', 387, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Ginger', 167, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Zucchini', 574, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peas', 574, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Carrots', 192, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Green Onions', 259, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cabbage', 268, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Celery', 685, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Kale', 413, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Pineapple', 347, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Rice', 916, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('White Rice', 923, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Brown Rice', 927, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Noodles', 1054, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Flour/Cornstarch', 794, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Spring Roll Wrappers', 1860, 'starch', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Wonton Wrappers', 2524, 'starch', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Soy Sauce', 369, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Teriyaki Sauce', 424, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Sweet & Sour Sauce', 396, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Orange Sauce', 223, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Honey Sauce', 177, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peanuts', 366, 'garnish/nuts', 'oz', 15);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Walnuts', 271, 'garnish/nuts', 'oz', 15);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Honey', 329, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cooking Oil', 399, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cream Cheese', 296, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Fountain Drink', 728, 'drink', 'oz', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Bottled Water', 509, 'drink', 'each', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Fortune Cookies', 1998, 'dessert', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Napkins', 3437, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('To-Go Boxes', 2941, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cups', 131, 'packaging', 'each', 200);