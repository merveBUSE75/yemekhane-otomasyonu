const { okumaDb, yazmaDb } = require("./veritabani");

async function aktifKullaniciGetir(kullaniciId) {
    const [satirlar] = await okumaDb.execute(
        `SELECT
            id, ad, soyad, eposta,
            rol, ogrenci_no, bakiye
         FROM kullanicilar
         WHERE id = ? AND aktif = 1
         LIMIT 1`,
        [kullaniciId]
    );

    return satirlar[0] || null;
}

async function kullaniciAlerjenleriniGetir(kullaniciId) {
    const [satirlar] = await okumaDb.execute(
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
        [kullaniciId]
    );

    return satirlar;
}

async function gecerliAlerjenIdleriniGetir(ids) {
    if (!ids.length) {
        return [];
    }

    const yerTutucular = ids.map(() => "?").join(",");
    const [satirlar] = await okumaDb.execute(
        `SELECT id FROM alerjenler WHERE id IN (${yerTutucular})`,
        ids
    );

    return satirlar;
}

async function kullaniciAlerjenleriniKaydet(kullaniciId, ids) {
    const baglanti = await yazmaDb.getConnection();

    try {
        await baglanti.beginTransaction();

        await baglanti.execute(
            `DELETE FROM kullanici_alerjenleri WHERE kullanici_id = ?`,
            [kullaniciId]
        );

        if (ids.length > 0) {
            const degerler = ids.map(() => "(?, ?)").join(", ");
            const parametreler = ids.flatMap(id => [kullaniciId, id]);

            await baglanti.execute(
                `INSERT INTO kullanici_alerjenleri (kullanici_id, alerjen_id)
                 VALUES ${degerler}`,
                parametreler
            );
        }

        await baglanti.commit();
    } catch (error) {
        await baglanti.rollback();
        throw error;
    } finally {
        baglanti.release();
    }
}

module.exports = {
    aktifKullaniciGetir,
    kullaniciAlerjenleriniGetir,
    gecerliAlerjenIdleriniGetir,
    kullaniciAlerjenleriniKaydet
};