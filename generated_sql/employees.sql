DROP TABLE IF EXISTS employee CASCADE;
CREATE TABLE IF NOT EXISTS employee (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(50),
    password VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO employee (name, role, password) VALUES ('admin', 'admin', '$2b$12$DhZUxaXkafosaitcN9vlaugW7Im8SLM43NXDfQnVK1IddCq2iYI.K');
INSERT INTO employee (name, role, password) VALUES ('Shirley Martin', 'cook', '$2b$12$lh0oROy/lwkMFYwjpFGIKubTaFFD1LqEaCNCizHAYUnO5/QTZ4jAS');
INSERT INTO employee (name, role, password) VALUES ('Holly Evans', 'cook', '$2b$12$L/rC1S5ws96DaBmMcbaeGuieIHsxGPrNjj5.x3msUwZR2UVesS0xa');
INSERT INTO employee (name, role, password) VALUES ('James Montgomery', 'cashier', '$2b$12$D1nh80KjLjObd0NqplYZI.QHTHhCKJXAt1.65BC6bOfFBC/o6RnWC');
INSERT INTO employee (name, role, password) VALUES ('Beverly Jacobs', 'cook', '$2b$12$Mf1GWcQM3Sz.N96htjrgu.v6TJfGeyGGymu.Ks6EiJtvu.XsIEQ06');
INSERT INTO employee (name, role, password) VALUES ('Tyler Martinez', 'cashier', '$2b$12$/Ikn/AhDMUcgOZwXpC0qK.8vSUoJAFVwc3N4H1IXZIxvFe91/KQK.');
INSERT INTO employee (name, role, password) VALUES ('Patty Olson', 'cashier', '$2b$12$Rl1bsKhX/2SWkIS0LBKPYOgdWSryfpNV7yLZe5Bq5peoOgMdBAYJi');
INSERT INTO employee (name, role, password) VALUES ('David Williams', 'cashier', '$2b$12$PtjUwxai4tF90/xXbW88LeeY3e1jSqVBTSAw9SJ2Tz61QRR2hngYG');
INSERT INTO employee (name, role, password) VALUES ('Zachary Jacobs', 'cashier', '$2b$12$9Be4nRQo0kdpGk3PwmS72eSK6d1Z1IHCcRaqYkyarqwsSBEXiXyS2');
INSERT INTO employee (name, role, password) VALUES ('Susan Harris', 'manager', '$2b$12$SY6jH73uEe5xdGvNzYp5vOueK6uZvJzbEOE/iiQjTDFSDmoJ5V8WS');
INSERT INTO employee (name, role, password) VALUES ('John Myers', 'cashier', '$2b$12$qlzLyOgxAkyNb.b6hzpXmuz7AVSE0/XcJpGMf6OZbJ9CL1xC80kb6');
INSERT INTO employee (name, role, password) VALUES ('Joanna Lee', 'cashier', '$2b$12$spmRZdL5mZ4KrfIJT58hEecaio37T5Rf.eyfANfJMfrKXYRF6wWbW');
INSERT INTO employee (name, role, password) VALUES ('Aaron Hill', 'cashier', '$2b$12$RNxW5A0tQaS5Ja5NvAGqYu9oX/WeFiHPMvnUpZq/FYk0vpCt1pjvS');
INSERT INTO employee (name, role, password) VALUES ('Joshua Anderson', 'cashier', '$2b$12$ZgtipB5gowBYmDGyvhyu8Oim/cJ/xULFTMtfTRpygyoKKCscMqjTG');
INSERT INTO employee (name, role, password) VALUES ('Michelle Lawson', 'cashier', '$2b$12$0cqYFEEeiBeUJ1r.fRH98.OSJh8tSm6WeADkDi0Oo74bAp1QKMNMS');
INSERT INTO employee (name, role, password) VALUES ('Lisa Robles', 'cook', '$2b$12$yYLawRJE.QB4MF/mxDUwAOfcOvs7ZmHg2dgbt0BsI36At/IoFxHpW');
INSERT INTO employee (name, role, password) VALUES ('Julie Robinson', 'manager', '$2b$12$noFfuYlMdPd2su82NAMdxuEg10/nHe88cSjjkpncQXuD47MKQ2iFC');
INSERT INTO employee (name, role, password) VALUES ('Tammy Freeman', 'cook', '$2b$12$G/qp47CRMpa3xNYFxRcFC.2C4s9Kwcr4xU0CNszzXm1XpDdwt978O');
INSERT INTO employee (name, role, password) VALUES ('Pamela Brown', 'cook', '$2b$12$bl2WBdKFIAQ0GlU32pDDXeuSx0iELR.RqHYkwu.i.qyzgMhw1fOuK');
INSERT INTO employee (name, role, password) VALUES ('Peter Stanley', 'cashier', '$2b$12$CsmmnsCWKtd8FWdrvJbzzO.RBlvbLNcaQix949CEGTOM2oU/cxqMS');
INSERT INTO employee (name, role, password) VALUES ('Samuel Hernandez', 'cook', '$2b$12$5vsQ/sqNg/FSFQqJ8YoKKeOM79EX/YF9kpKRrRCQUy.iqKKRtcMAK');