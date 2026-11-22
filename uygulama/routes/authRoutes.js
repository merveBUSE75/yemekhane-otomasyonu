
const express = require("express");
const router = express.Router();

const { girisYap } = require("../controllers/authController");

// Kullanıcı giriş adresi
router.post("/giris", girisYap);

module.exports = router;
