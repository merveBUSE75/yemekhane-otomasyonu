const { yazmaDb, okumaDb } = require("./veritabani");

async function veritabaniSaglikKontrol() {
    await yazmaDb.query("SELECT 1");
    await okumaDb.query("SELECT 1");
}

module.exports = {
    veritabaniSaglikKontrol
};