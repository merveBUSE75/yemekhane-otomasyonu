SET NAMES utf8mb4;
USE yemekhane;

-- 1. Rezervasyonlar tablosuna porsiyon sütunu ekle (mevcut kayıtlar 'tam' kalır)
ALTER TABLE rezervasyonlar
ADD COLUMN porsiyon ENUM('tam', 'yarim') NOT NULL DEFAULT 'tam' AFTER menu_id;

-- 2. Kullanıcı alerjen tercihleri tablosu
CREATE TABLE IF NOT EXISTS kullanici_alerjenleri (
    kullanici_id INT UNSIGNED NOT NULL,
    alerjen_id   TINYINT UNSIGNED NOT NULL,
    PRIMARY KEY (kullanici_id, alerjen_id),
    CONSTRAINT fk_ka_kullanici FOREIGN KEY (kullanici_id)
        REFERENCES kullanicilar (id) ON DELETE CASCADE,
    CONSTRAINT fk_ka_alerjen FOREIGN KEY (alerjen_id)
        REFERENCES alerjenler (id)
) ENGINE=InnoDB;

-- 3. sp_rezervasyon_yap yordamını porsiyon parametresi ile güncelle
--    Öğle/Akşamda yarım porsiyon tam ücretin %60'ı; Kahvaltıda (ogun_id = 1) yarım porsiyon yasak.
DROP PROCEDURE IF EXISTS sp_rezervasyon_yap;

DELIMITER $$
CREATE PROCEDURE sp_rezervasyon_yap(
    IN p_kullanici_id INT UNSIGNED,
    IN p_menu_id      INT UNSIGNED,
    IN p_porsiyon     VARCHAR(10)
)
BEGIN
    DECLARE v_rol          VARCHAR(10)      DEFAULT NULL;
    DECLARE v_aktif        TINYINT          DEFAULT NULL;
    DECLARE v_bakiye       DECIMAL(10,2)    DEFAULT NULL;
    DECLARE v_son          DATETIME         DEFAULT NULL;
    DECLARE v_kapasite     INT              DEFAULT NULL;
    DECLARE v_ogr_fiyat    DECIMAL(8,2)     DEFAULT NULL;
    DECLARE v_per_fiyat    DECIMAL(8,2)     DEFAULT NULL;
    DECLARE v_ogun_id      TINYINT UNSIGNED DEFAULT NULL;
    DECLARE v_porsiyon     VARCHAR(10)      DEFAULT 'tam';
    DECLARE v_ucret        DECIMAL(8,2)     DEFAULT NULL;
    DECLARE v_dolu         INT              DEFAULT 0;
    DECLARE v_mevcut_id    INT UNSIGNED     DEFAULT NULL;
    DECLARE v_mevcut_durum VARCHAR(12)      DEFAULT NULL;
    DECLARE v_rez_id       INT UNSIGNED     DEFAULT NULL;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    DECLARE CONTINUE HANDLER FOR NOT FOUND BEGIN END;

    SET v_porsiyon = IF(p_porsiyon IS NULL OR TRIM(p_porsiyon) = '', 'tam', LOWER(TRIM(p_porsiyon)));
    IF v_porsiyon NOT IN ('tam', 'yarim') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Geçersiz porsiyon seçimi.';
    END IF;

    START TRANSACTION;

    -- Kullanıcı satırını kilitle (eşzamanlı bakiye işlemlerine karşı)
    SELECT rol, aktif, bakiye INTO v_rol, v_aktif, v_bakiye
      FROM kullanicilar WHERE id = p_kullanici_id FOR UPDATE;
    IF v_rol IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kullanıcı bulunamadı.';
    END IF;
    IF v_aktif = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hesabınız pasif durumda.';
    END IF;

    -- Menü satırını kilitle (eşzamanlı kapasite kontrolüne karşı)
    SELECT TIMESTAMP(m.tarih, o.son_saat), yh.kapasite, m.ogrenci_fiyati, m.personel_fiyati, m.ogun_id
      INTO v_son, v_kapasite, v_ogr_fiyat, v_per_fiyat, v_ogun_id
      FROM menuler m
      JOIN ogunler o       ON o.id  = m.ogun_id
      JOIN yemekhaneler yh ON yh.id = m.yemekhane_id
     WHERE m.id = p_menu_id
       FOR UPDATE;
    IF v_son IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Menü bulunamadı.';
    END IF;
    IF v_ogun_id = 1 AND v_porsiyon = 'yarim' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kahvaltı öğününde yarım porsiyon seçilemez.';
    END IF;
    IF NOW() >= v_son THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Bu menü için rezervasyon süresi doldu.';
    END IF;

    SELECT id, durum INTO v_mevcut_id, v_mevcut_durum
      FROM rezervasyonlar
     WHERE kullanici_id = p_kullanici_id AND menu_id = p_menu_id
       FOR UPDATE;
    IF v_mevcut_durum IN ('aktif', 'kullanildi') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Bu menü için zaten rezervasyonunuz var.';
    END IF;

    SELECT COUNT(*) INTO v_dolu
      FROM rezervasyonlar
     WHERE menu_id = p_menu_id AND durum IN ('aktif', 'kullanildi');
    IF v_dolu >= v_kapasite THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Yemekhane kapasitesi dolu.';
    END IF;

    SET v_ucret = IF(v_rol = 'ogrenci', v_ogr_fiyat, v_per_fiyat);
    IF v_porsiyon = 'yarim' THEN
        SET v_ucret = ROUND(v_ucret * 0.60, 2);
    END IF;

    IF v_bakiye < v_ucret THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Bakiye yetersiz.';
    END IF;

    IF v_mevcut_id IS NULL THEN
        INSERT INTO rezervasyonlar (kullanici_id, menu_id, porsiyon, durum, ucret)
        VALUES (p_kullanici_id, p_menu_id, v_porsiyon, 'aktif', v_ucret);
        SET v_rez_id = LAST_INSERT_ID();
    ELSE
        -- Daha önce iptal edilmiş kayıt yeniden etkinleşir
        UPDATE rezervasyonlar
           SET porsiyon = v_porsiyon, durum = 'aktif', ucret = v_ucret,
               olusturma = NOW(), iptal_zamani = NULL, kullanma_zamani = NULL
         WHERE id = v_mevcut_id;
        SET v_rez_id = v_mevcut_id;
    END IF;

    UPDATE kullanicilar SET bakiye = bakiye - v_ucret WHERE id = p_kullanici_id;

    INSERT INTO bakiye_hareketleri (kullanici_id, tur, tutar, rezervasyon_id, aciklama)
    VALUES (
        p_kullanici_id,
        'rezervasyon',
        -v_ucret,
        v_rez_id,
        CONCAT('Rezervasyon (', IF(v_porsiyon = 'yarim', 'yarım', 'tam'), ' porsiyon)')
    );

    COMMIT;

    SELECT v_rez_id AS rezervasyon_id, v_ucret AS ucret, (v_bakiye - v_ucret) AS bakiye, v_porsiyon AS porsiyon;
END$$
DELIMITER ;