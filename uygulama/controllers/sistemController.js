
const { yazmaDb, okumaDb } = require("../veri/veritabani");

// Veritabanı bağlantılarını kontrol eder
async function veritabaniKontrol(req, res) {
    try {
        await yazmaDb.query("SELECT 1");
        await okumaDb.query("SELECT 1");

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
