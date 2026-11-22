const express = require("express");
const router = express.Router();

const oturumKontrol = require("../middleware/oturumKontrol");

const {
    bakiyeHareketleriniGetir
} = require("../controllers/bakiyeHareketController");

// Kullanıcının bakiye hareketlerini getir
router.get(
    "/bakiye/hareketlerim",
    oturumKontrol,
    bakiyeHareketleriniGetir
);

module.exports = router;