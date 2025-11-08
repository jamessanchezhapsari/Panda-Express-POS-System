DROP TABLE IF EXISTS employee CASCADE;
CREATE TABLE IF NOT EXISTS employee (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(50),
    password VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO employee (name, role, password) VALUES ('admin', 'admin', '$2b$12$tAP577om4lA6a4egCnVbbetZPODDHxwlTV6VjF5pwuiePBmRBw9Kq');
INSERT INTO employee (name, role, password) VALUES ('Christine Stone', 'cashier', '$2b$12$MwukVEsQ9OXIxkkVvZ3W4edonmlK9.z1UcoM2xCnZV305dyXddgHC');
INSERT INTO employee (name, role, password) VALUES ('Tracey Franklin', 'manager', '$2b$12$V4M1ONaqeDnBTzIBKzIWNOQ2d0oPjuFlUp0bQf3PTAd4TSJ3PgrMq');
INSERT INTO employee (name, role, password) VALUES ('Barbara Finley', 'cashier', '$2b$12$K2CSXT.bO3cybnPGDk0Z2.FBbSJ.lJU91JyWV4aKUEoYvR1dc9fC6');
INSERT INTO employee (name, role, password) VALUES ('Michael Foley', 'manager', '$2b$12$Z7OIp73zmEl9BMnLV3BJR./jT58NDHM1BJBuN9OapIE7KxxVBmDhS');
INSERT INTO employee (name, role, password) VALUES ('Caleb Smith', 'manager', '$2b$12$uihxi7yRFCcxDGq68JBWWONvXkKb6fciu4wXzw3YHoOT1RA54WSZ.');
INSERT INTO employee (name, role, password) VALUES ('Joanna Adams', 'manager', '$2b$12$hfGpW3ay1dSp0d6fRGPWTetPW92VFUyqPAe9TW/0PTIHLf7gK8d8C');
INSERT INTO employee (name, role, password) VALUES ('Michele Shields', 'cashier', '$2b$12$Tb3OmEl7BcMOwUNbdgHCyeyRvuoDIiYQMON1SrpUyEp2o23qy3LWq');
INSERT INTO employee (name, role, password) VALUES ('Lynn Hodge', 'cashier', '$2b$12$GxdlDBXMTV.pv0EXtxWmu..7JjGiOtNeBpluo0W74U1PYjwm.Oesq');
INSERT INTO employee (name, role, password) VALUES ('Joshua Duarte', 'cashier', '$2b$12$nlidw8iLnaR0B5sX5ttp5eMg2.lifsQ3aij6xie2UeJe/TI/MbirG');
INSERT INTO employee (name, role, password) VALUES ('Mariah Hanson', 'manager', '$2b$12$tQYEuZfUs/J/EBv/yKEs1Oi3GKbkckCNKfFHIPYKT1LvJomCEQlJO');
INSERT INTO employee (name, role, password) VALUES ('Alexandra Hill', 'manager', '$2b$12$nQfSoBNnXHd0fiIoHjn8hOJUDb95A4jQk/h.7uoxei1l2wt45FxxC');
INSERT INTO employee (name, role, password) VALUES ('Thomas Kemp', 'cook', '$2b$12$58evUATRiVmviz5DBBQH6OGZi4FYbB9hNeWaPs8vMvGWE7itJSVhe');
INSERT INTO employee (name, role, password) VALUES ('James Nelson', 'cashier', '$2b$12$v/5RqnQmUtl0CXg8FI6XxuHHBiYPHEOtnG9PMiJPzXLbjc/GbHQfy');
INSERT INTO employee (name, role, password) VALUES ('Susan Allen', 'cook', '$2b$12$2QUE2vpcrb4pD0R1wMe4Z.R2SnDtQUh6fQrH6xCzirlQDzqGErbPy');
INSERT INTO employee (name, role, password) VALUES ('Lisa Nunez', 'cashier', '$2b$12$0zUXlAu7UFlJFeYNVn31iOqdIFIggHPdCWi/DNTUm5T00Q7vwG2EW');
INSERT INTO employee (name, role, password) VALUES ('Olivia Kerr', 'cashier', '$2b$12$Tuu3TZqRG6pYqokeTEw3wel0YYijuiGfY6urYiF9/tb3C2p6xxhZO');
INSERT INTO employee (name, role, password) VALUES ('Denise Carter', 'cashier', '$2b$12$c37SOK3025DTnxrryOniVOvkPef1Mm0eLjOYK1GepszKUA.QpZkey');
INSERT INTO employee (name, role, password) VALUES ('Mark Kramer', 'cook', '$2b$12$/1IVsUMD7BuK3ZZ5nCs/E.tIXU85457RKjKgC0r6xLz25nbUt9GHa');
INSERT INTO employee (name, role, password) VALUES ('Keith Burns', 'manager', '$2b$12$Twtsg1fnEVSw/2wVYx70gOqra9.STyozg/4Gl4sidyBWnJpPCwayW');
INSERT INTO employee (name, role, password) VALUES ('Diana Cook', 'cashier', '$2b$12$NNu1fvWnEOWf7ec8xFTaJOtuBv4JkJEFBUYmn7FcXGI94dHDbbItu');