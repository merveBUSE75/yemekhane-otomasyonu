const { okumaDb } = require("./veritabani");

async function tarihAraligiMenuleriniGetir(baslangicTarih, bitisTarih) {
    const [satirlar] = await okumaDb.execute(
        `SELECT
            v.menu_id,
            DATE_FORMAT(v.tarih, '%Y-%m-%d') AS tarih,
            v.yemekhane_id,
            v.yemekhane,
            v.ogun_id,
            v.ogun,
            v.ogun_sira,
            DATE_FORMAT(v.rezervasyon_son, '%Y-%m-%d %H:%i:%s') AS rezervasyon_son,
            (NOW() >= v.rezervasyon_son) AS son_saat_gecti,
            v.ogrenci_fiyati,
            v.personel_fiyati,
            COALESCE(d.bos_yer, 0) AS bos_yer,
            COALESCE(d.kapasite, 0) AS kapasite,
            COALESCE(d.rezerve, 0) AS rezerve,
            v.yemek_id,
            v.yemek,
            v.kategori_id,
            v.kategori,
            v.kategori_sira,
            v.kalori,
            v.vejetaryen,
            v.alerjenler,
            COALESCE(p.oy_sayisi, 0) AS oy_sayisi,
            p.ortalama_puan
         FROM v_menu_detay v
         LEFT JOIN v_menu_doluluk d
            ON d.menu_id = v.menu_id
         LEFT JOIN v_menu_puan p
            ON p.menu_id = v.menu_id
         WHERE v.tarih BETWEEN ? AND ?
         ORDER BY
            v.tarih,
            v.yemekhane_id,
            v.ogun_sira,
            v.kategori_sira,
            v.yemek`,
        [baslangicTarih, bitisTarih]
    );

    return satirlar;
}

module.exports = {
    tarihAraligiMenuleriniGetir
};