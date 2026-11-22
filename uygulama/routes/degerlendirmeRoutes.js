const express = require("express");
const router = express.Router();

const oturumKontrol = require("../middleware/oturumKontrol");

const {
    degerlendirmeYap,
    degerlendirmelerim
} = require("../controllers/degerlendirmeController");

// Yeni değerlendirme oluştur
router.post(
    "/degerlendirmeler",
    oturumKontrol,
    degerlendirmeYap
);

// Öğrencinin değerlendirmelerini ve değerlendirebileceği menüleri getir
router.get(
    "/degerlendirmelerim",
    oturumKontrol,
    degerlendirmelerim
);

module.exports = router;