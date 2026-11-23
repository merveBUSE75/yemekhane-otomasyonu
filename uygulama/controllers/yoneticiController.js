const { okumaDb, yazmaDb } = require("../veri/veritabani");
const menuOnbellek = require("../veri/menuOnbellek");
// Yönetici paneli genel istatistikleri
async function yoneticiOzeti(req, res) {
    try {

        // Aktif kullanıcı sayıları
        const [kullanicilar] = await okumaDb.execute(`
            SELECT
                rol,
                COUNT(*) AS hesap_sayisi
            FROM kullanicilar
            WHERE aktif = 1
            GROUP BY rol
        `);

        // Menü istatistikleri
        const [[menuler]] = await okumaDb.execute(`
            SELECT
                COUNT(*) AS toplam_menu,
                COALESCE(
                    SUM(tarih >= CURDATE()),
                    0
                ) AS gelecek_menu
            FROM menuler
        `);

        // Rezervasyon istatistikleri
        const [[rezervasyonlar]] = await okumaDb.execute(`
            SELECT
                COUNT(*) AS toplam,
                COALESCE(SUM(durum = 'aktif'), 0) AS aktif,
                COALESCE(SUM(durum = 'kullanildi'), 0) AS kullanildi,
                COALESCE(SUM(durum = 'iptal'), 0) AS iptal
            FROM rezervasyonlar
        `);

        // Değerlendirme istatistikleri
        const [[degerlendirmeler]] = await okumaDb.execute(`
            SELECT
                COUNT(*) AS toplam,
                ROUND(AVG(puan), 2) AS ortalama_puan
            FROM degerlendirmeler
        `);

        return res.json({
            durum: "başarılı",

            kullanicilar: kullanicilar.map(k => ({
                rol: k.rol,
                hesap_sayisi: Number(k.hesap_sayisi)
            })),

            menuler: {
                toplam: Number(menuler.toplam_menu),
                gelecek: Number(menuler.gelecek_menu)
            },

            rezervasyonlar: {
                toplam: Number(rezervasyonlar.toplam),
                aktif: Number(rezervasyonlar.aktif),
                kullanildi: Number(rezervasyonlar.kullanildi),
                iptal: Number(rezervasyonlar.iptal)
            },

            degerlendirmeler: {
                toplam: Number(degerlendirmeler.toplam),
                ortalama_puan: degerlendirmeler.ortalama_puan === null
                    ? null
                    : Number(degerlendirmeler.ortalama_puan)
            }
        });

    } catch (error) {
        console.error("Yönetici paneli hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Yönetici istatistikleri getirilemedi."
        });
    }
}
// Menü oluşturma formu için gerekli seçenekleri getir
async function yoneticiSecenekleri(req, res) {
    try {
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

        return res.json({
            durum: "başarılı",
            yemekhaneler,
            ogunler,
            kategoriler,
            yemekler
        });

    } catch (error) {
        console.error(
            "Yönetici seçenekleri hatası:",
            error.message
        );

        return res.status(500).json({
            durum: "hata",
            mesaj: "Menü seçenekleri getirilemedi."
        });
    }
}
// Yeni menü oluştur
async function menuOlustur(req, res) {
    let baglanti;

    try {
        const {
            yemekhane_id,
            tarih,
            ogun_id,
            ogrenci_fiyati,
            personel_fiyati,
            yemek_ids
        } = req.body;

        const yemekhaneId = Number(yemekhane_id);
        const ogunId = Number(ogun_id);

        // Temel alan kontrolleri
        if (
            !Number.isInteger(yemekhaneId) ||
            yemekhaneId < 1 ||
            !Number.isInteger(ogunId) ||
            ogunId < 1
        ) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Yemekhane ve öğün seçimi geçersiz."
            });
        }

        // Tarih kontrolü
        const menuTarihi = String(tarih || "").trim();
        const tarihKontrol = new Date(menuTarihi + "T00:00:00Z");

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(menuTarihi) ||
            Number.isNaN(tarihKontrol.getTime()) ||
            tarihKontrol.toISOString().slice(0, 10) !== menuTarihi
        ) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Geçerli bir menü tarihi giriniz."
            });
        }

        // Fiyat kontrolü
        function fiyatKontrol(deger) {
            const metin = String(deger ?? "").trim();

            if (!/^\d{1,6}(\.\d{1,2})?$/.test(metin)) {
                return false;
            }

            const sayi = Number(metin);
            return Number.isFinite(sayi) && sayi >= 0;
        }

        if (
            !fiyatKontrol(ogrenci_fiyati) ||
            !fiyatKontrol(personel_fiyati)
        ) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Öğrenci ve personel fiyatlarını kontrol ediniz."
            });
        }

        // Yemek listesi kontrolü
        if (!Array.isArray(yemek_ids) || yemek_ids.length === 0) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Menüye en az bir yemek eklemelisiniz."
            });
        }

        const yemekIds = yemek_ids.map(Number);

        if (
            yemekIds.some(id => !Number.isInteger(id) || id < 1) ||
            new Set(yemekIds).size !== yemekIds.length
        ) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Yemek listesinde geçersiz veya tekrarlanan kayıt var."
            });
        }

        // Yazma işlemlerini kaynak veritabanında gerçekleştir
        baglanti = await yazmaDb.getConnection();

        await baglanti.beginTransaction();

        // Yemekhane ve öğün gerçekten var mı?
        const [gecerliMenuler] = await baglanti.execute(
    `SELECT 1 AS gecerli
     FROM yemekhaneler y
     CROSS JOIN ogunler o
     WHERE y.id = ? AND o.id = ?`,
    [yemekhaneId, ogunId]
);

        if (gecerliMenuler.length === 0) {
            await baglanti.rollback();

            return res.status(400).json({
                durum: "hata",
                mesaj: "Seçilen yemekhane veya öğün bulunamadı."
            });
        }

        // Seçilen yemeklerin tamamı mevcut mu?
        const yerTutucular = yemekIds.map(() => "?").join(",");

        const [gecerliYemekler] = await baglanti.execute(
            `SELECT id
             FROM yemekler
             WHERE id IN (${yerTutucular})`,
            yemekIds
        );

        if (gecerliYemekler.length !== yemekIds.length) {
            await baglanti.rollback();

            return res.status(400).json({
                durum: "hata",
                mesaj: "Seçilen yemeklerden bazıları bulunamadı."
            });
        }

        // Menü kaydını oluştur
        const [menuSonucu] = await baglanti.execute(
            `INSERT INTO menuler (
                yemekhane_id,
                tarih,
                ogun_id,
                ogrenci_fiyati,
                personel_fiyati
            ) VALUES (?, ?, ?, ?, ?)`,
            [
                yemekhaneId,
                menuTarihi,
                ogunId,
                ogrenci_fiyati,
                personel_fiyati
            ]
        );

        const menuId = menuSonucu.insertId;

        // Menüye yemekleri ekle
        const degerler = yemekIds
            .map(() => "(?, ?)")
            .join(", ");

        const parametreler = yemekIds.flatMap(id => [
            menuId,
            id
        ]);

        await baglanti.execute(
            `INSERT INTO menu_yemekleri (menu_id, yemek_id)
             VALUES ${degerler}`,
            parametreler
        );

        await baglanti.commit();
        await menuOnbellek.menuOnbelleğiniTemizle(
    yemekhaneId,
    menuTarihi,
    ogunId
);

        return res.status(201).json({
            durum: "başarılı",
            mesaj: "Menü başarıyla oluşturuldu.",
            menu_id: menuId
        });

    } catch (error) {
        if (baglanti) {
            await baglanti.rollback();
        }

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                durum: "hata",
                mesaj: "Bu yemekhane, tarih ve öğün için zaten bir menü var."
            });
        }

        console.error("Menü oluşturma hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Menü oluşturulamadı."
        });

    } finally {
        if (baglanti) {
            baglanti.release();
        }
    }
}
// Yönetici için menü doluluk ve puan raporu
async function yoneticiMenuRaporu(req, res) {
    try {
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

        return res.json({
            durum: "başarılı",
            menu_sayisi: menuler.length,
            menuler: menuler.map(menu => ({
                ...menu,
                kapasite: Number(menu.kapasite),
                rezerve: Number(menu.rezerve),
                bos_yer: Number(menu.bos_yer),
                doluluk_yuzde: Number(menu.doluluk_yuzde),
                oy_sayisi: Number(menu.oy_sayisi),
                ortalama_puan: menu.ortalama_puan === null
                    ? null
                    : Number(menu.ortalama_puan)
            }))
        });

    } catch (error) {
        console.error("Menü raporu hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Menü raporu getirilemedi."
        });
    }
}
// Mevcut menüyü düzenle
async function menuGuncelle(req, res) {
    let baglanti;

    try {
        const menuId = Number(req.params.id);

        const {
            ogrenci_fiyati,
            personel_fiyati,
            yemek_ids
        } = req.body;

        if (!Number.isInteger(menuId) || menuId < 1) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Geçersiz menü numarası."
            });
        }

        function fiyatGecerli(deger) {
            const metin = String(deger ?? "").trim();

            return /^\d{1,6}(\.\d{1,2})?$/.test(metin)
                && Number(metin) >= 0;
        }

        if (
            !fiyatGecerli(ogrenci_fiyati) ||
            !fiyatGecerli(personel_fiyati)
        ) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Menü fiyatlarını kontrol ediniz."
            });
        }

        if (!Array.isArray(yemek_ids) || yemek_ids.length === 0) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "En az bir yemek seçmelisiniz."
            });
        }

        const yemekIds = yemek_ids.map(Number);

        if (
            yemekIds.some(id => !Number.isInteger(id) || id < 1) ||
            new Set(yemekIds).size !== yemekIds.length
        ) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Yemek listesi geçersiz."
            });
        }

        baglanti = await yazmaDb.getConnection();

        await baglanti.beginTransaction();

        const [mevcutMenu] = await baglanti.execute(
           "SELECT id, yemekhane_id, tarih, ogun_id FROM menuler WHERE id = ? FOR UPDATE",
            [menuId]
        );

        if (mevcutMenu.length === 0) {
            
            await baglanti.rollback();

            return res.status(404).json({
                durum: "hata",
                mesaj: "Düzenlenecek menü bulunamadı."
            });
        }
        const eskiMenu = mevcutMenu[0];

        const yerTutucular = yemekIds.map(() => "?").join(",");

        const [gecerliYemekler] = await baglanti.execute(
            `SELECT id FROM yemekler
             WHERE id IN (${yerTutucular})`,
            yemekIds
        );

        if (gecerliYemekler.length !== yemekIds.length) {
            await baglanti.rollback();

            return res.status(400).json({
                durum: "hata",
                mesaj: "Seçilen yemeklerden bazıları bulunamadı."
            });
        }

        await baglanti.execute(
            `UPDATE menuler
             SET ogrenci_fiyati = ?,
                 personel_fiyati = ?
             WHERE id = ?`,
            [ogrenci_fiyati, personel_fiyati, menuId]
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
        await menuOnbellek.menuOnbelleğiniTemizle(
    Number(eskiMenu.yemekhane_id),
    eskiMenu.tarih,
    Number(eskiMenu.ogun_id)
);

        return res.json({
            durum: "başarılı",
            mesaj: "Menü başarıyla güncellendi.",
            menu_id: menuId
        });

    } catch (error) {
        if (baglanti) {
            await baglanti.rollback();
        }

        console.error("Menü güncelleme hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Menü güncellenemedi."
        });

    } finally {
        if (baglanti) {
            baglanti.release();
        }
    }
}
// Düzenlenecek menünün bilgilerini getir
async function yoneticiMenuDetayi(req, res) {
    try {
        const menuId = Number(req.params.id);

        if (!Number.isInteger(menuId) || menuId < 1) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "Geçersiz menü numarası."
            });
        }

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
            return res.status(404).json({
                durum: "hata",
                mesaj: "Menü bulunamadı."
            });
        }

        const [yemekler] = await okumaDb.execute(
            `SELECT yemek_id
             FROM menu_yemekleri
             WHERE menu_id = ?
             ORDER BY yemek_id`,
            [menuId]
        );

        return res.json({
            durum: "başarılı",
            menu: {
                ...menu,
                yemek_ids: yemekler.map(y => Number(y.yemek_id))
            }
        });

    } catch (error) {
        console.error("Menü detay hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Menü bilgileri getirilemedi."
        });
    }
}
module.exports = {
    yoneticiOzeti,
    yoneticiSecenekleri,
    menuOlustur,
    yoneticiMenuRaporu,
    menuGuncelle,
    yoneticiMenuDetayi
};