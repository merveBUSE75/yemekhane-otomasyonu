const express = require("express");
const router = express.Router();

const oturumKontrol = require("../middleware/oturumKontrol");

const {
    profilGetir
} = require("../controllers/profilController");

// Giriş yapan kullanıcının profil bilgileri
router.get("/profil", oturumKontrol, profilGetir);

module.exports = router;