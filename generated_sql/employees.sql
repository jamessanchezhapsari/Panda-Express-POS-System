DROP TABLE IF EXISTS employee CASCADE;
CREATE TABLE IF NOT EXISTS employee (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(50),
    password VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO employee (name, role, password) VALUES ('admin', 'admin', '$2b$12$axRI7jGrTSuQ21z3FeNIEubx032E6IFymMxtPZI39Plp7.HW3tJvm');
INSERT INTO employee (name, role, password) VALUES ('Andrew Dean', 'manager', '$2b$12$sJSCG905iOqVkeNKDvd4N.ibETeZy/EOaz9.G8X8rmGmdc48jgS2W');
INSERT INTO employee (name, role, password) VALUES ('Carolyn Curry', 'manager', '$2b$12$Di6v.5lHFMHmTgDItMxxTecv/pMR86HlcU7CHWI3heubZ6WLI1bVS');
INSERT INTO employee (name, role, password) VALUES ('Crystal Malone', 'cashier', '$2b$12$tC9NYuDxZy4J4SKFUHB/QuHFgb7RrpAZMtYZNLNbPDMxSriJb8W3O');
INSERT INTO employee (name, role, password) VALUES ('Kristin Myers', 'manager', '$2b$12$ba.X3B5yWo/hI11OuxDgJuqbaubJ3ZRY3c1kwj9tp8BBfeUsfZPiS');
INSERT INTO employee (name, role, password) VALUES ('Matthew Ford', 'manager', '$2b$12$XgHwrNCTjPMAtV9/j2r99eflR2mRBhy6roj00CQkKfgG9jiprSbGS');
INSERT INTO employee (name, role, password) VALUES ('Jacob Mcdaniel', 'manager', '$2b$12$mehM7huFi/j1jdq3Lha1iuvfdXNO3fk6j1lhvrCdrJ0RZiN2amHY6');
INSERT INTO employee (name, role, password) VALUES ('Daniel Martinez', 'cook', '$2b$12$U2LjK9gHW.68tADrFZHuWOmZtkbLk.CrSo6mXifyI2S5EwkqMbbOm');
INSERT INTO employee (name, role, password) VALUES ('Angela Jones', 'manager', '$2b$12$Nb2/bQfiE5f1hFWCOavQgOZC.rFqlwdDNMHeB/woq/Vvde9yAtJBm');
INSERT INTO employee (name, role, password) VALUES ('Kevin Smith', 'manager', '$2b$12$9kH/PVUkL.ciBfqFmHCxLujA42g0dq/ndCjqmQj1iHzbXE3KU4FcS');
INSERT INTO employee (name, role, password) VALUES ('Bridget Henry', 'cook', '$2b$12$YRcVF4DjuzrQDwG2G3ak1e/zcZDqRtVS/lzoWATwfD3rncYXNjf5q');
INSERT INTO employee (name, role, password) VALUES ('David White', 'manager', '$2b$12$dnBpHlkYskNZESwJT9MU2Off.z8g4D1/A9gpGa7t2jnQz7Z96oLpC');
INSERT INTO employee (name, role, password) VALUES ('Craig Taylor', 'cashier', '$2b$12$v5KsiJjyFNxmAkx1mG0/auXfGMZ4Q2PHQQFaEdb7Bu5sOR8rrTAiq');
INSERT INTO employee (name, role, password) VALUES ('Christopher Roberts', 'manager', '$2b$12$J.2JXI2kemYQJ.ccZ3ceE.Za7n3L993PfEdBLtzYXpmfxsNZDEjNi');
INSERT INTO employee (name, role, password) VALUES ('Zachary Gaines', 'cook', '$2b$12$4xxe9qv5deusYgJrO8vm.uPOtGrk/qkUWDHa.ikavd1iwJckRZ3nW');
INSERT INTO employee (name, role, password) VALUES ('Elizabeth Thompson', 'cook', '$2b$12$CQF7Fva0ETO5U9L2oRwQa.smY3CQOkz.S1kWtwbnOB./YsFyYmQIq');
INSERT INTO employee (name, role, password) VALUES ('Susan Hensley', 'cashier', '$2b$12$7SGjgLKENFxj9I7OXXAprO/plydRvol5WrcG85SU6EcD4hKUH0MnW');
INSERT INTO employee (name, role, password) VALUES ('Keith Jacobs', 'manager', '$2b$12$NcZM.B4pdFjXXlMYiltOBOfa7.ebwiuxXhNI.VbgO5SIyhXMeei6C');
INSERT INTO employee (name, role, password) VALUES ('Timothy Campbell', 'cook', '$2b$12$w8a.HivkdTgVzx.EmIe5uuJNmbg1uobHluUJb1p4TlHxawYR8OREi');
INSERT INTO employee (name, role, password) VALUES ('Matthew Ray', 'cook', '$2b$12$nVqmeyhHfYMTPPIKvFqlN.vYKIBOu.5epTb9obmbHZElhv4WiNxsS');
INSERT INTO employee (name, role, password) VALUES ('John Roberson', 'cashier', '$2b$12$vUCZjnd08f89deFmwxaC7uBFTf7.OFByZWz/BBDS3BfyUd3VS9cku');