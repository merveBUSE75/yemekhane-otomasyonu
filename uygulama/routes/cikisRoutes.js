const express = require("express");
const router = express.Router();

const {
    cikisYap
} = require("../controllers/authController");

// Kullanıcı çıkışı
router.post("/cikis", cikisYap);

module.exports = router;