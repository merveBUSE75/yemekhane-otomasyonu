const express = require("express");
const router = express.Router();

const oturumKontrol = require("../middleware/oturumKontrol");

const {
    bakiyeYukle
} = require("../controllers/bakiyeController");

// Kullanıcının kendi bakiyesine yükleme yapması
router.post(
    "/bakiye/yukle",
    oturumKontrol,
    bakiyeYukle
);

module.exports = router;