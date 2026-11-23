const { okumaDb, yazmaDb } = require("../veri/veritabani");

// Kullanıcı profilini getir
async function profilGetir(req, res) {
    try {
        const [kullanicilar] = await okumaDb.execute(
            `SELECT
                id, ad, soyad, eposta,
                rol, ogrenci_no, bakiye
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

        return res.json({
            durum: "başarılı",
            kullanici: kullanicilar[0]
        });

    } catch (error) {
        console.error("Profil hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Profil bilgileri alınamadı."
        });
    }
}


// Kullanıcının alerjen tercihlerini getir
async function alerjenTercihleriniGetir(req, res) {
    try {
        const [alerjenler] = await okumaDb.execute(
            `SELECT
                a.id,
                a.ad,
                CASE
                    WHEN ka.kullanici_id IS NULL THEN 0
                    ELSE 1
                END AS secili
             FROM alerjenler a
             LEFT JOIN kullanici_alerjenleri ka
                ON ka.alerjen_id = a.id
                AND ka.kullanici_id = ?
             ORDER BY a.id`,
            [req.kullanici.id]
        );

        return res.json({
            durum: "başarılı",
            alerjenler
        });

    } catch (error) {
        console.error("Alerjen tercihleri hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Alerjen tercihleri getirilemedi."
        });
    }
}


// Kullanıcının alerjen tercihlerini kaydet
async function alerjenTercihleriniKaydet(req, res) {
    let baglanti;

    try {
        const gelenIds = req.body.alerjen_ids;

        if (!Array.isArray(gelenIds)) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Alerjen listesi geçersiz."
            });
        }

        const ids = gelenIds.map(Number);

        if (
            ids.some(id => !Number.isInteger(id) || id <= 0) ||
            new Set(ids).size !== ids.length
        ) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Geçersiz veya tekrarlanan alerjen seçimi."
            });
        }

        baglanti = await yazmaDb.getConnection();
        await baglanti.beginTransaction();

        if (ids.length > 0) {
            const yerTutucular = ids.map(() => "?").join(",");

            const [gecerliIds] = await baglanti.execute(
                `SELECT id FROM alerjenler
                 WHERE id IN (${yerTutucular})`,
                ids
            );

            if (gecerliIds.length !== ids.length) {
                await baglanti.rollback();

                return res.status(400).json({
                    durum: "hata",
                    mesaj: "Seçilen alerjenlerden bazıları bulunamadı."
                });
            }
        }

        await baglanti.execute(
            `DELETE FROM kullanici_alerjenleri
             WHERE kullanici_id = ?`,
            [req.kullanici.id]
        );

        if (ids.length > 0) {
            const degerler = ids.map(() => "(?, ?)").join(", ");
            const parametreler = ids.flatMap(id => [
                req.kullanici.id,
                id
            ]);

            await baglanti.execute(
                `INSERT INTO kullanici_alerjenleri
                    (kullanici_id, alerjen_id)
                 VALUES ${degerler}`,
                parametreler
            );
        }

        await baglanti.commit();

        return res.json({
            durum: "başarılı",
            mesaj: "Alerjen tercihleriniz kaydedildi.",
            kayit_sayisi: ids.length
        });

    } catch (error) {
        if (baglanti) {
            await baglanti.rollback();
        }

        console.error("Alerjen kaydetme hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Alerjen tercihleriniz kaydedilemedi."
        });

    } finally {
        if (baglanti) {
            baglanti.release();
        }
    }
}

module.exports = {
    profilGetir,
    alerjenTercihleriniGetir,
    alerjenTercihleriniKaydet
};