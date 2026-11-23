const { yazmaDb, okumaDb } = require("./veritabani");

async function spBakiyeYukle(kullaniciId, tutar) {
    const [sonuc] = await yazmaDb.execute(
        "CALL sp_bakiye_yukle(?, ?)",
        [kullaniciId, tutar]
    );

    return sonuc[0][0];
}

async function bakiyeHareketleriniListele(kullaniciId, limit = 50) {
    const guvenliLimit = Number.isInteger(limit) && limit > 0 ? limit : 50;
    const [satirlar] = await okumaDb.execute(
        `SELECT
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
         LIMIT ${guvenliLimit}`,
        [kullaniciId]
    );

    return satirlar;
}

module.exports = {
    spBakiyeYukle,
    bakiyeHareketleriniListele
};