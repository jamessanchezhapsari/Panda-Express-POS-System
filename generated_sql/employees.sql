DROP TABLE IF EXISTS employee CASCADE;
CREATE TABLE IF NOT EXISTS employee (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(50),
    password VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO employee (name, role, password) VALUES ('admin', 'admin', '$2b$12$zgXbJFKSR7iby7mGFOOGi.nl5hvCS4lMBePYw9XBIelgDg2hQyzHa');
INSERT INTO employee (name, role, password) VALUES ('Nicolas Hester', 'manager', '$2b$12$nvedbJPX0ER5HnhSZUmsnuxPGgAq5d9Pe3qLNZlLtD..m7azvPaiG');
INSERT INTO employee (name, role, password) VALUES ('Jason Crosby', 'cook', '$2b$12$qSTgEwqQB9FBFy0qWEuyt./iOKmbJ0NnnfMFnJn9GWMIoJxVQqdz2');
INSERT INTO employee (name, role, password) VALUES ('Stacey Li', 'cashier', '$2b$12$.hySosj0B4p9JwjuULjuDu.r2qZNhXRPzZojSvPfyIIcs.00OsXn.');
INSERT INTO employee (name, role, password) VALUES ('Marie Patrick', 'manager', '$2b$12$Bluz9Oi9Ovx.qVk6PBtJLuQmaQ6wYpux2ohKhrG3mj49QVsmp2Kwy');
INSERT INTO employee (name, role, password) VALUES ('Molly Carter', 'cook', '$2b$12$bAAe/ycOb3yGQRpLTYh4w.SPcN0A1nCogKGJ1fi88fqy.dL/.4H5O');
INSERT INTO employee (name, role, password) VALUES ('Timothy Yates', 'cook', '$2b$12$FmrZG1PeSDGZ3R2.4tZp3eu9aUS0jKYYv90AmyaDO9RWaRe2ATBum');
INSERT INTO employee (name, role, password) VALUES ('Mary Bradley', 'cook', '$2b$12$.PGgOnltA4ckY5w0QR1GLOG6xZonO/cSe/Dtt0nc/pYcZgrYK1UBK');
INSERT INTO employee (name, role, password) VALUES ('Jessica Park', 'cashier', '$2b$12$DYvmi1ajVottEAJ7cdNT/eC/qKfO.fwDFZ5enpDn9AOlcVpy5gxtK');
INSERT INTO employee (name, role, password) VALUES ('Victoria Brown', 'cook', '$2b$12$I5jRhxLH3E/rc6D1/AujSeTuJDV4cHljZ5w/nYoAC.t3Cw3GlW8Y6');
INSERT INTO employee (name, role, password) VALUES ('Stuart Russell', 'manager', '$2b$12$bOJmMwVJyzWMnBbM6z10buDpJ2bFb0DHBrM4B5Mpe4hNboq7Em14C');
INSERT INTO employee (name, role, password) VALUES ('Anne Stephens', 'cook', '$2b$12$jnP7NQzU5bvp2nCsLpTwxOsOYCogdLCJesFZlzLiSG2V/Dnkf.F/q');
INSERT INTO employee (name, role, password) VALUES ('Katherine White', 'manager', '$2b$12$6SgWA/pYkn81s41cklNiiO3GFVgvgpePCa3b3ejT0q7uvYZq2Cp/i');
INSERT INTO employee (name, role, password) VALUES ('John Torres', 'manager', '$2b$12$dKwnrBzyAnbNjdaHzkZrnej7UTHAiqtgbZeNiplnYvXfnAfpYv6T2');
INSERT INTO employee (name, role, password) VALUES ('Lisa Smith', 'cook', '$2b$12$tXSb0/RAG4OJXXfWc/L8B.D8cf5MtFhMGFOpJOa.B/3NsaN4Etx7W');
INSERT INTO employee (name, role, password) VALUES ('Maria Martinez', 'cashier', '$2b$12$5DOhA5.2oc01qt0OLkB8aeHIylhEc8MLnQGdqEbLBUM7JXMM0YvMC');
INSERT INTO employee (name, role, password) VALUES ('Randall Mcintosh', 'manager', '$2b$12$X4TbT0t04VOQiJqBdtf9vule2qM6ik8Pr0NJGf7IAAB.DheS2nrZ.');
INSERT INTO employee (name, role, password) VALUES ('Steven Anderson', 'cook', '$2b$12$nraQyoBPaHx.FPmKw32rpOp9izAAhZ9x2WwEkZg5jgh5Xbwsze7TK');
INSERT INTO employee (name, role, password) VALUES ('Mr. Jonathan Thompson', 'cook', '$2b$12$FJymgMBOr9a27oRmlN9XG.LEOOgSV0qR852FWV1B/S7.9xNZV7zNy');
INSERT INTO employee (name, role, password) VALUES ('Stephen Powers', 'cook', '$2b$12$SsEzgx0a7GcDx1irxc6l8u/AlD6mXhyVT3UW9s9Me4X3sbqMB/xs2');
INSERT INTO employee (name, role, password) VALUES ('Julie Wilson', 'cook', '$2b$12$TIBqR/cmgODGk0ZRujoj...uJMRm3lDXrR6PcSHRQyRBvopmlthJe');