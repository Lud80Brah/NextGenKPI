-- =============================================================
-- NextGenKPI - Schéma de la base de données
-- Exécuté automatiquement par MariaDB au PREMIER démarrage
-- =============================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS automates (
    id           INT UNSIGNED      NOT NULL AUTO_INCREMENT,
    nom          VARCHAR(100)      NOT NULL,
    adresse_ip   VARCHAR(45)       NOT NULL,
    port         SMALLINT UNSIGNED NOT NULL DEFAULT 502,
    unit_id      TINYINT UNSIGNED  NOT NULL DEFAULT 1,
    description  VARCHAR(255)      NULL,
    created_at   TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_automate_connexion (adresse_ip, port, unit_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS variables (
    id               INT UNSIGNED      NOT NULL AUTO_INCREMENT,
    automate_id      INT UNSIGNED      NOT NULL,
    nom              VARCHAR(100)      NOT NULL,
    adresse_automate VARCHAR(30)       NULL,             -- notation constructeur (%MW10, %M5...)
    type_registre    ENUM('holding', 'input', 'coil', 'discrete') NOT NULL DEFAULT 'holding',
    adresse          SMALLINT UNSIGNED NOT NULL,
    bit              TINYINT UNSIGNED  NULL,             -- n° de bit (0-15) dans un registre
    type_donnee      ENUM('int16', 'uint16', 'float32', 'bool')   NOT NULL DEFAULT 'int16',
    facteur_echelle  DOUBLE            NOT NULL DEFAULT 1,
    unite            VARCHAR(20)       NULL,
    frequence_s      INT UNSIGNED      NOT NULL DEFAULT 5,
    actif            BOOLEAN           NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_variables_automate
        FOREIGN KEY (automate_id) REFERENCES automates (id)
        ON DELETE CASCADE,
    CONSTRAINT chk_frequence CHECK (frequence_s >= 1),
    CONSTRAINT chk_bit CHECK (bit IS NULL OR bit <= 15)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mesures (
    id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    variable_id  INT UNSIGNED    NOT NULL,
    valeur       DOUBLE          NOT NULL,
    horodatage   DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_mesures_variable_date (variable_id, horodatage),
    CONSTRAINT fk_mesures_variable
        FOREIGN KEY (variable_id) REFERENCES variables (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;