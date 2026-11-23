const { veritabaniSaglikKontrol } = require("../veri/sistemVeri");

async function veritabaniKontrol(req, res) {
    try {
        await veritabaniSaglikKontrol();

        res.json({
            durum: "başarılı",
            mesaj: "MySQL kaynak ve replika bağlantıları çalışıyor."
        });
    } catch (error) {
        console.error("Veritabanı bağlantı hatası:", error.message);

        res.status(500).json({
            durum: "hata",
            mesaj: "Veritabanı bağlantısı kurulamadı."
        });
    }
}

module.exports = {
    veritabaniKontrol
};