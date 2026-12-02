# ASOCULSOR — Gestión administrativa

Proyecto web para la Fundación de Sordos ASOCULSOR. Backend PostgreSQL y Auth de Supabase. Código sin datos personales ni credenciales privilegiadas.

**Estado:** desarrollo; no utilizar datos reales hasta terminar pruebas y revisión de seguridad.

Ejecutar `python -m http.server 8000` en la raíz y abrir http://localhost:8000. Para publicar, usar un alojamiento HTTPS. El administrador debe crearse en Supabase Authentication y recibir el rol `admin` en `profiles` después de verificar su correo.

Facturación SRI, certificación digital, pruebas de carga, backups y accesibilidad certificada pendientes de validación.

## Recuperación de contraseña

La interfaz utiliza Supabase Auth: POST /auth/v1/recover y PUT /auth/v1/user con el token temporal de recuperación. No guarda contraseñas en las tablas de la aplicación.

1. En Supabase Authentication > URL Configuration, establecer Site URL a https://sistemasp69-bit.github.io/asoculsor-gestion/ y añadir esa misma URL a Redirect URLs (también http://localhost:8000/ para desarrollo, si se usa).
2. Crear el usuario administrativo en Authentication > Users y verificar su correo. Asignar el rol admin en profiles mediante SQL Editor, nunca desde un formulario público.
3. En producción configurar SMTP propio y comprobar recepción del correo; el SMTP por defecto tiene restricciones. Probar envío, enlace, nueva contraseña e inicio de sesión.

Las migraciones aplicadas están versionadas en supabase/migrations. No ejecutarlas nuevamente sobre la base ya instalada. El repositorio es público actualmente; no guardar información personal, respaldos o claves secretas.
