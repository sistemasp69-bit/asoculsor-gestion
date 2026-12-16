# ASOCULSOR · Guía de continuidad

La Fundación de Sordos ASOCULSOR usa una aplicación web estática alojada en GitHub Pages. El navegador consulta Supabase Auth y PostgreSQL mediante la API REST. La aplicación usa los registros operativos de la fundación. El material de capacitación se conserva por separado. Antes de cargar datos sensibles, verifica las copias de seguridad, la restauración y los permisos de cada perfil.

## Dónde entrar

| Tarea | Enlace | Acceso necesario |
|---|---|---|
| Operar la aplicación | [ASOCULSOR](https://sistemasp69-bit.github.io/asoculsor-gestion/) | Cuenta de la aplicación con perfil asignado |
| Consultar un documento | [Verificar certificado](https://sistemasp69-bit.github.io/asoculsor-gestion/validar.html) | Código de 64 caracteres o QR |
| Descargar el código | [Repositorio](https://github.com/sistemasp69-bit/asoculsor-gestion) | Lectura pública. Elegir Code → Download ZIP |
| Revisar la publicación | [Actions](https://github.com/sistemasp69-bit/asoculsor-gestion/actions) | Para publicar, permisos de escritura y revisión |
| Administrar la base | [Panel del proyecto](https://supabase.com/dashboard/project/wyursucajrputzzcwoxb) | Cuenta propia invitada a la organización |
| Revisar el alcance | [Requisitos y pruebas](docs/requerimientos.md) | Lectura pública |

## Primer registro operativo

El panel puede comenzar en cero. El perfil administrativo se conserva. Crea la ficha de socio cuando corresponda y registra el curso, la cohorte y la matrícula. Añade las sesiones, asistencias y evaluaciones reales antes de emitir un certificado. Para caja, abre un turno con el saldo contado y verifica el arqueo al cerrar.

La migración separar_practica_inicial registra las referencias de la carga de capacitación en private.practica_inicial. Las políticas por fila las excluyen de los módulos e informes. El historial de auditoría conserva los sucesos originales. En el panel administrativo de Supabase los datos históricos todavía existen. Para reproducir los indicadores de la aplicación utiliza un perfil autorizado bajo las políticas de la aplicación. No vuelvas a ejecutar la clasificación inicial.

El verificador público rechaza códigos de capacitación. Los certificados reales requieren un registro elegible. La comprobación del código no constituye firma electrónica y los recibos internos no son comprobantes autorizados por el SRI.

## Primera ejecución

1. Extrae el ZIP. Abre la carpeta donde están index.html, app.js y documentos.js.
2. Para una prueba aislada, configura antes una instancia de desarrollo. Cambia el dominio y la clave publicable en app.js y validar.js. La copia original apunta al servicio activo.
3. Con Python 3, ejecuta `python -m http.server 8000 --bind 127.0.0.1` y abre [la copia local](http://127.0.0.1:8000/). Detén el servidor con Ctrl+C. El sitio publicado funciona sin instalar Python.
4. Se necesita conexión a Internet para la API y las bibliotecas jsPDF 4.2.1 y qrcode-generator 1.4.4. Para un QR que funcione fuera de tu equipo, genera el documento en el sitio HTTPS correspondiente.

## Cuentas y responsabilidades

En Supabase abre Authentication → Users para gestionar cuentas autorizadas. Una vez confirmado el correo, relaciona el identificador con profiles.id y asigna el mínimo rol necesario. Usa admin para administración, academico para formación, caja para ventas, secretaria para socios y socio para consulta individual. Verifica el acceso con la cuenta asignada. La invitación a GitHub o al panel de Supabase se gestiona por separado.

En Authentication → URL Configuration revisa Site URL y Redirect URLs para la recuperación de acceso. Autoriza únicamente las direcciones previstas. Valida el envío del enlace y el retorno con una cuenta de prueba. No guardes claves de servicio, contraseñas, tokens, listados de usuarios ni respaldos en el repositorio.

## Modificar un certificado

- En Formación → Certificados PDF, pulsa Personalizar PDF. Selecciona Institucional, Lengua de señas o Taller comunitario. Ajusta el texto y el firmante. Aplica el diseño y pulsa PDF + QR. El formato dura la sesión y no cambia el registro.
- Para una errata del mismo estudiante, pulsa Corregir nombre. Revisa la matrícula y el curso, escribe el nombre y un motivo de 5 a 240 caracteres, pulsa Reemitir y descargar y confirma. Se actualizan la matrícula y ese certificado en una transacción. Los otros certificados y la ficha del socio conservan sus datos.
- Para calificaciones o asistencias, corrige primero Evaluaciones o Asistencias. Después pulsa Reemitir. Una corrección del catálogo de Cursos afecta a todo el grupo.
- Se exige al menos 80 % de asistencia. Para aprobación se requiere además matrícula aprobada y promedio mínimo de 70/100. Si se rechaza la operación, el certificado previo sigue vigente. Escala cualquier solicitud de anulación a coordinación.
- Al emitir, reemitir o pulsar PDF + QR se abre «Editar antes de descargar». Elige Descargar PDF editable para cambiar lema, introducción, firmante y cargo con un lector de formularios y guardar una copia local. Descargar PDF final genera un archivo sin campos rellenables. Para corregir nombre o datos académicos usa la reemisión en el sistema.
- Comprueba el nuevo QR, la invalidez del anterior y la entrada REEMISION en Auditoría. Si falla la descarga, actualiza y vuelve a descargar sin repetir la reemisión. El QR confirma el registro, no la firma electrónica ni cada palabra del PDF.

## Mantenimiento y publicación

1. En Database → Migrations compara el historial con los scripts de supabase/migrations. Los once scripts son para una instancia nueva en orden cronológico. En la instalación existente ya se aplicaron. Para las tres últimas migraciones, el panel registró 20261216062228, 20261216064430 y 20261216071147. Los archivos correspondientes usan 20261216090000, 20261216100000 y 20261216110000. Compara nombres y definiciones antes de sincronizar historiales. Evita ejecutar un despliegue automático de SQL sobre esta base.
2. El estado de conexión del repositorio en Supabase se refiere a la integración directa. El cliente web utiliza la API. Publicar en Pages no instala cambios de base de datos.
3. Conserva un respaldo y ensaya su restauración fuera de producción. Prepara una rama, revisa el cambio y verifica la autorización en servidor. Actualiza el parámetro de versión del script en index.html si cambias el cliente.
4. Integra la revisión en main. En Actions verifica el despliegue de Pages y prueba la dirección pública en una ventana privada. Ante un fallo del cliente, revierte el cambio de la web. Las modificaciones de datos requieren un procedimiento independiente.
5. Entrega al siguiente responsable el historial de cambios, informes de pruebas, referencias de respaldo y accesos individuales. Confirma que puede entrar con su propia cuenta antes de retirar accesos anteriores.
