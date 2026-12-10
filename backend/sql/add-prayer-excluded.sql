-- Agrega la columna que permite sacar una oración del PowerPoint sin borrarla.
-- En producción synchronize está apagado, así que se ejecuta a mano una vez.
ALTER TABLE prayers ADD COLUMN excluded TINYINT NOT NULL DEFAULT 0;
