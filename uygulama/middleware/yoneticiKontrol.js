// Yönetici yetki kontrolü
function yoneticiKontrol(req, res, next) {

    // Oturum kontrolünden geçmiş kullanıcı yönetici mi?
    if (!req.kullanici || req.kullanici.rol !== "yonetici") {
        return res.status(403).json({
            durum: "hata",
            mesaj: "Bu işlem için yönetici yetkisi gereklidir."
        });
    }

    next();
}

module.exports = yoneticiKontrol;