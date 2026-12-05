# La Despistá · Carta Digital QR

Aplicación web mobile-first pensada para escanear mediante QR en mesa o barra y mostrar la carta de **La Despistá** (`C. Gonzalo Gallas, 3 · Granada · @ladespista`) con carga inmediata, estética adaptada al local y sincronización en tiempo real desde Google Sheets.

## Características
- **Interfaz mobile-first:** Diseño oscuro de alto contraste adaptado a la identidad visual del local, con acceso directo a ubicación e Instagram.
- **Búsqueda y filtros rápidos:** Buscador instantáneo sin tildes ni dependencia de mayúsculas, filtros (`Todos`, `0,0% Sin Alcohol`, `Sin Gluten`, `Packs & Botellas`) y barra horizontal de categorías con scroll suave.
- **Catálogo completo:** Cervezas, smoothies (con y sin alcohol), cafés, refrescos, mojitos, ginebras estándar y premium, ron, whisky, vodka, licores, botellas/packs y vinos.
- **Sincronización con Google Sheets:** Carga automática en tiempo real desde hoja publicada en CSV con indicador de carga sutil, ocultación de productos no disponibles y respaldo local automático ante fallos de red.

## Estructura del proyecto
- `index.html`: estructura principal, controles fijos, esqueleto de carga y pie legal.
- `styles.css`: estilos visuales, paleta nocturna botánica-neón, ajustes táctiles y animaciones.
- `app.js`: sincronización CSV con Google Sheets, respaldo local, lógica de filtrado/búsqueda y navegación por secciones.

## Ejecución local
Abre `index.html` directamente en el navegador o sirve el directorio con un servidor estático:
```bash
npx serve .
# o con Python
python -m http.server 8080
```
