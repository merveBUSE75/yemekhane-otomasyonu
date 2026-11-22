
const mysql = require("mysql2/promise");

// Ortak veritabanı ayarları
const ortakAyarlar = {
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_KULLANICI,
    password: process.env.DB_SIFRE,
    database: process.env.DB_ADI,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: "utf8mb4"
};

// Yazma işlemleri: MySQL Primary
const yazmaDb = mysql.createPool({
    ...ortakAyarlar,
    host: process.env.DB_YAZMA_HOST || "mysql-primary"
});

// Okuma işlemleri: MySQL Replica
const okumaDb = mysql.createPool({
    ...ortakAyarlar,
    host: process.env.DB_OKUMA_HOST || "mysql-replica"
});

module.exports = {
    yazmaDb,
    okumaDb
};
