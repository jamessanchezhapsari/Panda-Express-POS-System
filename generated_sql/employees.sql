DROP TABLE IF EXISTS employee CASCADE;
CREATE TABLE IF NOT EXISTS employee (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(50),
    password VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO employee (name, role, password) VALUES ('Stephen Phillips', 'manager', 'pass1');
INSERT INTO employee (name, role, password) VALUES ('Victor Smith', 'manager', 'pass2');
INSERT INTO employee (name, role, password) VALUES ('Brittany Wright', 'cashier', 'pass3');
INSERT INTO employee (name, role, password) VALUES ('Eric Murray', 'cashier', 'pass4');
INSERT INTO employee (name, role, password) VALUES ('Daniel Mcdaniel', 'cashier', 'pass5');
INSERT INTO employee (name, role, password) VALUES ('Jacob Jones', 'cashier', 'pass6');
INSERT INTO employee (name, role, password) VALUES ('Danielle Williams', 'cook', 'pass7');
INSERT INTO employee (name, role, password) VALUES ('Ryan Colon', 'manager', 'pass8');
INSERT INTO employee (name, role, password) VALUES ('Jordan Rodriguez', 'cashier', 'pass9');
INSERT INTO employee (name, role, password) VALUES ('Joe Young', 'manager', 'pass10');
INSERT INTO employee (name, role, password) VALUES ('Sara Ibarra', 'cashier', 'pass11');
INSERT INTO employee (name, role, password) VALUES ('Margaret Schultz', 'manager', 'pass12');
INSERT INTO employee (name, role, password) VALUES ('Heather Swanson', 'cashier', 'pass13');
INSERT INTO employee (name, role, password) VALUES ('Henry Rivas', 'cashier', 'pass14');
INSERT INTO employee (name, role, password) VALUES ('Gavin Hammond', 'cashier', 'pass15');
INSERT INTO employee (name, role, password) VALUES ('Nicole Gonzalez', 'manager', 'pass16');
INSERT INTO employee (name, role, password) VALUES ('Christopher Watson', 'cashier', 'pass17');
INSERT INTO employee (name, role, password) VALUES ('Kevin Briggs', 'manager', 'pass18');
INSERT INTO employee (name, role, password) VALUES ('Stephanie White', 'cashier', 'pass19');
INSERT INTO employee (name, role, password) VALUES ('Ashley Houston', 'manager', 'pass20');
INSERT INTO employee (name, role, password) VALUES ('admin', 'admin', 'admin');