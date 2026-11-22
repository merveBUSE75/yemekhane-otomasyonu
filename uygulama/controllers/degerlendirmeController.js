const { yazmaDb, okumaDb } = require("../veri/veritabani");

// Öğrenci değerlendirme oluştur
async function degerlendirmeYap(req, res) {
    try {
        const kullaniciId = req.kullanici.id;
        const menuId = Number(req.body.menu_id);
        const puan = Number(req.body.puan);

        const yorum = typeof req.body.yorum === "string"
            ? req.body.yorum.trim()
            : "";

        // Menü kontrolü
        if (!Number.isSafeInteger(menuId) || menuId <= 0) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Geçerli bir menü seçiniz."
            });
        }

        // Puan kontrolü
        if (!Number.isInteger(puan) || puan < 1 || puan > 5) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Puan 1 ile 5 arasında olmalıdır."
            });
        }

        // Yorum uzunluğu kontrolü
        if (yorum.length > 500) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Yorum en fazla 500 karakter olabilir."
            });
        }

        // Öğrencinin bu menü için tamamlanmış rezervasyonu olmalı
        const [rezervasyonlar] = await okumaDb.execute(
            `SELECT id
             FROM rezervasyonlar
             WHERE kullanici_id = ?
               AND menu_id = ?
               AND durum = 'kullanildi'
             LIMIT 1`,
            [kullaniciId, menuId]
        );

        if (rezervasyonlar.length === 0) {
            return res.status(403).json({
                durum: "hata",
                mesaj: "Yalnızca kullandığınız menüleri değerlendirebilirsiniz."
            });
        }

        // Değerlendirmeyi kaydet
        const [sonuc] = await yazmaDb.execute(
            `INSERT INTO degerlendirmeler
             (kullanici_id, menu_id, puan, yorum)
             VALUES (?, ?, ?, ?)`,
            [kullaniciId, menuId, puan, yorum || null]
        );

        return res.status(201).json({
            durum: "başarılı",
            mesaj: "Değerlendirmeniz kaydedildi.",
            degerlendirme_id: sonuc.insertId
        });

    } catch (error) {
        console.error("Değerlendirme hatası:", error.message);

        if (error.errno === 1062) {
            return res.status(409).json({
                durum: "hata",
                mesaj: "Bu menüyü daha önce değerlendirdiniz."
            });
        }

        return res.status(500).json({
            durum: "hata",
            mesaj: "Değerlendirme kaydedilemedi."
        });
    }
}
// Öğrencinin değerlendirme yapabileceği menüleri getir
async function degerlendirmelerim(req, res) {
    try {
        const kullaniciId = req.kullanici.id;

        const [menuler] = await okumaDb.execute(`
            SELECT
                r.menu_id,
                DATE_FORMAT(MAX(v.tarih), '%Y-%m-%d') AS tarih,
                MAX(v.yemekhane) AS yemekhane,
                MAX(v.ogun) AS ogun,
                d.id AS degerlendirme_id,
                d.puan,
                d.yorum
            FROM rezervasyonlar r
            INNER JOIN v_menu_detay v
                ON v.menu_id = r.menu_id
            LEFT JOIN degerlendirmeler d
                ON d.kullanici_id = r.kullanici_id
                AND d.menu_id = r.menu_id
            WHERE r.kullanici_id = ?
                AND r.durum = 'kullanildi'
            GROUP BY
                r.menu_id,
                d.id,
                d.puan,
                d.yorum
            ORDER BY MAX(v.tarih) DESC
        `, [kullaniciId]);

        return res.json({
            durum: "başarılı",
            menu_sayisi: menuler.length,
            menuler
        });

    } catch (error) {
        console.error("Değerlendirme listesi hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Değerlendirme menüleri getirilemedi."
        });
    }
}
module.exports = {
    degerlendirmeYap,
    degerlendirmelerim
};