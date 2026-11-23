const express = require("express");
const router = express.Router();

const oturumKontrol = require("../middleware/oturumKontrol");

const {
    profilGetir,
    alerjenTercihleriniGetir,
    alerjenTercihleriniKaydet
} = require("../controllers/profilController");

router.get("/profil", oturumKontrol, profilGetir);

router.get(
    "/profil/alerjenler",
    oturumKontrol,
    alerjenTercihleriniGetir
);

router.put(
    "/profil/alerjenler",
    oturumKontrol,
    alerjenTercihleriniKaydet
);

module.exports = router;