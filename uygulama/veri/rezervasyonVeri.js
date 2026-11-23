const { yazmaDb, okumaDb } = require("./veritabani");

async function spRezervasyonYap(kullaniciId, menuId, porsiyon) {
    const [sonuc] = await yazmaDb.execute(
        "CALL sp_rezervasyon_yap(?, ?, ?)",
        [kullaniciId, menuId, porsiyon]
    );

    return sonuc[0][0];
}

async function kullaniciRezervasyonlariniGetir(kullaniciId) {
    const [satirlar] = await okumaDb.execute(
        `SELECT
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
         ORDER BY r.olusturma DESC`,
        [kullaniciId]
    );

    return satirlar;
}

async function spRezervasyonIptal(kullaniciId, rezervasyonId) {
    const [sonuc] = await yazmaDb.execute(
        "CALL sp_rezervasyon_iptal(?, ?)",
        [kullaniciId, rezervasyonId]
    );

    return sonuc[0][0];
}

module.exports = {
    spRezervasyonYap,
    kullaniciRezervasyonlariniGetir,
    spRezervasyonIptal
};