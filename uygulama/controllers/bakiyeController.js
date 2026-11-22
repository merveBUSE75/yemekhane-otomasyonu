const { yazmaDb } = require("../veri/veritabani");

// Kullanıcının bakiyesine para yükle
async function bakiyeYukle(req, res) {
    try {
        const kullaniciId = req.kullanici.id;
        const tutar = Number(req.body.tutar);

        // Tutar kontrolü
        if (!Number.isFinite(tutar) || tutar < 10 || tutar > 1000) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Yükleme tutarı 10 ile 1000 TL arasında olmalıdır."
            });
        }

        // Bakiye yükleme prosedürünü çalıştır
        const [sonuc] = await yazmaDb.execute(
            "CALL sp_bakiye_yukle(?, ?)",
            [kullaniciId, tutar]
        );

        const islem = sonuc[0][0];

        return res.json({
            durum: "başarılı",
            mesaj: "Bakiye yükleme işlemi başarılı.",
            hareket_id: islem.hareket_id,
            yeni_bakiye: islem.bakiye
        });

    } catch (error) {
        console.error("Bakiye yükleme hatası:", error.message);

        if (error.errno === 1644 || error.sqlState === "45000") {
            return res.status(400).json({
                durum: "hata",
                mesaj: error.message
            });
        }

        return res.status(500).json({
            durum: "hata",
            mesaj: "Bakiye yükleme sırasında sunucu hatası oluştu."
        });
    }
}

module.exports = {
    bakiyeYukle
};