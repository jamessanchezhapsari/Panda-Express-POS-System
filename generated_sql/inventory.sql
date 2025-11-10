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

INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Chicken', 816, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Beef', 674, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Shrimp', 691, 'protein', 'lbs', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Eggs', 712, 'protein', 'each', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Broccoli', 358, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Mushrooms', 158, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peppers', 316, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Onions', 436, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Garlic', 429, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Ginger', 288, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Zucchini', 160, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peas', 425, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Carrots', 425, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Green Onions', 319, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cabbage', 316, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Celery', 380, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Kale', 447, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Pineapple', 311, 'vegetable', 'lbs', 30);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Rice', 1643, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('White Rice', 1028, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Brown Rice', 1701, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Noodles', 1022, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Flour/Cornstarch', 894, 'starch', 'lbs', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Spring Roll Wrappers', 2460, 'starch', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Wonton Wrappers', 2814, 'starch', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Soy Sauce', 336, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Teriyaki Sauce', 311, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Sweet & Sour Sauce', 345, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Orange Sauce', 184, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Honey Sauce', 377, 'sauce', 'oz', 20);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Peanuts', 100, 'garnish/nuts', 'oz', 15);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Walnuts', 319, 'garnish/nuts', 'oz', 15);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Honey', 454, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cream Cheese', 102, 'condiment', 'oz', 25);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Fountain Drink', 1068, 'drink', 'oz', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Bottled Water', 960, 'drink', 'each', 50);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Fortune Cookies', 2109, 'dessert', 'each', 100);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Napkins', 2491, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cups', 3459, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('To-Go Boxes', 2025, 'packaging', 'each', 200);
INSERT INTO inventory (name, quantity, category, unit, reorder_threshold) VALUES ('Cooking Oil', 3, 'condiment', 'oz', 25);