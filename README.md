# OhMyCar 
integrantes: Mariel Sanchez, Reynaldo Caceres, Camila Viloria

Aplicación web (PWA) para gestionar vehículos, servicios, repuestos y cargas de combustible. Funciona sin backend: todos los datos se guardan en **IndexedDB** del navegador.

## Rutas

| Ruta                | Vista                               |
| ------------------- | ----------------------------------- |
| `#dashboard`        | Resumen con estadísticas y gráficos |
| `#vehicles`         | Lista de vehículos                  |
| `#vehicle/:id`      | Detalle de un vehículo              |
| `#services`         | Lista de servicios                  |
| `#service/new`      | Nuevo servicio                      |
| `#service/:id`      | Detalle del servicio                |
| `#service/:id/edit` | Editar servicio                     |
| `#parts`            | Repuestos                           |
| `#part/:id`         | Detalle de repuesto                 |
| `#fuel`             | Cargas de combustible               |
| `#history`          | Historial combinado                 |
| `#settings`         | Preferencias y respaldos            |


## Características

* **Gestión de vehículos:** Registro de múltiples unidades con seguimiento de odómetro y comparativa de gastos.
* **Servicios y repuestos:** Historial de mantenimientos y reparaciones realizadas o pendientes, con cálculo automático de costos totales.
* **Control de combustible:** Registro de cargas y cálculo de rendimiento por distancia recorrida.
* **Panel de resumen (Dashboard):** Filtros por período y vehículo, indicadores de gasto y 4 gráficas interactivas con Chart.js.
* **Soporte PWA y Offline:** Instalable en dispositivos móviles y de escritorio, con detección de conexión en tiempo real y soporte para tema claro y oscuro.
* 
## Estructura

```
css/                 Estilos y variables de tema
js/app.js            Arranque, navegación móvil y PWA
js/router.js         Rutas por hash
js/core/             IndexedDB, respaldos, preferencias y repositorios
js/data/             Catálogo de marcas/modelos e imágenes de vehículos
js/domain/           Lógica de negocio y cálculos (gráficos, totales, odómetro)
js/modules/          Vistas por sección
js/common/           Componentes reutilizables (modales, toasts, estados)
assets/vehicles/     Fotos por marca/modelo y SVG genéricos por tipo
sw.js                Service Worker (app shell offline)
```

## Imágenes de vehículos

- Las fotos se guardan en `assets/vehicles/<marca>/<modelo>.<ext>`.
- `js/data/vehicleImages.js` mapea marca y modelo con la foto correspondiente; la comparación ignora mayúsculas, acentos, espacios y guiones (`F-150` = `f150`, `CR-V` = `crv`).
- Si un modelo no tiene foto, se usa el SVG genérico según el tipo de vehículo (`sedan.svg`, `suv.svg`, etc.).
- Las imágenes se muestran en la tarjeta del vehículo, en su detalle y como vista previa al elegir el modelo.
- Para agregar una marca o modelo nuevo: crea la carpeta en `assets/vehicles/` y añade la entrada en `MODEL_IMAGES`.
- Se recomienda WebP o JPG de hasta 1000 px de ancho para mantener la app liviana.

## Datos y respaldos

- Los datos viven en la base IndexedDB `ohmycar`.
- **Ajustes → Exportar respaldo** descarga un JSON con vehículos, servicios, repuestos, cargas y preferencias.
- **Importar respaldo** valida el esquema y la integridad referencial antes de reemplazar los datos.
- **Eliminar todos los datos** borra la base y las preferencias locales.

## PWA

- El Service Worker se registra automáticamente al servir la app por HTTP/HTTPS.
- Incluye caché del app shell y de las imágenes para funcionar sin conexión.
- **Iconos:** `assets/icon.jpg` es la fuente; los PNG `icon-180.png`, `icon-192.png` e `icon-512.png` se generan a partir de él.
- **Android/Chrome:** el botón de instalación aparece cuando el navegador lo permite.
- **iPhone/iPad:** abre la app en Safari, toca **Compartir → Agregar a pantalla de inicio**. iOS no muestra un botón automático de instalación.
- Si cambias el icono, elimina la app instalada y vuelve a agregarla para que el sistema no use el icono antiguo en caché.


