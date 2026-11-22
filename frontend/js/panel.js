// Kullanıcı profilini getir
async function profiliYukle() {
    try {
        const response = await fetch("/api/profil");
        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            throw new Error("Profil bilgileri alınamadı.");
        }

        const data = await response.json();
        const kullanici = data.kullanici;

        document.getElementById("kullanici-ad").textContent =
            kullanici.ad + " " + kullanici.soyad;

        document.getElementById("karsilama-ad").textContent =
            kullanici.ad;

        document.getElementById("ogrenci-numara").textContent =
            kullanici.ogrenci_no || "Bulunamadı";

        document.getElementById("kullanici-eposta").textContent =
            kullanici.eposta;

        document.getElementById("kullanici-bakiye").textContent =
            Number(kullanici.bakiye).toLocaleString("tr-TR", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }) + " TL";
            document.getElementById("balance-current").textContent =
    Number(kullanici.bakiye).toLocaleString("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + " TL";

    } catch (error) {
        console.error("Profil hatası:", error);
    }
}

// HTML elemanı oluşturma yardımcısı
function elemanOlustur(tag, sinif, metin) {
    const eleman = document.createElement(tag);

    if (sinif) {
        eleman.className = sinif;
    }

    if (metin !== undefined) {
        eleman.textContent = metin;
    }

    return eleman;
}

// Günlük menüleri getir
async function gununMenusunuYukle() {
    const liste = document.getElementById("gunun-menu-list");

    try {
        const response = await fetch("/api/menuler/gunluk");

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            throw new Error("Menüler getirilemedi.");
        }

        const data = await response.json();

        liste.replaceChildren();

        if (!data.menuler || data.menuler.length === 0) {
            liste.textContent = "Bugün için menü bulunamadı.";
            return;
        }

        data.menuler.forEach(menu => {
            const kart = elemanOlustur("article", "menu-card");

            // Kart başlığı
            const baslik = elemanOlustur("div", "menu-card-header");

            const baslikBilgi = elemanOlustur("div");
            baslikBilgi.appendChild(
                elemanOlustur("span", "menu-place", menu.yemekhane)
            );
            baslikBilgi.appendChild(
                elemanOlustur("h3", "", menu.ogun)
            );

            const fiyat = elemanOlustur(
                "span",
                "menu-price",
                Number(menu.ogrenci_fiyati).toLocaleString("tr-TR", {
                    minimumFractionDigits: 2
                }) + " TL"
            );

            baslik.append(baslikBilgi, fiyat);
            kart.appendChild(baslik);

            // Yemekler
            const yemekListesi = elemanOlustur("div", "meal-list");

            let toplamKalori = 0;

            menu.yemekler.forEach(yemek => {
                const yemekSatiri = elemanOlustur("div", "meal-item");

                const yemekBilgisi = elemanOlustur("div", "meal-info");

                yemekBilgisi.appendChild(
                    elemanOlustur("strong", "", yemek.yemek)
                );

                yemekBilgisi.appendChild(
                    elemanOlustur("span", "meal-category", yemek.kategori)
                );

                const kalori = Number(yemek.kalori) || 0;
                toplamKalori += kalori;

                const detay = elemanOlustur(
                    "span",
                    "meal-calorie",
                    kalori + " kcal"
                );

                yemekSatiri.append(yemekBilgisi, detay);
                yemekListesi.appendChild(yemekSatiri);

                const etiketler = [];

                if (yemek.vejetaryen) {
                    etiketler.push("Vejetaryen");
                }

                if (yemek.alerjenler) {
                    etiketler.push("Alerjen: " + yemek.alerjenler);
                }

                if (etiketler.length > 0) {
                    yemekListesi.appendChild(
                        elemanOlustur(
                            "p",
                            "meal-tags",
                            etiketler.join(" · ")
                        )
                    );
                }
            });

            kart.appendChild(yemekListesi);

            // Toplam kalori
            kart.appendChild(
                elemanOlustur(
                    "div",
                    "menu-total",
                    "Toplam kalori: " + toplamKalori + " kcal"
                )
            );
            // Rezervasyon butonu
const rezervasyonButton = elemanOlustur(
    "button",
    "menu-reservation-button",
    "🎫 Rezervasyon Yap"
);

rezervasyonButton.type = "button";

rezervasyonButton.addEventListener("click", async function() {

    const onay = window.confirm(
        menu.tarih + " tarihli " +
        menu.ogun + " menüsü için rezervasyon yapmak istiyor musun?"
    );

    if (!onay) return;

    rezervasyonButton.disabled = true;
    rezervasyonButton.textContent = "İşleniyor...";

    try {
        const response = await fetch("/api/rezervasyonlar", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                menu_id: menu.menu_id
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.mesaj || "Rezervasyon yapılamadı.");
        }

        alert(data.mesaj);

        await profiliYukle();
        await rezervasyonlarimiYukle();
        await bakiyeHareketleriniYukle();

    } catch (error) {
        alert(error.message);

    } finally {
        rezervasyonButton.disabled = false;
        rezervasyonButton.textContent = "🎫 Rezervasyon Yap";
    }
});

kart.appendChild(rezervasyonButton);

            liste.appendChild(kart);
        });

    } catch (error) {
        console.error("Menü yükleme hatası:", error);
        liste.textContent = "Menüler yüklenirken bir hata oluştu.";
    }
}
document.addEventListener("DOMContentLoaded", () => {
    profiliYukle();
    gununMenusunuYukle();
    haftalikMenuYukle();
    rezervasyonlarimiYukle();
    bakiyeHareketleriniYukle();
    bakiyeYuklemeFormunuBagla();
    cikisButonunuBagla();
   
});
// Kullanıcının rezervasyonlarını getir
async function rezervasyonlarimiYukle() {
    const liste = document.getElementById("rezervasyon-listesi");

    try {
        const response = await fetch("/api/rezervasyonlarim");

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            throw new Error("Rezervasyonlar alınamadı.");
        }

        const data = await response.json();
        liste.replaceChildren();

        if (!data.rezervasyonlar || data.rezervasyonlar.length === 0) {
            liste.textContent = "Henüz rezervasyonun bulunmuyor.";
            return;
        }

        data.rezervasyonlar.forEach(rez => {
            const kart = elemanOlustur("article", "reservation-card");

            const ust = elemanOlustur("div", "reservation-header");

            const baslik = elemanOlustur("div");
            baslik.appendChild(
                elemanOlustur("span", "reservation-number",
                    "Rezervasyon #" + rez.rezervasyon_id)
            );
            baslik.appendChild(
                elemanOlustur("h3", "", rez.ogun)
            );

            const durumlar = {
                aktif: "Aktif",
                kullanildi: "Kullanıldı",
                iptal: "İptal edildi"
            };

            const durum = elemanOlustur(
                "span",
                "reservation-status " + rez.durum,
                durumlar[rez.durum] || rez.durum
            );

            ust.append(baslik, durum);
            kart.appendChild(ust);

            const ayrinti = elemanOlustur("div", "reservation-details");

            ayrinti.appendChild(
                elemanOlustur("p", "", "📍 " + rez.yemekhane)
            );

            let tarihMetni = rez.tarih;

            if (/^\d{4}-\d{2}-\d{2}$/.test(tarihMetni)) {
                const [yil, ay, gun] = tarihMetni.split("-");
                tarihMetni = `${gun}.${ay}.${yil}`;
            }

            ayrinti.appendChild(
                elemanOlustur("p", "", "📅 " + tarihMetni)
            );

            ayrinti.appendChild(
                elemanOlustur(
                    "p",
                    "",
                    "💰 " + Number(rez.ucret).toLocaleString("tr-TR", {
                        minimumFractionDigits: 2
                    }) + " TL"
                )
            );

            kart.appendChild(ayrinti);
            // Yalnızca aktif rezervasyonlarda iptal butonu göster
if (rez.durum === "aktif") {

    const iptalButton = elemanOlustur(
        "button",
        "reservation-cancel-button",
        "Rezervasyonu İptal Et"
    );

    iptalButton.type = "button";

    iptalButton.addEventListener("click", async function() {

        const onay = window.confirm(
            "Bu rezervasyonu iptal etmek istediğine emin misin? Ücret bakiyene iade edilecek."
        );

        if (!onay) return;

        iptalButton.disabled = true;
        iptalButton.textContent = "İptal ediliyor...";

        try {
            const response = await fetch(
                `/api/rezervasyonlar/${encodeURIComponent(rez.rezervasyon_id)}`,
                {
                    method: "DELETE"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.mesaj || "İptal başarısız.");
            }

            alert(
                Number(data.rezervasyon.iade).toLocaleString("tr-TR", {
                    minimumFractionDigits: 2
                }) + " TL bakiyene iade edildi."
            );

            await profiliYukle();
            await rezervasyonlarimiYukle();

        } catch (error) {
            alert(error.message);
            iptalButton.disabled = false;
            iptalButton.textContent = "Rezervasyonu İptal Et";
        }
    });

    kart.appendChild(iptalButton);
}
            liste.appendChild(kart);
        });

    } catch (error) {
        console.error("Rezervasyon listeleme hatası:", error);
        liste.textContent = "Rezervasyonlar yüklenirken hata oluştu.";
    }
}
// Bakiye işlem geçmişini getir
async function bakiyeHareketleriniYukle() {
    const liste = document.getElementById("bakiye-hareket-listesi");

    try {
        const response = await fetch("/api/bakiye/hareketlerim");

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            throw new Error("Bakiye hareketleri alınamadı.");
        }

        const data = await response.json();

        liste.replaceChildren();

        if (!data.hareketler || data.hareketler.length === 0) {
            liste.textContent = "Henüz bakiye işlemin bulunmuyor.";
            return;
        }

        const islemAdlari = {
            yukleme: "Bakiye Yükleme",
            rezervasyon: "Yemek Rezervasyonu",
            iade: "Rezervasyon İadesi"
        };

        data.hareketler.forEach(hareket => {
            const kart = elemanOlustur("article", "transaction-card");

            const bilgi = elemanOlustur("div", "transaction-info");

            bilgi.appendChild(
                elemanOlustur(
                    "strong",
                    "transaction-type",
                    islemAdlari[hareket.tur] || hareket.tur
                )
            );

            bilgi.appendChild(
                elemanOlustur(
                    "span",
                    "transaction-description",
                    hareket.aciklama || "Bakiye işlemi"
                )
            );

            let tarihMetni = hareket.tarih;

            if (tarihMetni && tarihMetni.length >= 16) {
                const yil = tarihMetni.substring(0, 4);
                const ay = tarihMetni.substring(5, 7);
                const gun = tarihMetni.substring(8, 10);
                const saat = tarihMetni.substring(11, 16);

                tarihMetni = `${gun}.${ay}.${yil} ${saat}`;
            }

            bilgi.appendChild(
                elemanOlustur(
                    "span",
                    "transaction-date",
                    tarihMetni
                )
            );

            const tutar = Number(hareket.tutar);
            const pozitif = tutar > 0;

            const tutarMetni =
                (pozitif ? "+" : "") +
                tutar.toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }) +
                " TL";

            const tutarElemani = elemanOlustur(
                "strong",
                pozitif
                    ? "transaction-amount positive"
                    : "transaction-amount negative",
                tutarMetni
            );

            kart.append(bilgi, tutarElemani);
            liste.appendChild(kart);
        });

    } catch (error) {
        console.error("Bakiye hareketleri hatası:", error);
        liste.textContent = "Bakiye işlemleri yüklenemedi.";
    }
}
// Bakiye yükleme formunu çalıştır
function bakiyeYuklemeFormunuBagla() {

    const input = document.getElementById("yukleme-tutari");
    const button = document.getElementById("bakiye-yukle-button");
    const mesaj = document.getElementById("bakiye-yukle-mesaj");

    if (!input || !button || !mesaj) {
        console.error("Bakiye yükleme formu bulunamadı.");
        return;
    }

    button.addEventListener("click", async function() {

        const tutar = Number(input.value);

        mesaj.textContent = "";

        if (
            !input.value ||
            !Number.isFinite(tutar) ||
            tutar < 10 ||
            tutar > 1000 ||
            Math.round(tutar * 100) !== tutar * 100
        ) {
            mesaj.style.color = "#c0392b";
            mesaj.textContent =
                "10 TL ile 1000 TL arasında geçerli bir tutar giriniz.";
            return;
        }

        button.disabled = true;
        button.textContent = "Yükleniyor...";

        try {

            const response = await fetch("/api/bakiye/yukle", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    tutar: tutar
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.mesaj || "Bakiye yükleme başarısız."
                );
            }

            mesaj.style.color = "#23834c";

            mesaj.textContent =
                data.mesaj +
                " Yeni bakiyen: " +
                Number(data.yeni_bakiye).toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }) +
                " TL";

            input.value = "";

            // Profil ve işlem geçmişini yenile
            await profiliYukle();
            await bakiyeHareketleriniYukle();

        } catch (error) {

            mesaj.style.color = "#c0392b";
            mesaj.textContent = error.message;

        } finally {

            button.disabled = false;
            button.textContent = "Bakiye Yükle";

        }
    });
}
// Güvenli çıkış butonu
function cikisButonunuBagla() {

    const cikisButton = document.getElementById("cikis-button");

    if (!cikisButton) {
        console.error("Çıkış butonu bulunamadı.");
        return;
    }

    cikisButton.addEventListener("click", async function() {

        cikisButton.disabled = true;
        cikisButton.textContent = "Çıkış yapılıyor...";

        try {
            const response = await fetch("/api/cikis", {
                method: "POST",
                credentials: "same-origin"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.mesaj || "Çıkış başarısız.");
            }

            window.location.replace("/");

        } catch (error) {
            alert(error.message);

            cikisButton.disabled = false;
            cikisButton.textContent = "↪ Çıkış Yap";
        }
    });
}
// Haftalık menüleri API üzerinden getir
// Haftalık menüleri API üzerinden getir ve tarihe göre filtrele
async function haftalikMenuYukle() {
    const liste = document.getElementById("haftalik-menu-list");
    const tarihSecici = document.getElementById("haftalik-tarih");

    if (!liste) return;

    try {
        const response = await fetch("/api/menuler/haftalik");

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            throw new Error("Haftalık menüler alınamadı.");
        }

        const data = await response.json();

        if (!data.menuler || data.menuler.length === 0) {
            liste.textContent = "Haftalık menü bulunamadı.";
            return;
        }

        // Tarihleri benzersiz şekilde seçiciye ekle
        if (tarihSecici) {
            tarihSecici.replaceChildren();

            const tumGunler = document.createElement("option");
            tumGunler.value = "all";
            tumGunler.textContent = "Tüm Günler";
            tarihSecici.appendChild(tumGunler);

            const tarihler = [...new Set(
                data.menuler.map(menu => menu.tarih)
            )];

            tarihler.forEach(tarih => {
                const [yil, ay, gun] = tarih.split("-");

                const secenek = document.createElement("option");
                secenek.value = tarih;
                secenek.textContent = `${gun}.${ay}.${yil}`;

                tarihSecici.appendChild(secenek);
            });
        }

        // Seçilen tarihe göre kartları göster
        function menuleriGoster(seciliTarih) {
            liste.replaceChildren();

            const filtrelenmis = seciliTarih === "all"
                ? data.menuler
                : data.menuler.filter(
                    menu => menu.tarih === seciliTarih
                );

            if (filtrelenmis.length === 0) {
                liste.textContent = "Bu tarihte menü bulunamadı.";
                return;
            }

            filtrelenmis.forEach(menu => {
                const kart = elemanOlustur("article", "menu-card");

                const baslik = elemanOlustur("div", "menu-card-header");
                const baslikBilgi = elemanOlustur("div");

                const [yil, ay, gun] = menu.tarih.split("-");
                const tarihMetni = `${gun}.${ay}.${yil}`;

                baslikBilgi.appendChild(
                    elemanOlustur(
                        "span",
                        "menu-place",
                        tarihMetni + " · " + menu.yemekhane
                    )
                );

                baslikBilgi.appendChild(
                    elemanOlustur("h3", "", menu.ogun)
                );

                const fiyat = elemanOlustur(
                    "span",
                    "menu-price",
                    Number(menu.ogrenci_fiyati).toLocaleString("tr-TR", {
                        minimumFractionDigits: 2
                    }) + " TL"
                );

                baslik.append(baslikBilgi, fiyat);
                kart.appendChild(baslik);

                const yemekListesi = elemanOlustur("div", "meal-list");
                let toplamKalori = 0;

                menu.yemekler.forEach(yemek => {
                    const satir = elemanOlustur("div", "meal-item");
                    const bilgi = elemanOlustur("div", "meal-info");

                    bilgi.appendChild(
                        elemanOlustur("strong", "", yemek.yemek)
                    );

                    bilgi.appendChild(
                        elemanOlustur(
                            "span",
                            "meal-category",
                            yemek.kategori
                        )
                    );

                    const kalori = Number(yemek.kalori) || 0;
                    toplamKalori += kalori;

                    satir.append(
                        bilgi,
                        elemanOlustur(
                            "span",
                            "meal-calorie",
                            kalori + " kcal"
                        )
                    );

                    yemekListesi.appendChild(satir);

                    const etiketler = [];

                    if (yemek.vejetaryen) {
                        etiketler.push("Vejetaryen");
                    }

                    if (yemek.alerjenler) {
                        etiketler.push("Alerjen: " + yemek.alerjenler);
                    }

                    if (etiketler.length > 0) {
                        yemekListesi.appendChild(
                            elemanOlustur(
                                "p",
                                "meal-tags",
                                etiketler.join(" · ")
                            )
                        );
                    }
                });

                kart.appendChild(yemekListesi);
                // Menü değerlendirme puanını göster
const oySayisi = Number(menu.oy_sayisi) || 0;
const ortalama = menu.ortalama_puan;

let puanMetni;

if (oySayisi > 0 && ortalama !== null) {
    const puan = Number(ortalama);
    const doluYildiz = Math.round(puan);

    const yildizlar =
        "★".repeat(doluYildiz) +
        "☆".repeat(5 - doluYildiz);

    const puanFormatli = puan.toLocaleString("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    puanMetni =
        `${yildizlar} ${puanFormatli}/5 · ${oySayisi} değerlendirme`;

} else {
    puanMetni = "Henüz değerlendirme yok";
}

kart.appendChild(
    elemanOlustur(
        "div",
        "menu-rating",
        puanMetni
    )
);

                kart.appendChild(
                    elemanOlustur(
                        "div",
                        "menu-total",
                        "Toplam kalori: " + toplamKalori + " kcal"
                    )
                );

                liste.appendChild(kart);
            });
        }

        // Tarih değiştiğinde menüleri yeniden göster
        if (tarihSecici) {
            tarihSecici.addEventListener("change", () => {
                menuleriGoster(tarihSecici.value);
            });
        }

        menuleriGoster(tarihSecici ? tarihSecici.value : "all");

    } catch (error) {
        console.error("Haftalık menü hatası:", error);
        liste.textContent = "Haftalık menüler yüklenemedi.";
    }
}
// Öğrencinin değerlendirmelerini getir
async function degerlendirmeleriYukle() {
    const secici = document.getElementById("degerlendirme-menu");
    const liste = document.getElementById("degerlendirme-listesi");

    if (!secici || !liste) return;
    secici.replaceChildren();

const testSecenek = document.createElement("option");
testSecenek.value = "";
testSecenek.textContent = "Fonksiyon çalışıyor, API bekleniyor...";
secici.appendChild(testSecenek);

liste.textContent = "Değerlendirme bağlantısı kontrol ediliyor...";

    try {
        const response = await fetch("/api/degerlendirmelerim");

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            throw new Error("Değerlendirmeler alınamadı.");
        }

        const data = await response.json();

        secici.replaceChildren();

        const varsayilan = elemanOlustur(
            "option",
            "",
            "Değerlendirilecek menüyü seçiniz"
        );
        varsayilan.value = "";
        secici.appendChild(varsayilan);

        liste.replaceChildren();

        if (!data.menuler || data.menuler.length === 0) {
            liste.textContent = "Henüz değerlendirebileceğin menü bulunmuyor.";
            return;
        }

        data.menuler.forEach(menu => {

            // Henüz değerlendirilmemiş menüleri seçilebilir yap
            if (!menu.degerlendirme_id) {
                const secenek = elemanOlustur(
                    "option",
                    "",
                    `${menu.tarih} · ${menu.yemekhane} · ${menu.ogun}`
                );

                secenek.value = menu.menu_id;
                secici.appendChild(secenek);
            }

            // Değerlendirme geçmişi kartı
            const kart = elemanOlustur(
                "article",
                "review-history-card"
            );

            kart.appendChild(
                elemanOlustur(
                    "h3",
                    "",
                    `${menu.yemekhane} · ${menu.ogun}`
                )
            );

            kart.appendChild(
                elemanOlustur(
                    "p",
                    "",
                    menu.tarih
                )
            );

            if (menu.degerlendirme_id) {
                kart.appendChild(
                    elemanOlustur(
                        "strong",
                        "review-rating",
                        "⭐".repeat(menu.puan) +
                        " (" + menu.puan + "/5)"
                    )
                );

                kart.appendChild(
                    elemanOlustur(
                        "p",
                        "review-comment",
                        menu.yorum || "Yorum eklenmemiş."
                    )
                );
            } else {
                kart.appendChild(
                    elemanOlustur(
                        "span",
                        "review-pending",
                        "Henüz değerlendirilmedi"
                    )
                );
            }

            liste.appendChild(kart);
        });

    } catch (error) {
    console.error("REVIEW_LOAD_ERROR:", error);

    secici.replaceChildren();

    const hata = document.createElement("option");
    hata.value = "";
    hata.textContent = "Yükleme hatası: " + String(error.message || error);

    secici.appendChild(hata);

    liste.textContent =
        "Değerlendirmeler yüklenemedi: " +
        String(error.message || error);
}

}


// Değerlendirme formunu çalıştır
function degerlendirmeFormunuBagla() {

    const secici = document.getElementById("degerlendirme-menu");
    const yorum = document.getElementById("degerlendirme-yorum");
    const mesaj = document.getElementById("degerlendirme-mesaj");
    const gonder = document.getElementById("degerlendirme-gonder");
    const karakter = document.getElementById("yorum-karakter");

    if (!secici || !yorum || !mesaj || !gonder) return;

    // Yorum karakter sayacı
    yorum.addEventListener("input", function() {
        karakter.textContent = yorum.value.length + " / 500";
    });

    gonder.addEventListener("click", async function() {

        const menuId = Number(secici.value);

        const seciliPuan = document.querySelector(
            'input[name="degerlendirme-puan"]:checked'
        );

        const puan = seciliPuan
            ? Number(seciliPuan.value)
            : 0;

        if (!menuId) {
            mesaj.textContent = "Lütfen bir menü seçiniz.";
            mesaj.style.color = "#c0392b";
            return;
        }

        if (!Number.isInteger(puan) || puan < 1 || puan > 5) {
            mesaj.textContent = "Lütfen 1 ile 5 arasında yıldız veriniz.";
            mesaj.style.color = "#c0392b";
            return;
        }

        gonder.disabled = true;
        gonder.textContent = "Gönderiliyor...";

        try {
            const response = await fetch("/api/degerlendirmeler", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    menu_id: menuId,
                    puan: puan,
                    yorum: yorum.value.trim()
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.mesaj || "Değerlendirme gönderilemedi."
                );
            }

            mesaj.style.color = "#23834c";
            mesaj.textContent = data.mesaj;

            yorum.value = "";
            karakter.textContent = "0 / 500";

            document.querySelectorAll(
                'input[name="degerlendirme-puan"]'
            ).forEach(radio => {
                radio.checked = false;
            });

            // Listeyi yenile
            await degerlendirmeleriYukle();

        } catch (error) {
            mesaj.style.color = "#c0392b";
            mesaj.textContent = error.message;

        } finally {
            gonder.disabled = false;
            gonder.textContent = "Değerlendirmeyi Gönder";
        }
    });
}
// Değerlendirme sistemini başlat
console.log("Değerlendirme sistemi başlatıldı.");

degerlendirmeFormunuBagla();
degerlendirmeleriYukle();