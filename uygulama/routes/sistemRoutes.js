
const express = require("express");
const router = express.Router();

const {
    veritabaniKontrol
} = require("../controllers/sistemController");

// Veritabanı bağlantı kontrol adresi
router.get("/veritabani", veritabaniKontrol);

module.exports = router;
