-- Elimina las tablas de los módulos retirados (canciones, etiquetas, anuncios,
-- bautismos y usuarios). Solo queda la tabla `prayers`.
-- TypeORM synchronize no borra tablas, por eso este script se ejecuta a mano
-- una sola vez en cada base de datos. Es irreversible: hacer respaldo antes.
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS song_tags;
DROP TABLE IF EXISTS songs;
DROP TABLE IF EXISTS tags;
DROP TABLE IF EXISTS announcements;
DROP TABLE IF EXISTS baptism_participants;
DROP TABLE IF EXISTS baptism_registrations;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;
