const { okumaDb, yazmaDb } = require("./veritabani");

async function yoneticiOzetVerileriniGetir() {
    const [
        [kullanicilar],
        [[menuler]],
        [[rezervasyonlar]],
        [[degerlendirmeler]]
    ] = await Promise.all([
        okumaDb.execute(`
            SELECT rol, COUNT(*) AS hesap_sayisi
            FROM kullanicilar
            WHERE aktif = 1
            GROUP BY rol
        `),
        okumaDb.execute(`
            SELECT
                COUNT(*) AS toplam_menu,
                COALESCE(SUM(tarih >= CURDATE()), 0) AS gelecek_menu
            FROM menuler
        `),
        okumaDb.execute(`
            SELECT
                COUNT(*) AS toplam,
                COALESCE(SUM(durum = 'aktif'), 0) AS aktif,
                COALESCE(SUM(durum = 'kullanildi'), 0) AS kullanildi,
                COALESCE(SUM(durum = 'iptal'), 0) AS iptal
            FROM rezervasyonlar
        `),
        okumaDb.execute(`
            SELECT
                COUNT(*) AS toplam,
                ROUND(AVG(puan), 2) AS ortalama_puan
            FROM degerlendirmeler
        `)
    ]);

    return {
        kullanicilar,
        menuler,
        rezervasyonlar,
        degerlendirmeler
    };
}

async function menuSecenekleriniGetir() {
    const [
        [yemekhaneler],
        [ogunler],
        [kategoriler],
        [yemekler]
    ] = await Promise.all([
        okumaDb.execute(`
            SELECT id, ad, konum, kapasite
            FROM yemekhaneler
            ORDER BY id
        `),
        okumaDb.execute(`
            SELECT
                id, ad, sira, son_saat,
                servis_baslangic, servis_bitis
            FROM ogunler
            ORDER BY sira
        `),
        okumaDb.execute(`
            SELECT id, ad, sira
            FROM yemek_kategorileri
            ORDER BY sira
        `),
        okumaDb.execute(`
            SELECT
                y.id,
                y.ad,
                y.kategori_id,
                k.ad AS kategori,
                y.kalori,
                y.vejetaryen,
                COALESCE(
                    GROUP_CONCAT(
                        DISTINCT a.ad
                        ORDER BY a.ad
                        SEPARATOR ', '
                    ),
                    ''
                ) AS alerjenler
            FROM yemekler y
            JOIN yemek_kategorileri k
                ON k.id = y.kategori_id
            LEFT JOIN yemek_alerjenleri ya
                ON ya.yemek_id = y.id
            LEFT JOIN alerjenler a
                ON a.id = ya.alerjen_id
            GROUP BY
                y.id,
                y.ad,
                y.kategori_id,
                k.ad,
                y.kalori,
                y.vejetaryen
            ORDER BY k.sira, y.ad
        `)
    ]);

    return {
        yemekhaneler,
        ogunler,
        kategoriler,
        yemekler
    };
}

async function yemekhaneVeOgunVarMi(yemekhaneId, ogunId) {
    const [satirlar] = await okumaDb.execute(
        `SELECT 1 AS gecerli
         FROM yemekhaneler y
         CROSS JOIN ogunler o
         WHERE y.id = ? AND o.id = ?`,
        [yemekhaneId, ogunId]
    );

    return satirlar.length > 0;
}

async function gecerliYemekSayisiGetir(yemekIds) {
    const yerTutucular = yemekIds.map(() => "?").join(",");
    const [satirlar] = await okumaDb.execute(
        `SELECT id FROM yemekler WHERE id IN (${yerTutucular})`,
        yemekIds
    );

    return satirlar.length;
}

async function yeniMenuOlustur(kayit) {
    const baglanti = await yazmaDb.getConnection();

    try {
        await baglanti.beginTransaction();

        const [menuSonucu] = await baglanti.execute(
            `INSERT INTO menuler (
                yemekhane_id,
                tarih,
                ogun_id,
                ogrenci_fiyati,
                personel_fiyati
            ) VALUES (?, ?, ?, ?, ?)`,
            [
                kayit.yemekhaneId,
                kayit.menuTarihi,
                kayit.ogunId,
                kayit.ogrenciFiyati,
                kayit.personelFiyati
            ]
        );

        const menuId = menuSonucu.insertId;
        const degerler = kayit.yemekIds.map(() => "(?, ?)").join(", ");
        const parametreler = kayit.yemekIds.flatMap(id => [menuId, id]);

        await baglanti.execute(
            `INSERT INTO menu_yemekleri (menu_id, yemek_id)
             VALUES ${degerler}`,
            parametreler
        );

        await baglanti.commit();
        return menuId;
    } catch (error) {
        await baglanti.rollback();
        throw error;
    } finally {
        baglanti.release();
    }
}

async function menuRaporlariniGetir() {
    const [menuler] = await okumaDb.execute(`
        SELECT
            d.menu_id,
            DATE_FORMAT(d.tarih, '%Y-%m-%d') AS tarih,
            d.yemekhane_id,
            d.yemekhane,
            d.ogun_id,
            d.ogun,
            d.kapasite,
            d.rezerve,
            d.bos_yer,
            d.doluluk_yuzde,
            d.rezervasyon_son,
            COALESCE(p.oy_sayisi, 0) AS oy_sayisi,
            p.ortalama_puan
        FROM v_menu_doluluk d
        LEFT JOIN v_menu_puan p
            ON p.menu_id = d.menu_id
        WHERE d.tarih >= CURDATE()
        ORDER BY
            d.tarih,
            d.yemekhane_id,
            d.ogun_id
    `);

    return menuler;
}

async function mevcutMenuyuGuncelle(menuId, ogrenciFiyati, personelFiyati, yemekIds) {
    const baglanti = await yazmaDb.getConnection();

    try {
        await baglanti.beginTransaction();

        const [mevcutMenu] = await baglanti.execute(
            "SELECT id, yemekhane_id, tarih, ogun_id FROM menuler WHERE id = ? FOR UPDATE",
            [menuId]
        );

        if (mevcutMenu.length === 0) {
            await baglanti.rollback();
            return null;
        }

        const eskiMenu = mevcutMenu[0];

        await baglanti.execute(
            `UPDATE menuler
             SET ogrenci_fiyati = ?,
                 personel_fiyati = ?
             WHERE id = ?`,
            [ogrenciFiyati, personelFiyati, menuId]
        );

        await baglanti.execute(
            "DELETE FROM menu_yemekleri WHERE menu_id = ?",
            [menuId]
        );

        const degerler = yemekIds.map(() => "(?, ?)").join(", ");
        const parametreler = yemekIds.flatMap(id => [menuId, id]);

        await baglanti.execute(
            `INSERT INTO menu_yemekleri (menu_id, yemek_id)
             VALUES ${degerler}`,
            parametreler
        );

        await baglanti.commit();
        return eskiMenu;
    } catch (error) {
        await baglanti.rollback();
        throw error;
    } finally {
        baglanti.release();
    }
}

async function menuDetayiniGetir(menuId) {
    const [[menu]] = await okumaDb.execute(
        `SELECT
            id,
            yemekhane_id,
            DATE_FORMAT(tarih, '%Y-%m-%d') AS tarih,
            ogun_id,
            ogrenci_fiyati,
            personel_fiyati
         FROM menuler
         WHERE id = ?
         LIMIT 1`,
        [menuId]
    );

    if (!menu) {
        return null;
    }

    const [yemekler] = await okumaDb.execute(
        `SELECT yemek_id
         FROM menu_yemekleri
         WHERE menu_id = ?
         ORDER BY yemek_id`,
        [menuId]
    );

    return {
        ...menu,
        yemek_ids: yemekler.map(y => Number(y.yemek_id))
    };
}

module.exports = {
    yoneticiOzetVerileriniGetir,
    menuSecenekleriniGetir,
    yemekhaneVeOgunVarMi,
    gecerliYemekSayisiGetir,
    yeniMenuOlustur,
    menuRaporlariniGetir,
    mevcutMenuyuGuncelle,
    menuDetayiniGetir
};