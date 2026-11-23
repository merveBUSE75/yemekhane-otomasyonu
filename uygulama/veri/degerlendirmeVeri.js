const { yazmaDb, okumaDb } = require("./veritabani");

async function kullanilmisRezervasyonVarMi(kullaniciId, menuId) {
    const [satirlar] = await okumaDb.execute(
        `SELECT id
         FROM rezervasyonlar
         WHERE kullanici_id = ?
           AND menu_id = ?
           AND durum = 'kullanildi'
         LIMIT 1`,
        [kullaniciId, menuId]
    );

    return satirlar.length > 0;
}

async function degerlendirmeEkle(kullaniciId, menuId, puan, yorum) {
    const [sonuc] = await yazmaDb.execute(
        `INSERT INTO degerlendirmeler
         (kullanici_id, menu_id, puan, yorum)
         VALUES (?, ?, ?, ?)`,
        [kullaniciId, menuId, puan, yorum || null]
    );

    return sonuc.insertId;
}

async function kullaniciDegerlendirmeMenuleriniGetir(kullaniciId) {
    const [satirlar] = await okumaDb.execute(
        `SELECT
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
         ORDER BY MAX(v.tarih) DESC`,
        [kullaniciId]
    );

    return satirlar;
}

module.exports = {
    kullanilmisRezervasyonVarMi,
    degerlendirmeEkle,
    kullaniciDegerlendirmeMenuleriniGetir
};