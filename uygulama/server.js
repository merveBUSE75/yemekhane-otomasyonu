
const express = require("express");
const redisClient = require("./veri/redis");

const app = express();
const PORT = 8000;

app.use(express.json());

// API rotaları
const sistemRoutes = require("./routes/sistemRoutes");
const authRoutes = require("./routes/authRoutes");
const profilRoutes = require("./routes/profilRoutes");
const menuRoutes = require("./routes/menuRoutes");
const rezervasyonRoutes = require("./routes/rezervasyonRoutes");
const bakiyeRoutes = require("./routes/bakiyeRoutes");
const bakiyeHareketRoutes = require("./routes/bakiyeHareketRoutes");
const cikisRoutes = require("./routes/cikisRoutes");
const degerlendirmeRoutes = require("./routes/degerlendirmeRoutes");
const yoneticiRoutes = require("./routes/yoneticiRoutes");
app.use("/api", sistemRoutes);
app.use("/api", authRoutes);
app.use("/api", profilRoutes);
app.use("/api", menuRoutes);
app.use("/api", rezervasyonRoutes);
app.use("/api", bakiyeRoutes);
app.use("/api", bakiyeHareketRoutes);
app.use("/api", cikisRoutes);
app.use("/api", degerlendirmeRoutes);
app.use("/api", yoneticiRoutes);

// API sağlık kontrolü
app.get("/api/saglik", (req, res) => {
    res.json({
        durum: "başarılı",
        mesaj: "Yemekhane Otomasyonu API çalışıyor!"
    });
});

// Redis bağlantısıyla uygulamayı başlat
async function baslat() {
    try {
        if (!redisClient.isOpen) {
            await redisClient.connect();
        }

        console.log("Redis bağlantısı başarılı.");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`API ${PORT} portunda çalışıyor.`);
        });

    } catch (error) {
        console.error("Uygulama başlatılamadı:", error.message);
        process.exit(1);
    }
}

baslat();
