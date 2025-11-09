DROP TABLE IF EXISTS menu_item CASCADE;
CREATE TABLE IF NOT EXISTS menu_item (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100),
    category VARCHAR(50),
    price DECIMAL(10,2),
    availability BOOLEAN DEFAULT TRUE,
    start_date DATE DEFAULT '2000-01-01',
    end_date DATE DEFAULT '9999-12-31'
);

INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Orange Chicken', 'entree', 5.4, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Beijing Beef', 'entree', 5.4, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Kung Pao Chicken', 'entree', 5.4, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Mushroom Chicken', 'entree', 5.4, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Broccoli Beef', 'entree', 5.4, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Honey Sesame Chicken Breast', 'entree', 5.4, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Grilled Teriyaki Chicken', 'entree', 5.4, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Honey Walnut Shrimp', 'entree', 6.9, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Fried Rice', 'side', 4.6, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Chow Mein', 'side', 4.6, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('White Steamed Rice', 'side', 4.6, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Super Greens', 'side', 4.6, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Chicken Egg Roll', 'appetizer', 2.1, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Veggie Spring Roll', 'appetizer', 2.1, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Cream Cheese Rangoon', 'appetizer', 2.1, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Pumpkin Spice Spring Roll', 'appetizer', 2.95, TRUE, '2025-10-01', '2025-11-30');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Fountain Drink', 'drink', 1.99, TRUE, '2000-01-01', '9999-12-31');
INSERT INTO menu_item (name, category, price, availability, start_date, end_date) VALUES ('Bottled Water', 'drink', 1.5, TRUE, '2000-01-01', '9999-12-31');