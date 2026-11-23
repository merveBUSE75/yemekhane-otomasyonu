const { okumaDb } = require("./veritabani");

async function epostaIleKullaniciGetir(eposta) {
    const [satirlar] = await okumaDb.execute(
        `SELECT id, ad, soyad, eposta, sifre_hash,
                rol, ogrenci_no, bakiye, aktif
         FROM kullanicilar
         WHERE eposta = ?
         LIMIT 1`,
        [eposta]
    );

    return satirlar[0] || null;
}

module.exports = {
    epostaIleKullaniciGetir
};