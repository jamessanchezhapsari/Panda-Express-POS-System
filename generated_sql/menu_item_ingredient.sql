 DROP TABLE IF EXISTS menu_item_ingredient CASCADE;
CREATE TABLE menu_item_ingredient (
    id SERIAL PRIMARY KEY,
    menu_item_id INT NOT NULL REFERENCES menu_item(id),
    inventory_id INT NOT NULL REFERENCES inventory(id),
    quantity NUMERIC(10,2) NOT NULL,
    unit VARCHAR(50) NOT NULL
);

INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (1, 1, 0.25, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (1, 7, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (1, 8, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (1, 29, 2, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (1, 34, 1, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (2, 2, 0.25, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (2, 7, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (2, 8, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (2, 28, 2, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (2, 34, 1, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (3, 1, 0.25, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (3, 7, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (3, 11, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (3, 9, 0.02, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (3, 31, 1, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (3, 26, 2, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (4, 1, 0.25, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (4, 6, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (4, 11, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (4, 26, 2, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (5, 2, 0.25, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (5, 5, 0.1, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (5, 9, 0.02, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (5, 26, 2, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (7, 1, 0.3, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (7, 27, 3, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (8, 3, 0.25, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (8, 32, 1, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (8, 30, 2, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (8, 34, 1, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (9, 19, 0.25, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (9, 12, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (9, 13, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (9, 14, 0.02, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (9, 4, 1, 'each');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (9, 26, 2, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (9, 34, 1, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (10, 22, 0.25, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (10, 15, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (10, 16, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (10, 8, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (10, 26, 2, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (10, 34, 1, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (11, 20, 0.25, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (12, 5, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (12, 17, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (12, 15, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (13, 1, 0.1, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (13, 15, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (13, 13, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (13, 24, 1, 'each');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (13, 34, 1, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (14, 15, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (14, 13, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (14, 24, 1, 'each');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (14, 34, 1, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (15, 35, 0.05, 'lbs');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (15, 25, 1, 'each');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (15, 34, 1, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (17, 36, 16, 'oz');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (17, 40, 1, 'each');
INSERT INTO menu_item_ingredient (menu_item_id, inventory_id, quantity, unit) VALUES (18, 37, 1, 'each');
SELECT setval(pg_get_serial_sequence('menu_item_ingredient', 'id'), COALESCE(MAX(id), 1)) FROM menu_item_ingredient;
