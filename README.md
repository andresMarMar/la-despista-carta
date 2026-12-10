# La Despistá · Carta Digital QR

Aplicación web mobile-first pensada para escanear mediante QR en mesa o barra y mostrar la carta de **La Despistá** (`C. Gonzalo Gallas, 3 · Granada · @ladespista`) con carga inmediata, estética adaptada al local y sincronización en tiempo real desde Google Sheets.

## Características
- **Interfaz mobile-first:** Diseño oscuro de alto contraste adaptado a la identidad visual del local, con acceso directo a ubicación e Instagram.
- **Búsqueda y filtros rápidos:** Buscador instantáneo sin tildes ni dependencia de mayúsculas, filtros (`Todos`, `0,0% Sin Alcohol`, `Sin Gluten`, `Packs & Botellas`) y barra horizontal de categorías con scroll suave.
- **Catálogo completo:** Cervezas, smoothies (con y sin alcohol), cafés, refrescos, mojitos, ginebras estándar y premium, ron, whisky, vodka, licores, botellas/packs, vinos y shishas.
- **Sincronización instantánea con Google Sheets:** Lectura en directo mediante Google Apps Script (`/exec`) con consultas sin caché (`_=<timestamp>` y `cache: 'no-store'`), ocultación automática de productos no disponibles y respaldo local inmediato ante fallos de red o datos inválidos.

## Estructura del proyecto
- `index.html`: estructura principal, controles fijos, esqueleto de carga y pie legal.
- `styles.css`: estilos visuales, paleta nocturna botánica-neón, ajustes táctiles y animaciones.
- `app.js`: sincronización en vivo (Apps Script `/exec` o CSV), respaldo local, lógica de filtrado/búsqueda y navegación por secciones.
- `apps-script/Code.gs`: script de Google Apps Script listo para desplegar como aplicación web y servir la pestaña `carta` sin caché pública.

## Despliegue de Google Apps Script (`/exec`)
Para que los cambios en la hoja de cálculo se reflejen casi al instante (sin depender de la caché de "Publicar en la web"):

1. Abre tu hoja de Google Sheets (pestaña `carta` con las 8 columnas: `categoria_id, categoria_nombre, categoria_icono, item_nombre, item_precio, item_descripcion, item_etiquetas, disponible`).
2. Ve a **Extensiones → Apps Script**, copia el contenido de `apps-script/Code.gs` y guarda.
3. Pulsa **Implementar → Nueva implementación → Aplicación web** con esta configuración:
   - **Ejecutar como:** `Yo`
   - **Quién tiene acceso:** `Cualquier persona`
4. Autoriza los permisos, copia la URL generada (terminada en `/exec`) y pégala en la constante `SHEET_WEBAPP_URL` al inicio de `app.js`.
5. *(Opcional)* Puedes probar la URL antes de editar código abriendo la carta con `?sheet=TU_URL_EXEC`.

## Ejecución local
Abre `index.html` directamente en el navegador o sirve el directorio con un servidor estático:
```bash
npx serve .
# o con Python
python -m http.server 8080
```
