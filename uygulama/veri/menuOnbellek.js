const redisClient = require("./redis");

// Yerel tarihi YYYY-MM-DD biçiminde getir
function yerelTarih() {
    const simdi = new Date();

    const yil = simdi.getFullYear();
    const ay = String(simdi.getMonth() + 1).padStart(2, "0");
    const gun = String(simdi.getDate()).padStart(2, "0");

    return `${yil}-${ay}-${gun}`;
}

// Menü tarihini standart biçime getir
function tarihStandart(value) {
    if (value instanceof Date) {
        const yil = value.getFullYear();
        const ay = String(value.getMonth() + 1).padStart(2, "0");
        const gun = String(value.getDate()).padStart(2, "0");

        return `${yil}-${ay}-${gun}`;
    }

    return String(value).slice(0, 10);
}

// Ana menü önbellek anahtarı
function menuAnahtari(yemekhaneId, tarih, ogunId) {
    return `menu:${yemekhaneId}:${tarih}:${ogunId}`;
}

// Liste indeksi anahtarı
function indeksAnahtari(tip, tarih) {
    return `menu:index:${tip}:${tarih}`;
}

// Belirtilen tarihin sonuna kadar kalan saniye
function gunSonunaKalanSaniye(tarih) {
    const [yil, ay, gun] = tarih.split("-").map(Number);

    const bitis = new Date(yil, ay - 1, gun + 1, 0, 0, 0);

    return Math.max(
        1,
        Math.ceil((bitis.getTime() - Date.now()) / 1000)
    );
}

// Redis üzerinden menü listesini getir
async function onbellektenMenuleriGetir(tip, tarih) {
    if (!redisClient.isOpen) {
        return null;
    }

    const indeks = indeksAnahtari(tip, tarih);

    try {
        const kayit = await redisClient.get(indeks);

        if (kayit === null) {
            console.log("Menü önbellek MISS:", indeks);
            return null;
        }

        const anahtarlar = JSON.parse(kayit);

        if (!Array.isArray(anahtarlar)) {
            await redisClient.del(indeks);
            return null;
        }

        if (anahtarlar.length === 0) {
            console.log("Menü önbellek HIT:", indeks);
            return [];
        }

        const degerler = await redisClient.mGet(anahtarlar);

        if (degerler.some(deger => deger === null)) {
            await redisClient.del(indeks);
            return null;
        }

        console.log("Menü önbellek HIT:", indeks);

        return degerler.map(deger => JSON.parse(deger));

    } catch (error) {
        console.error("Menü önbellek okuma hatası:", error.message);
        return null;
    }
}

// Menü listesini Redis'e kaydet
async function onbellegeMenuleriKaydet(tip, tarih, menuler) {
    if (!redisClient.isOpen) {
        return;
    }

    try {
        const anahtarlar = [];

        for (const menu of menuler) {
            const menuTarihi = tarihStandart(menu.tarih);

            const anahtar = menuAnahtari(
                menu.yemekhane_id,
                menuTarihi,
                menu.ogun_id
            );

            const sure = gunSonunaKalanSaniye(menuTarihi);

            await redisClient.set(
                anahtar,
                JSON.stringify(menu),
                { EX: sure }
            );

            anahtarlar.push(anahtar);
        }

        const indeks = indeksAnahtari(tip, tarih);

        await redisClient.set(
            indeks,
            JSON.stringify(anahtarlar),
            { EX: gunSonunaKalanSaniye(tarih) }
        );

        console.log("Menüler Redis önbelleğine kaydedildi.");

    } catch (error) {
        console.error("Menü önbellek kayıt hatası:", error.message);
    }
}

// Menü değiştiğinde eski önbellek kayıtlarını sil
async function menuOnbelleğiniTemizle(yemekhaneId, tarih, ogunId) {
    if (!redisClient.isOpen) {
        return;
    }

    try {
        const menuTarihi = tarihStandart(tarih);

        const anahtar = menuAnahtari(
            yemekhaneId,
            menuTarihi,
            ogunId
        );

        await redisClient.del(anahtar);

        // Günlük liste önbelleğini temizle
        await redisClient.del(
            indeksAnahtari("gunluk", menuTarihi)
        );

        // Menü önümüzdeki 7 gün içindeyse haftalık listeyi de temizle
        const bugun = yerelTarih();

        const [yil, ay, gun] = bugun.split("-").map(Number);
        const yediGunSonra = new Date(yil, ay - 1, gun + 7);

        const sonTarih = [
            yediGunSonra.getFullYear(),
            String(yediGunSonra.getMonth() + 1).padStart(2, "0"),
            String(yediGunSonra.getDate()).padStart(2, "0")
        ].join("-");

        if (menuTarihi >= bugun && menuTarihi <= sonTarih) {
            await redisClient.del(
                indeksAnahtari("haftalik", bugun)
            );
        }

        console.log("Menü önbelleği temizlendi:", anahtar);

    } catch (error) {
        console.error("Menü önbellek temizleme hatası:", error.message);
    }
}
async function eskiMenuAnahtarlariniTemizle() {
    if (!redisClient.isOpen) {
        return 0;
    }

    let cursor = "0";
    let silinenSayisi = 0;

    try {
        do {
            const sonuc = await redisClient.scan(cursor, {
                MATCH: "menu:*",
                COUNT: 100
            });

            cursor = String(sonuc.cursor);
            const anahtarlar = sonuc.keys || [];

            if (anahtarlar.length > 0) {
                await redisClient.del(anahtarlar);
                silinenSayisi += anahtarlar.length;
            }
        } while (cursor !== "0");

        console.log("Eski menü önbellek anahtarları temizlendi:", silinenSayisi);
        return silinenSayisi;
    } catch (error) {
        console.error("Eski menü anahtarları temizleme hatası:", error.message);
        return 0;
    }
}

module.exports = {
    yerelTarih,
    tarihStandart,
    menuAnahtari,
    indeksAnahtari,
    onbellektenMenuleriGetir,
    onbellegeMenuleriKaydet,
    menuOnbelleğiniTemizle
};