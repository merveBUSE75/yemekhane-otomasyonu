const { okumaDb } = require("../veri/veritabani");

// Kullanıcının bakiye hareketlerini listele
async function bakiyeHareketleriniGetir(req, res) {
    try {
        const kullaniciId = req.kullanici.id;

        const [hareketler] = await okumaDb.execute(`
            SELECT
                id,
                tur,
                tutar,
                rezervasyon_id,
                aciklama,
                DATE_FORMAT(
                    olusturma,
                    '%Y-%m-%d %H:%i:%s'
                ) AS tarih
            FROM bakiye_hareketleri
            WHERE kullanici_id = ?
            ORDER BY olusturma DESC, id DESC
            LIMIT 50
        `, [kullaniciId]);

        return res.json({
            durum: "başarılı",
            hareket_sayisi: hareketler.length,
            hareketler
        });

    } catch (error) {
        console.error(
            "Bakiye hareketleri hatası:",
            error.message
        );

        return res.status(500).json({
            durum: "hata",
            mesaj: "Bakiye hareketleri getirilemedi."
        });
    }
}

module.exports = {
    bakiyeHareketleriniGetir
};