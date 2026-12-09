# DPP · Cotizador, CRM y rutas

App web para **DPP – Distribuidora de Plafones y Paneles de Yeso, S.A. de C.V.**
Funciona en Mac, PC, Android y iPhone desde el navegador, y se puede instalar como app
(en iPhone: Compartir → "Agregar a inicio"; en Android/Chrome: "Instalar app").

Dirección al publicar en Vercel: `https://<tu-dominio>/dpp/`

## Qué hace

| Módulo | Para qué sirve |
|---|---|
| ⚡ **Cotizar** | Buscador instantáneo: escribe `20 regular 1/2` + Enter y se agrega. Calcula flete por zona, IVA, utilidad y margen (lo interno no sale en el PDF). Genera **PDF** con logos DPP y Panel Rey, lo manda por **correo** o **WhatsApp**. |
| 📋 **Cotizaciones** | Abiertas, solicitadas, enviadas, negociación, ganadas, perdidas. Seguimientos con fecha, motivo de pérdida, entregada / pagada. |
| 🔥 **Cierres** | Meta mensual por ejecutivo con semáforo, lo que le falta, seguimientos vencidos, ranking y botón **"Empujar por WhatsApp"** con la lista de cotizaciones a cerrar. |
| 👥 **Clientes (CRM)** | Score 0–100 y nivel A/B/C (clave, en crecimiento, ocasional), prioridad, crédito sugerido, bitácora, ubicación. |
| 🆕 **Registro de clientes** | El cliente se registra solo; se le asigna el ejecutivo de su zona con menos clientes. Puede pedir cotizaciones desde su portal. |
| 🗺️ **Mapa** | Clientes por zona de la CDMX y área metropolitana, color por nivel, tamaño por score, valor de venta por zona. |
| 🚚 **Rutas** | Entregas pendientes o visitas. Optimiza el orden desde la bodega, hora estimada de llegada, costo, carga vs capacidad, "una ruta por zona", abre Google Maps y manda la ruta al chofer por WhatsApp. |
| 🧮 **Calculadora** | Cuántas hojas, postes, canales, tornillos, cinta y compuesto por m², por número de hojas o por largo × alto. Pasa todo a la cotización con un botón. |
| 📦 **Catálogo** | Catálogo DPP completo (todas las líneas del PDF) con filtro **"Solo Panel Rey"** y búsqueda de ficha técnica. |
| ⚙️ **Admin** | Precios y costos (CSV), ajuste masivo %, reglas de la calculadora, vehículos y costos de flete, zonas, ejecutivos y metas, pesos por industria, datos de la empresa, respaldo. |

## Usuarios de prueba

| Rol | Usuario | NIP |
|---|---|---|
| Administrador | `admin` | `1234` |
| Ejecutivo | `roberto` / `patricia` / `jorge` / `lucia` | `1111` / `2222` / `3333` / `4444` |
| Cliente | tel. `5500000001` | `0000` |

Los ejecutivos, clientes y cotizaciones de prueba se borran en **Admin → Datos → Borrar datos de ejemplo**.
**Cambia el NIP del admin** en Admin → Ejecutivos antes de usarla.

## Antes de usarla en serio

1. **Precios y costos**: los que trae son de ejemplo. Captúralos en Admin → Catálogo o importa un CSV
   con columnas `sku,nombre,cat,marca,unidad,precio,costo,peso,contenido,unidadBase,m2,activo,desc`
   (puedes exportar el actual como plantilla).
2. **Reglas de la calculadora** (Admin → Reglas): factores por m² basados en la guía de instalación
   de Panel Rey (postes a 61 cm, tornillo a cada 30 cm en postes intermedios y 20 cm en extremos).
   Ajústalos a la práctica de DPP.
3. **Fletes** (Admin → Fletes y zonas): costo por km, salida, capacidad de cada vehículo, maniobra por
   tonelada, flete gratis a partir de cierto monto.
4. **Datos compartidos entre equipos**: sin servidor, cada navegador guarda sus propios datos. Para que
   toda la oficina vea lo mismo, crea un proyecto en Supabase, ejecuta el SQL que aparece en
   Admin → Datos y pega la URL y la llave pública.

## Limitaciones honestas

- **Correo**: en celular se comparte el PDF directo a Gmail/Outlook/WhatsApp. En computadora se descarga
  el PDF y se abre el correo listo para adjuntarlo. Mandar el correo automático sin intervención
  requiere un servidor de correo (p. ej. una función de Supabase con Resend o SendGrid).
- **Distancias** de flete y rutas: línea recta × factor de calle (1.4 por defecto). Google Maps da el
  tiempo real con tráfico.
- **Seguridad**: el acceso es por usuario y NIP, pensado para uso interno. Con Supabase, la política de
  ejemplo deja la tabla abierta a quien tenga la llave pública; para producción conviene agregar
  inicio de sesión de Supabase y reglas por rol.

## Archivos

```
dpp/
  index.html     estructura y librerías (Leaflet, jsPDF, Supabase)
  styles.css     estilos (letra grande, botones grandes, celular primero)
  data.js        catálogo, reglas de cálculo, zonas, vehículos, industrias
  core.js        datos, flete, score, crédito, calculadora, rutas, PDF
  app.js         pantallas
  sw.js          funciona sin internet una vez abierta
  assets/        logos DPP y Panel Rey, íconos
```
