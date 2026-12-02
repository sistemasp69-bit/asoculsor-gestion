# Matriz de cumplimiento — ASOCULSOR

Estado de desarrollo. Implementado significa que existe código, no una certificación de funcionamiento en producción. Los datos DEMO no tienen validez institucional.

| Código | Requisito | Estado y evidencia |
|---|---|---|
| RF-01 | Ficha de socio | Formularios, edición, baja lógica, tabla socios. Pendiente prueba integral. |
| RF-02 | Cuotas y membresías | Cuotas y vista estado_cuotas; morosidad probada en SQL. |
| RF-03 | Historial de participación | Tabla y formulario de participaciones. Consolidación automática pendiente. |
| RF-04 | Catálogo educativo | Cursos, modalidades, cupos, tarifas y requisitos. |
| RF-05 | Instructores e intérpretes | Asignación de nombres a cohortes; catálogo relacional de personal pendiente. |
| RF-06 | Matrícula | Cupo y tarifa preferencial comprobados en SQL; comprobante específico pendiente. |
| RF-07 | Asistencias y evaluaciones | Tablas y formularios. Cálculo para certificados. |
| RF-08 | Certificado PDF, QR, hash | RPC emitir_certificado, PDF y verificador por hash; hash válido/inválido probado en SQL. Prueba PDF/QR navegador pendiente. Criterios provisionales 80% asistencia y 70/100 aprobación. |
| RF-09 | Productos | Catálogo SKU, stock, mínimo y precio. |
| RF-10 | Entradas y ajustes | Kardex ponderado comprobado en SQL. |
| RF-11 | Alertas | Vista alertas_stock probada. |
| RF-12 | Cobros unificados | Venta, detalles, pagos y RPC confirmación. Prueba integral y controles adicionales pendientes. |
| RF-13 | Comprobantes electrónicos | Recibo interno PDF, IVA configurable. NO factura autorizada SRI; integración oficial pendiente. |
| RF-14 | Medios de pago | Efectivo, transferencia, tarjeta, depósito; referencia textual. Carga de archivo y pasarela pendientes. |
| RF-15 | Arqueo y cierre de caja | Caja, movimientos, cierre y vista arqueo. Prueba de flujo y controles de integridad pendientes. |
| RF-16 | Donaciones | Registro monetario/en especie. Acta y certificado tributario pendientes. |
| RF-17 | Voluntarios y proyectos | Registro de voluntarios, áreas, proyectos y horas. |
| RF-18 | Reportes PDF/Excel CSV | Ingresos, cuotas, ventas por producto, matrículas por curso y arqueo. Falta balance neto de cursos con egresos y verificación de archivos en navegador. |
| RF-19 | Impacto social | Vista con socios activos, edad, estado auditivo, alumnos aprobados LSEC, horas y atenciones. Consulta probada; cobertura demográfica parcial. |
| RF-20 | RBAC | Cinco roles y RLS. Alta de usuarios desde Supabase Auth. Pruebas por cada rol pendientes. |
| RF-21 | Auditoría | Triggers de operaciones críticas; protección contra escrituras de usuarios. IP real de cliente y cobertura completa pendientes. |
| RNF-01 | WCAG 2.1 AA | Contraste, foco y navegación por teclado previstos; auditoría WCAG pendiente. |
| RNF-02 | Prioridad visual | Alertas y confirmaciones visuales, sin dependencia de audio. |
| RNF-03 | Multimedia accesible | Pendiente incorporar videos con subtítulos y recuadro LSEC. |
| RNF-04 | Respuesta <= 2 s | Índices básicos; medición pendiente. |
| RNF-05 | 50 usuarios concurrentes | Pruebas de carga pendientes. |
| RNF-06 | HTTPS y hash de contraseña | GitHub Pages/Supabase Auth; TLS 1.3 y parámetros de hash por verificar. |
| RNF-07 | Confidencialidad datos sensibles | RLS y roles; evaluación integral de privacidad pendiente. |
| RNF-08 | Inactividad de 15 min | Cierre en navegador; cumplimiento servidor y tokens pendientes. |
| RNF-09 | Disponibilidad 99% | No garantizada en plan gratuito; monitoreo pendiente. |
| RNF-10 | Respaldos diarios, RPO/RTO | Automatización y prueba de restauración pendientes. |
| RNF-11 | Responsividad | CSS adaptable; pruebas de navegadores y 360px pendientes. |
| RNF-12 | Cobros en <= 4 clics | Pendiente flujo guiado y medición. |
| RNF-13 | Arquitectura desacoplada | Frontend estático, API REST y funciones PostgreSQL separadas. |

## Demostración

1. Iniciar sesión con la cuenta administrativa ya creada.
2. Formación > Certificados PDF > descargar PDF + QR del certificado DEMO de Ana Ejemplo; escanear o abrir el QR para verificarlo.
3. Reportes y documentos > seleccionar reporte > aplicar fechas > descargar CSV o PDF.
4. Ventas y tesorería > Comprobantes internos > descargar recibo DEMO. En ventas, confirmar una venta de prueba pendiente con detalle y pago coincidentes.
5. No utilizar datos reales hasta completar los controles pendientes. Los certificados DEMO son sin validez institucional; el verificador confirma el registro, no una firma electrónica acreditada.
