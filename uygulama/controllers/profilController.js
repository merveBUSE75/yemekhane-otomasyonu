const { okumaDb } = require("../veri/veritabani");

// Giriş yapan kullanıcının profil bilgilerini getir
async function profilGetir(req, res) {
    try {
        const [kullanicilar] = await okumaDb.execute(
            `SELECT
                id,
                ad,
                soyad,
                eposta,
                rol,
                ogrenci_no,
                bakiye
             FROM kullanicilar
             WHERE id = ? AND aktif = 1
             LIMIT 1`,
            [req.kullanici.id]
        );

        if (kullanicilar.length === 0) {
            return res.status(404).json({
                durum: "hata",
                mesaj: "Kullanıcı bulunamadı."
            });
        }

        res.json({
            durum: "başarılı",
            kullanici: kullanicilar[0]
        });

    } catch (error) {
        console.error("Profil hatası:", error.message);

        res.status(500).json({
            durum: "hata",
            mesaj: "Profil bilgileri alınamadı."
        });
    }
}

module.exports = {
    profilGetir
};