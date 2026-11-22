const express = require("express");
const router = express.Router();

const oturumKontrol = require("../middleware/oturumKontrol");

const {
    gununMenusu,
    haftalikMenu
} = require("../controllers/menuController");

// Günün menüleri
router.get(
    "/menuler/gunluk",
    oturumKontrol,
    gununMenusu
);

// Haftalık menüler
router.get(
    "/menuler/haftalik",
    oturumKontrol,
    haftalikMenu
);

module.exports = router;