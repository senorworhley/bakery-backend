// const mysql = require("mysql2/promise");
// const dotenv = require("dotenv");
// dotenv.config();

// const pool = mysql.createPool({
//     host: process.env.DB_HOST,
//     user: process.env.DB_USER,
//     password: process.env.DB_PASSWORD,
//     database: process.env.DB_NAME,
//     waitForConnections: true,
//     connectionLimit: 10,
//     queueLimit: 0,
// });

// module.exports = pool;

// config/db.js
const mysql = require("mysql2/promise");
const dotenv = require("dotenv");
dotenv.config();

const pool = mysql.createPool({
    host: process.env.MYSQLHOST, // Railway provides this
    port: process.env.MYSQLPORT, // Railway provides this
    user: process.env.MYSQLUSER, // Railway provides this
    password: process.env.MYSQLPASSWORD, // Railway provides this
    database: process.env.MYSQLDATABASE, // Railway provides this
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
});

module.exports = pool;