DROP TABLE IF EXISTS combo_type CASCADE;
CREATE TABLE IF NOT EXISTS combo_type (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50),
    num_entrees INT,
    num_sides INT,
    base_price DECIMAL(10,2)
);

INSERT INTO combo_type (name, num_entrees, num_sides, base_price) VALUES ('Bowl', 1, 1, 8.5);
INSERT INTO combo_type (name, num_entrees, num_sides, base_price) VALUES ('Plate', 2, 1, 10.1);
INSERT INTO combo_type (name, num_entrees, num_sides, base_price) VALUES ('Bigger Plate', 3, 1, 11.7);
INSERT INTO combo_type (name, num_entrees, num_sides, base_price) VALUES ('Family Meal', 3, 2, 44.0);