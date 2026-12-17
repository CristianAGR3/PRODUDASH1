# Dashboard web PRODU

## Instalar en PC y móvil

El dashboard se distribuye como **PWA instalable** desde https://produdash.pages.dev/. No requiere descargar un instalador separado. En PC, abre la dirección pública en Edge o Chrome y usa **Instalar app** o el menú del navegador → **Aplicaciones** → **Instalar este sitio como una aplicación**. En Android, usa Chrome y selecciona **Instalar aplicación** o **Agregar a pantalla principal**. En iPhone/iPad, abre el enlace con Safari, toca **Compartir** y luego **Agregar a pantalla de inicio**.

Si vas a instalar la copia de esta carpeta en Windows, no abras `index.html` directamente: Edge y Chrome bloquean la instalación de páginas `file://`. Ejecuta `Iniciar PRODU Dashboard.bat` y deja abierta la ventana del servidor. La copia local abre el modo de base de datos en `http://127.0.0.1:8765/?datos=bd`.

En el modo local, primero pulsa **Sincronizar BD** en Resguardo de Pedidos para crear una instantánea de solo lectura dentro de `Dashboard/data`. Después pulsa **Sincronizar BD local** en el dashboard. La instantánea no escribe ni cambia registros de SQLite; se actualiza cada vez que se solicita la sincronización. El modo público sigue consultando los pedidos publicados en GitHub.

El dashboard local se limita a la búsqueda: ticket, #salida, cliente, operador, material, estatus y fechas. Los cambios de pedido se realizan en Resguardo de Pedidos; el dashboard solo consulta la instantánea sincronizada. El dashboard público conserva la fuente publicada en GitHub.

`data/produccion.json` se distribuye vacío como plantilla (`schemaVersion` 4); no contiene los pedidos de producción. Para publicar el código web, actualiza estos archivos en el repositorio conectado a Cloudflare Pages y despliega los cambios.
