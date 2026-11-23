const { okumaDb } = require("../veri/veritabani");
const {
    yerelTarih,
    onbellektenMenuleriGetir,
    onbellegeMenuleriKaydet
} = require("../veri/menuOnbellek");

function rolFiyatiniSec(satir, rol) {
    return rol === "ogrenci" ? satir.ogrenci_fiyati : satir.personel_fiyati;
}

// Bugünün menülerini getir
async function gununMenusu(req, res) {
    try {
        const bugun = yerelTarih();
        const rol = req.kullanici?.rol || "ogrenci";

        const onbellekMenuleri = await onbellektenMenuleriGetir(
            "gunluk",
            bugun
        );

        if (onbellekMenuleri !== null) {
            const guncelFiyatli = onbellekMenuleri.map(menu => ({
                ...menu,
                fiyat: rol === "ogrenci" ? menu.ogrenci_fiyati : menu.personel_fiyati
            }));

            return res.json({
                durum: "başarılı",
                menu_sayisi: guncelFiyatli.length,
                menuler: guncelFiyatli
            });
        }

        const [satirlar] = await okumaDb.execute(`
            SELECT
                v.menu_id,
                v.tarih,
                v.yemekhane_id,
                v.yemekhane,
                v.ogun_id,
                v.ogun,
                v.rezervasyon_son,
                (NOW() >= v.rezervasyon_son) AS son_saat_gecti,
                v.ogrenci_fiyati,
                v.personel_fiyati,
                COALESCE(d.bos_yer, 0) AS bos_yer,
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
            WHERE v.tarih = ?
            ORDER BY v.menu_id, v.kategori_sira, v.yemek
        `, [bugun]);

        const menuHaritasi = new Map();

        for (const satir of satirlar) {
            if (!menuHaritasi.has(satir.menu_id)) {
                menuHaritasi.set(satir.menu_id, {
                    menu_id: satir.menu_id,
                    tarih: satir.tarih,
                    yemekhane_id: satir.yemekhane_id,
                    yemekhane: satir.yemekhane,
                    ogun_id: satir.ogun_id,
                    ogun: satir.ogun,
                    rezervasyon_son: satir.rezervasyon_son,
                    son_saat_gecti: Boolean(satir.son_saat_gecti),
                    ogrenci_fiyati: satir.ogrenci_fiyati,
                    personel_fiyati: satir.personel_fiyati,
                    fiyat: rolFiyatiniSec(satir, rol),
                    bos_yer: Number(satir.bos_yer) || 0,
                    oy_sayisi: Number(satir.oy_sayisi) || 0,
                    ortalama_puan: satir.ortalama_puan == null
                        ? null
                        : Number(satir.ortalama_puan),
                    yemekler: []
                });
            }

            if (satir.yemek_id !== null && satir.yemek) {
                menuHaritasi.get(satir.menu_id).yemekler.push({
                    yemek_id: satir.yemek_id,
                    yemek: satir.yemek,
                    kategori: satir.kategori,
                    kategori_sira: satir.kategori_sira,
                    kalori: satir.kalori,
                    vejetaryen: Boolean(satir.vejetaryen),
                    alerjenler: satir.alerjenler
                });
            }
        }

        const menuler = Array.from(menuHaritasi.values());

        await onbellegeMenuleriKaydet(
            "gunluk",
            bugun,
            menuler
        );

        return res.json({
            durum: "başarılı",
            menu_sayisi: menuler.length,
            menuler
        });

    } catch (error) {
        console.error("Günlük menü hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Günlük menüler yüklenemedi."
        });
    }
}

// Gelecek 7 günün menülerini getir
async function haftalikMenu(req, res) {
    try {
        const bugun = yerelTarih();
        const rol = req.kullanici?.rol || "ogrenci";

        const onbellekMenuleri = await onbellektenMenuleriGetir(
            "haftalik",
            bugun
        );

        if (onbellekMenuleri !== null) {
            const guncelFiyatli = onbellekMenuleri.map(menu => ({
                ...menu,
                fiyat: rol === "ogrenci" ? menu.ogrenci_fiyati : menu.personel_fiyati
            }));

            return res.json({
                durum: "başarılı",
                menu_sayisi: guncelFiyatli.length,
                menuler: guncelFiyatli
            });
        }

        const [satirlar] = await okumaDb.execute(`
            SELECT
                v.menu_id,
                DATE_FORMAT(v.tarih, '%Y-%m-%d') AS tarih,
                v.yemekhane_id,
                v.yemekhane,
                v.ogun_id,
                v.ogun,
                v.ogun_sira,
                v.rezervasyon_son,
                (NOW() >= v.rezervasyon_son) AS son_saat_gecti,
                v.ogrenci_fiyati,
                v.personel_fiyati,
                COALESCE(d.bos_yer, 0) AS bos_yer,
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
            WHERE v.tarih BETWEEN ?
                AND DATE_ADD(?, INTERVAL 6 DAY)
            ORDER BY
                v.tarih,
                v.yemekhane_id,
                v.ogun_sira,
                v.kategori_sira
        `, [bugun, bugun]);

        const menuHaritasi = new Map();

        for (const satir of satirlar) {
            if (!menuHaritasi.has(satir.menu_id)) {
                menuHaritasi.set(satir.menu_id, {
                    menu_id: satir.menu_id,
                    tarih: satir.tarih,
                    yemekhane_id: satir.yemekhane_id,
                    yemekhane: satir.yemekhane,
                    ogun_id: satir.ogun_id,
                    ogun: satir.ogun,
                    rezervasyon_son: satir.rezervasyon_son,
                    son_saat_gecti: Boolean(satir.son_saat_gecti),
                    ogrenci_fiyati: satir.ogrenci_fiyati,
                    personel_fiyati: satir.personel_fiyati,
                    fiyat: rolFiyatiniSec(satir, rol),
                    bos_yer: Number(satir.bos_yer) || 0,
                    oy_sayisi: Number(satir.oy_sayisi) || 0,
                    ortalama_puan: satir.ortalama_puan == null
                        ? null
                        : Number(satir.ortalama_puan),
                    yemekler: []
                });
            }

            if (satir.yemek_id !== null && satir.yemek) {
                menuHaritasi.get(satir.menu_id).yemekler.push({
                    yemek_id: satir.yemek_id,
                    yemek: satir.yemek,
                    kategori: satir.kategori,
                    kategori_sira: satir.kategori_sira,
                    kalori: satir.kalori,
                    vejetaryen: Boolean(satir.vejetaryen),
                    alerjenler: satir.alerjenler
                });
            }
        }

        const menuler = Array.from(menuHaritasi.values());

        await onbellegeMenuleriKaydet(
            "haftalik",
            bugun,
            menuler
        );

        return res.json({
            durum: "başarılı",
            menu_sayisi: menuler.length,
            menuler
        });

    } catch (error) {
        console.error("Haftalık menü hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Haftalık menüler getirilemedi."
        });
    }
}

// Controller fonksiyonlarını dışa aktar
module.exports = {
    gununMenusu,
    haftalikMenu
};