const redisClient = require("../veri/redis");

async function oturumKontrol(req, res, next) {
    try {
        const cookieHeader = req.headers.cookie || "";

        const token = cookieHeader
            .split(";")
            .map(parca => parca.trim())
            .find(parca => parca.startsWith("oturum="))
            ?.substring("oturum=".length);

        if (!token) {
            return res.status(401).json({
                durum: "hata",
                mesaj: "Oturum bulunamadı. Lütfen giriş yapın."
            });
        }

        const oturum = await redisClient.get(`oturum:${token}`);

        if (!oturum) {
            return res.status(401).json({
                durum: "hata",
                mesaj: "Oturumunuz sona ermiş. Tekrar giriş yapın."
            });
        }

        req.kullanici = JSON.parse(oturum);

        // Her istekte oturum süresini 30 dakika yenile
        await redisClient.expire(`oturum:${token}`, 1800);

        next();

    } catch (error) {
        console.error("Oturum kontrol hatası:", error.message);

        return res.status(500).json({
            durum: "hata",
            mesaj: "Oturum kontrolü yapılamadı."
        });
    }
}

module.exports = oturumKontrol;