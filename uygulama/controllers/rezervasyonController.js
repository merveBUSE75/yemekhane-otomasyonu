const { yazmaDb, okumaDb } = require("../veri/veritabani");

// Yeni rezervasyon oluştur
async function rezervasyonYap(req, res) {
    try {
        const menuId = Number(req.body.menu_id);
        const kullaniciId = req.kullanici.id;
        const porsiyon = req.body.porsiyon || "tam";

        if (!Number.isSafeInteger(menuId) || menuId <= 0) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Geçerli bir menü seçiniz."
            });
        }

        if (!["tam", "yarim"].includes(porsiyon)) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Geçersiz porsiyon seçimi."
            });
        }

        const [sonuc] = await yazmaDb.execute(
            "CALL sp_rezervasyon_yap(?, ?, ?)",
            [kullaniciId, menuId, porsiyon]
        );

        const islem = sonuc[0][0];

        return res.status(201).json({
            durum: "başarılı",
            mesaj: "Rezervasyonunuz oluşturuldu.",
            rezervasyon: {
                rezervasyon_id: islem.rezervasyon_id,
                ucret: islem.ucret,
                bakiye: islem.bakiye,
                porsiyon: islem.porsiyon
            }
        });

    } catch (error) {
        console.error("Rezervasyon hatası:", error.message);

        if (error.errno === 1644 || error.sqlState === "45000") {
            return res.status(400).json({
                durum: "hata",
                mesaj: error.message
            });
        }

        return res.status(500).json({
            durum: "hata",
            mesaj: "Rezervasyon sırasında sunucu hatası oluştu."
        });
    }
}


// Kullanıcının rezervasyonlarını listele
async function rezervasyonlarim(req, res) {
    try {
        const kullaniciId = req.kullanici.id;

        const [rezervasyonlar] = await okumaDb.execute(`
            SELECT
                r.id AS rezervasyon_id,
                r.menu_id,
                r.durum,
                r.ucret,
                r.porsiyon,
                DATE_FORMAT(r.olusturma, '%Y-%m-%d %H:%i:%s') AS olusturma,
                r.kullanma_zamani,
                r.iptal_zamani,
                DATE_FORMAT(v.tarih, '%Y-%m-%d') AS tarih,
                v.yemekhane,
                v.ogun
            FROM rezervasyonlar r
            INNER JOIN (
                SELECT
                    menu_id,
                    MAX(tarih) AS tarih,
                    MAX(yemekhane) AS yemekhane,
                    MAX(ogun) AS ogun
                FROM v_menu_detay
                GROUP BY menu_id
            ) v ON v.menu_id = r.menu_id
            WHERE r.kullanici_id = ?
            ORDER BY r.olusturma DESC
        `, [kullaniciId]);

        return res.json({
            durum: "başarılı",
            rezervasyon_sayisi: rezervasyonlar.length,
            rezervasyonlar
        });

    } catch (error) {
        console.error("Rezervasyon listeleme hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Rezervasyonlarınız getirilemedi."
        });
    }
}


// Rezervasyonu iptal et
async function rezervasyonIptal(req, res) {
    try {
        const rezervasyonId = Number(req.params.id);
        const kullaniciId = req.kullanici.id;

        if (!Number.isSafeInteger(rezervasyonId) || rezervasyonId <= 0) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Geçerli bir rezervasyon numarası giriniz."
            });
        }

        const [sonuc] = await yazmaDb.execute(
            "CALL sp_rezervasyon_iptal(?, ?)",
            [kullaniciId, rezervasyonId]
        );

        const islem = sonuc[0][0];

        return res.json({
            durum: "başarılı",
            mesaj: "Rezervasyon iptal edildi. Ücret bakiyenize iade edildi.",
            rezervasyon: {
                rezervasyon_id: islem.rezervasyon_id,
                iade: islem.iade,
                bakiye: islem.bakiye
            }
        });

    } catch (error) {
        console.error("Rezervasyon iptal hatası:", error.message);

        if (error.errno === 1644 || error.sqlState === "45000") {
            return res.status(400).json({
                durum: "hata",
                mesaj: error.message
            });
        }

        return res.status(500).json({
            durum: "hata",
            mesaj: "Rezervasyon iptal edilirken sunucu hatası oluştu."
        });
    }
}

module.exports = {
    rezervasyonYap,
    rezervasyonlarim,
    rezervasyonIptal
};