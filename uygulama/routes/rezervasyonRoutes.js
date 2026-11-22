const express = require("express");
const router = express.Router();

const oturumKontrol = require("../middleware/oturumKontrol");

const {
    rezervasyonYap,
    rezervasyonlarim,
    rezervasyonIptal
} = require("../controllers/rezervasyonController");

// Yeni rezervasyon oluştur
router.post(
    "/rezervasyonlar",
    oturumKontrol,
    rezervasyonYap
);

// Rezervasyonları listele
router.get(
    "/rezervasyonlarim",
    oturumKontrol,
    rezervasyonlarim
);

// Rezervasyonu iptal et
router.delete(
    "/rezervasyonlar/:id",
    oturumKontrol,
    rezervasyonIptal
);

module.exports = router;