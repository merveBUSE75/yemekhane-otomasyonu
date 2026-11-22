// Yönetici paneli istatistiklerini yükle
async function yoneticiOzetiniYukle() {
    const mesaj = document.getElementById("yonetici-mesaj");

    try {
        const response = await fetch("/api/yonetici/ozet");

        if (response.status === 401) {
            window.location.replace("/");
            return;
        }

        if (response.status === 403) {
            window.location.replace("/dashboard.html");
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.mesaj || "İstatistikler yüklenemedi.");
        }

        const ogrenci = data.kullanicilar.find(
            k => k.rol === "ogrenci"
        );

        const personel = data.kullanicilar.find(
            k => k.rol === "personel"
        );

        document.getElementById("yonetici-ogrenci").textContent =
            ogrenci ? ogrenci.hesap_sayisi : 0;

        document.getElementById("yonetici-personel").textContent =
            personel ? personel.hesap_sayisi : 0;

        document.getElementById("yonetici-menu").textContent =
            data.menuler.toplam;

        document.getElementById("yonetici-gelecek-menu").textContent =
            data.menuler.gelecek;

        document.getElementById("yonetici-rezervasyon").textContent =
            data.rezervasyonlar.toplam;

        document.getElementById("yonetici-aktif-rezervasyon").textContent =
            data.rezervasyonlar.aktif;

        document.getElementById("yonetici-degerlendirme").textContent =
            data.degerlendirmeler.toplam;

        const ortalama = data.degerlendirmeler.ortalama_puan;

        document.getElementById("yonetici-ortalama").textContent =
            ortalama === null
                ? "Henüz yok"
                : Number(ortalama).toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }) + " / 5 ⭐";

        document.getElementById("yonetici-kullanilmis").textContent =
            data.rezervasyonlar.kullanildi;

        document.getElementById("yonetici-iptal").textContent =
            data.rezervasyonlar.iptal;

        mesaj.textContent = "Yönetici bilgileri başarıyla yüklendi.";
        mesaj.style.color = "#23834c";

    } catch (error) {
        console.error("Yönetici paneli hatası:", error);
        mesaj.textContent = error.message;
        mesaj.style.color = "#c0392b";
    }
}


// Menü oluşturma seçeneklerini API'den getir
async function yoneticiSecenekleriniYukle() {
    const liste = document.getElementById("menu-yemek-listesi");

    try {
        const response = await fetch("/api/yonetici/secenekler");

        if (response.status === 401) {
            window.location.replace("/");
            return;
        }

        if (response.status === 403) {
            window.location.replace("/dashboard.html");
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.mesaj || "Menü seçenekleri yüklenemedi.");
        }

        const yemekhaneSecici =
            document.getElementById("menu-yemekhane");

        const ogunSecici =
            document.getElementById("menu-ogun");

        data.yemekhaneler.forEach(yemekhane => {
            const option = document.createElement("option");
            option.value = yemekhane.id;
            option.textContent = yemekhane.ad +
                " (" + yemekhane.kapasite + " kişi)";

            yemekhaneSecici.appendChild(option);
        });

        data.ogunler.forEach(ogun => {
            const option = document.createElement("option");
            option.value = ogun.id;
            option.textContent = ogun.ad;

            ogunSecici.appendChild(option);
        });

        // Bugünün tarihini yerel saatle hesapla
        const simdi = new Date();
        const yerelTarih = new Date(
            simdi.getTime() - simdi.getTimezoneOffset() * 60000
        ).toISOString().slice(0, 10);

        const tarihAlani = document.getElementById("menu-tarih");
        tarihAlani.min = yerelTarih;

        // Yemekleri kategorilerine göre grupla
        liste.replaceChildren();

        data.kategoriler.forEach(kategori => {
            const kategoriYemekleri = data.yemekler.filter(
                yemek => Number(yemek.kategori_id) === Number(kategori.id)
            );

            if (kategoriYemekleri.length === 0) return;

            const grup = document.createElement("fieldset");
            grup.className = "admin-meal-group";

            const baslik = document.createElement("legend");
            baslik.textContent = kategori.ad;
            grup.appendChild(baslik);

            kategoriYemekleri.forEach(yemek => {
                const etiket = document.createElement("label");
                etiket.className = "admin-meal-option";

                const checkbox = document.createElement("input");
                checkbox.type = "checkbox";
                checkbox.name = "menu-yemek";
                checkbox.value = yemek.id;

                const bilgi = document.createElement("span");
                bilgi.className = "admin-meal-info";

                const yemekAdi = document.createElement("strong");
                yemekAdi.textContent = yemek.ad;

                const detay = document.createElement("small");

                let detayMetni = yemek.kalori + " kcal";

                if (yemek.vejetaryen) {
                    detayMetni += " · Vejetaryen";
                }

                if (yemek.alerjenler) {
                    detayMetni += " · Alerjen: " + yemek.alerjenler;
                }

                detay.textContent = detayMetni;

                bilgi.append(yemekAdi, detay);
                etiket.append(checkbox, bilgi);
                grup.appendChild(etiket);
            });

            liste.appendChild(grup);
        });

    } catch (error) {
        console.error("Menü seçenekleri hatası:", error);
        liste.textContent = error.message;
    }
}


// Yeni menü oluşturma formunu bağla
function menuOlusturmaFormunuBagla() {
    const form = document.getElementById("menu-olustur-form");
    const buton = document.getElementById("menu-olustur-button");
    const mesaj = document.getElementById("menu-form-mesaj");

    if (!form) return;

    form.addEventListener("submit", async function(event) {
        event.preventDefault();

        const yemekIds = Array.from(
            form.querySelectorAll('input[name="menu-yemek"]:checked')
        ).map(checkbox => Number(checkbox.value));

        if (yemekIds.length === 0) {
            mesaj.textContent = "En az bir yemek seçmelisiniz.";
            mesaj.style.color = "#c0392b";
            return;
        }

        const menu = {
            yemekhane_id:
                document.getElementById("menu-yemekhane").value,

            tarih:
                document.getElementById("menu-tarih").value,

            ogun_id:
                document.getElementById("menu-ogun").value,

            ogrenci_fiyati:
                document.getElementById("menu-ogrenci-fiyati").value,

            personel_fiyati:
                document.getElementById("menu-personel-fiyati").value,

            yemek_ids: yemekIds
        };

        buton.disabled = true;
        buton.textContent = "Menü oluşturuluyor...";
        mesaj.textContent = "";

        try {
            const response = await fetch("/api/yonetici/menuler", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(menu)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.mesaj || "Menü oluşturulamadı.");
            }

            mesaj.style.color = "#23834c";
            mesaj.textContent =
                "Menü #" + data.menu_id + " başarıyla oluşturuldu.";

            form.reset();

            await yoneticiOzetiniYukle();

        } catch (error) {
            mesaj.style.color = "#c0392b";
            mesaj.textContent = error.message;

        } finally {
            buton.disabled = false;
            buton.textContent = "Menü Oluştur";
        }
    });
}


// Yönetici çıkış işlemi
function yoneticiCikisiniBagla() {
    const cikisButton = document.getElementById("admin-cikis");

    if (!cikisButton) return;

    cikisButton.addEventListener("click", async function() {
        cikisButton.disabled = true;

        try {
            const response = await fetch("/api/cikis", {
                method: "POST"
            });

            if (!response.ok) {
                throw new Error("Çıkış işlemi başarısız.");
            }

            window.location.replace("/");

        } catch (error) {
            alert(error.message);
            cikisButton.disabled = false;
        }
    });
}
// Menü doluluk ve puan raporlarını yükle
async function yoneticiMenuRaporunuYukle() {
    const liste = document.getElementById(
        "yonetici-menu-rapor-listesi"
    );

    try {
        const response = await fetch(
            "/api/yonetici/menu-raporlari"
        );

        if (response.status === 401) {
            window.location.replace("/");
            return;
        }

        if (response.status === 403) {
            window.location.replace("/dashboard.html");
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.mesaj || "Menü raporları yüklenemedi."
            );
        }

        liste.replaceChildren();

        if (!data.menuler || data.menuler.length === 0) {
            const satir = document.createElement("tr");
            const hucre = document.createElement("td");

            hucre.colSpan = 7;
            hucre.textContent = "Henüz menü raporu bulunmuyor.";

            satir.appendChild(hucre);
            liste.appendChild(satir);
            return;
        }

        data.menuler.forEach(menu => {
            const satir = document.createElement("tr");

            const tarih = String(menu.tarih).slice(0, 10);
            const tarihParcalari = tarih.split("-");

            const tarihMetni =
                tarihParcalari.length === 3
                    ? `${tarihParcalari[2]}.${tarihParcalari[1]}.${tarihParcalari[0]}`
                    : tarih;

            const ortalama = menu.ortalama_puan === null
                ? "Henüz puan yok"
                : Number(menu.ortalama_puan).toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }) + " / 5 ⭐ (" + menu.oy_sayisi + " oy)";

            const degerler = [
                `${menu.yemekhane} · ${menu.ogun}`,
                tarihMetni,
                menu.kapasite,
                menu.rezerve,
                menu.bos_yer,
                `%${Number(menu.doluluk_yuzde).toLocaleString("tr-TR")}`,
                ortalama
            ];

            degerler.forEach((deger, index) => {
                const hucre = document.createElement("td");
                hucre.textContent = deger;

                if (index === 5) {
                    hucre.className = "doluluk-hucresi";
                }

                satir.appendChild(hucre);
            });

            liste.appendChild(satir);
        });

    } catch (error) {
        console.error("Menü raporu hatası:", error);

        liste.replaceChildren();

        const satir = document.createElement("tr");
        const hucre = document.createElement("td");

        hucre.colSpan = 7;
        hucre.textContent = error.message;

        satir.appendChild(hucre);
        liste.appendChild(satir);
    }
}
// Menü düzenleme ekranını hazırla
async function menuDuzenlemeEkraniniBagla() {
    const secici = document.getElementById("menu-duzenle-secici");
    const getirButton = document.getElementById("menu-duzenle-getir");
    const form = document.getElementById("menu-duzenle-form");
    const liste = document.getElementById("menu-duzenle-yemek-listesi");
    const mesaj = document.getElementById("menu-duzenle-mesaj");

    if (!secici || !getirButton || !form || !liste || !mesaj) {
        return;
    }

    let secenekler = null;
    let duzenlenecekMenuId = null;

    // Mevcut menüleri seçme listesine getir
    try {
        const response = await fetch("/api/yonetici/menu-raporlari");

        if (response.status === 401) {
            window.location.replace("/");
            return;
        }

        if (response.status === 403) {
            window.location.replace("/dashboard.html");
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.mesaj || "Menüler yüklenemedi.");
        }

        data.menuler.forEach(menu => {
            const option = document.createElement("option");
            option.value = menu.menu_id;

            const tarih = String(menu.tarih).slice(0, 10);
            const parcalar = tarih.split("-");

            const tarihMetni = parcalar.length === 3
                ? `${parcalar[2]}.${parcalar[1]}.${parcalar[0]}`
                : tarih;

            option.textContent =
                `Menü #${menu.menu_id} - ${menu.yemekhane} - ${menu.ogun} - ${tarihMetni}`;

            secici.appendChild(option);
        });

        // Yemek ve kategori seçeneklerini getir
        const secenekResponse = await fetch("/api/yonetici/secenekler");

        if (!secenekResponse.ok) {
            throw new Error("Yemek listesi getirilemedi.");
        }

        secenekler = await secenekResponse.json();

    } catch (error) {
        console.error("Menü düzenleme yükleme hatası:", error);
        mesaj.textContent = error.message;
        mesaj.style.color = "#c0392b";
        return;
    }

    // Seçilen menünün bilgilerini getir
    getirButton.addEventListener("click", async function() {
        const menuId = Number(secici.value);

        if (!Number.isInteger(menuId) || menuId < 1) {
            mesaj.textContent = "Lütfen düzenlenecek menüyü seçiniz.";
            mesaj.style.color = "#c0392b";
            return;
        }

        getirButton.disabled = true;
        getirButton.textContent = "Menü getiriliyor...";

        try {
            const response = await fetch(
                `/api/yonetici/menuler/${menuId}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.mesaj || "Menü bilgileri alınamadı.");
            }

            const menu = data.menu;

            duzenlenecekMenuId = menu.id;

            document.getElementById("duzenle-ogrenci-fiyati").value =
                Number(menu.ogrenci_fiyati).toFixed(2);

            document.getElementById("duzenle-personel-fiyati").value =
                Number(menu.personel_fiyati).toFixed(2);

            // Yemek listelerini kategorilere göre oluştur
            liste.replaceChildren();

            secenekler.kategoriler.forEach(kategori => {
                const yemekler = secenekler.yemekler.filter(
                    yemek =>
                        Number(yemek.kategori_id) === Number(kategori.id)
                );

                if (yemekler.length === 0) return;

                const grup = document.createElement("fieldset");
                grup.className = "admin-meal-group";

                const baslik = document.createElement("legend");
                baslik.textContent = kategori.ad;
                grup.appendChild(baslik);

                yemekler.forEach(yemek => {
                    const etiket = document.createElement("label");
                    etiket.className = "admin-meal-option";

                    const checkbox = document.createElement("input");
                    checkbox.type = "checkbox";
                    checkbox.name = "duzenle-yemek";
                    checkbox.value = yemek.id;

                    checkbox.checked = menu.yemek_ids
                        .map(Number)
                        .includes(Number(yemek.id));

                    const bilgi = document.createElement("span");
                    bilgi.className = "admin-meal-info";

                    const ad = document.createElement("strong");
                    ad.textContent = yemek.ad;

                    const detay = document.createElement("small");

                    let metin = yemek.kalori + " kcal";

                    if (yemek.vejetaryen) {
                        metin += " · Vejetaryen";
                    }

                    if (yemek.alerjenler) {
                        metin += " · Alerjen: " + yemek.alerjenler;
                    }

                    detay.textContent = metin;

                    bilgi.append(ad, detay);
                    etiket.append(checkbox, bilgi);
                    grup.appendChild(etiket);
                });

                liste.appendChild(grup);
            });

            form.hidden = false;

            mesaj.textContent =
                `Menü #${menuId} düzenleme için yüklendi.`;

            mesaj.style.color = "#23834c";

        } catch (error) {
            mesaj.textContent = error.message;
            mesaj.style.color = "#c0392b";

        } finally {
            getirButton.disabled = false;
            getirButton.textContent = "Menüyü Getir";
        }
    });

    // Menü değişikliklerini kaydet
    form.addEventListener("submit", async function(event) {
        event.preventDefault();

        if (!duzenlenecekMenuId) {
            return;
        }

        const yemekIds = Array.from(
            form.querySelectorAll(
                'input[name="duzenle-yemek"]:checked'
            )
        ).map(checkbox => Number(checkbox.value));

        if (yemekIds.length === 0) {
            mesaj.textContent = "En az bir yemek seçmelisiniz.";
            mesaj.style.color = "#c0392b";
            return;
        }

        const menu = {
            ogrenci_fiyati:
                document.getElementById("duzenle-ogrenci-fiyati").value,

            personel_fiyati:
                document.getElementById("duzenle-personel-fiyati").value,

            yemek_ids: yemekIds
        };

        const kaydetButton =
            document.getElementById("menu-guncelle-button");

        kaydetButton.disabled = true;
        kaydetButton.textContent = "Kaydediliyor...";

        try {
            const response = await fetch(
                `/api/yonetici/menuler/${duzenlenecekMenuId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(menu)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.mesaj || "Menü güncellenemedi.");
            }

            mesaj.textContent = data.mesaj;
            mesaj.style.color = "#23834c";

            await yoneticiOzetiniYukle();
            await yoneticiMenuRaporunuYukle();

        } catch (error) {
            mesaj.textContent = error.message;
            mesaj.style.color = "#c0392b";

        } finally {
            kaydetButton.disabled = false;
            kaydetButton.textContent = "Değişiklikleri Kaydet";
        }
    });
}

// Sayfa açıldığında bütün işlemleri başlat
document.addEventListener("DOMContentLoaded", () => {
    yoneticiOzetiniYukle();
    yoneticiSecenekleriniYukle();
    menuOlusturmaFormunuBagla();
    yoneticiCikisiniBagla();
    yoneticiMenuRaporunuYukle();
    menuDuzenlemeEkraniniBagla();
});