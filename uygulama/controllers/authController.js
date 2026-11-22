
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");

const { okumaDb } = require("../veri/veritabani");
const redisClient = require("../veri/redis");

// Kullanıcı girişi
async function girisYap(req, res) {
    try {
        const eposta = String(req.body.eposta || "")
            .trim()
            .toLowerCase();

        const sifre = req.body.sifre;

        if (!eposta || typeof sifre !== "string" || !sifre) {
            return res.status(400).json({
                durum: "hata",
                mesaj: "E-posta ve şifre gereklidir."
            });
        }

        // Kullanıcı bilgilerini replikadan oku
        const [kullanicilar] = await okumaDb.execute(
            `SELECT id, ad, soyad, eposta, sifre_hash,
                    rol, bakiye, aktif
             FROM kullanicilar
             WHERE eposta = ?
             LIMIT 1`,
            [eposta]
        );

        const kullanici = kullanicilar[0];

        // Şifreyi bcrypt ile doğrula
        if (!kullanici || Number(kullanici.aktif) !== 1) {
            return res.status(401).json({
                durum: "hata",
                mesaj: "E-posta veya şifre hatalı."
            });
        }

        const sifreDogru = await bcrypt.compare(
            sifre,
            kullanici.sifre_hash
        );

        if (!sifreDogru) {
            return res.status(401).json({
                durum: "hata",
                mesaj: "E-posta veya şifre hatalı."
            });
        }

        // Güvenli oturum anahtarı oluştur
        const token = crypto.randomBytes(32).toString("hex");

        const oturum = {
            id: kullanici.id,
            ad: kullanici.ad,
            soyad: kullanici.soyad,
            eposta: kullanici.eposta,
            rol: kullanici.rol
        };

        // Oturumu Redis'te 30 dakika sakla
        await redisClient.set(
            `oturum:${token}`,
            JSON.stringify(oturum),
            { EX: 1800 }
        );

        // Token'ı güvenli cookie olarak gönder
        res.setHeader(
            "Set-Cookie",
            `oturum=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=1800`
        );

        return res.json({
            durum: "başarılı",
            mesaj: "Giriş başarılı.",
            kullanici: {
                id: kullanici.id,
                ad: kullanici.ad,
                soyad: kullanici.soyad,
                eposta: kullanici.eposta,
                rol: kullanici.rol,
                bakiye: kullanici.bakiye
            }
        });

    } catch (error) {
        console.error("Giriş hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Giriş işlemi sırasında sunucu hatası oluştu."
        });
    }
}
// Kullanıcı oturumunu kapat
async function cikisYap(req, res) {
    try {
        const cookieHeader = req.headers.cookie || "";

        const token = cookieHeader
            .split(";")
            .map(parca => parca.trim())
            .find(parca => parca.startsWith("oturum="))
            ?.substring("oturum=".length);

        if (token) {
            await redisClient.del(`oturum:${token}`);
        }

        res.setHeader(
            "Set-Cookie",
            "oturum=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"
        );

        return res.json({
            durum: "başarılı",
            mesaj: "Oturumunuz güvenli şekilde kapatıldı."
        });

    } catch (error) {
        console.error("Çıkış hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Çıkış işlemi tamamlanamadı."
        });
    }
}
module.exports = {
    girisYap,
    cikisYap
};
