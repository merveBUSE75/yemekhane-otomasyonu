const express = require("express");
const router = express.Router();

const oturumKontrol = require("../middleware/oturumKontrol");
const yoneticiKontrol = require("../middleware/yoneticiKontrol");
const {
    yoneticiOzeti,
    yoneticiSecenekleri,
    menuOlustur,
    yoneticiMenuRaporu,
    menuGuncelle,
    yoneticiMenuDetayi
} = require("../controllers/yoneticiController");
// Yönetici istatistikleri
router.get(
    "/yonetici/ozet",
    oturumKontrol,
    yoneticiKontrol,
    yoneticiOzeti
);

// Menü oluşturma seçenekleri
router.get(
    "/yonetici/secenekler",
    oturumKontrol,
    yoneticiKontrol,
    yoneticiSecenekleri
);
// Menü doluluk ve yıldız puanı raporu
router.get(
    "/yonetici/menu-raporlari",
    oturumKontrol,
    yoneticiKontrol,
    yoneticiMenuRaporu
);

// Yeni menü oluşturma
router.post(
    "/yonetici/menuler",
    oturumKontrol,
    yoneticiKontrol,
    menuOlustur
);
// Mevcut menüyü güncelle
router.put(
    "/yonetici/menuler/:id",
    oturumKontrol,
    yoneticiKontrol,
    menuGuncelle
);
// Düzenlenecek menünün bilgilerini getir
router.get(
    "/yonetici/menuler/:id",
    oturumKontrol,
    yoneticiKontrol,
    yoneticiMenuDetayi
);

module.exports = router;