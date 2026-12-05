# La Despistá · Carta Digital QR

Aplicación web mobile-first pensada para escanear mediante QR en mesa o barra y mostrar la carta de **La Despistá** (`C. Gonzalo Gallas, 3 · Granada · @ladespista`) con carga inmediata, estética adaptada al local y modo de edición rápida de precios para demostraciones comerciales.

## Características
- **Interfaz mobile-first:** Diseño oscuro de alto contraste adaptado a la identidad visual del local, con acceso directo a ubicación e Instagram.
- **Búsqueda y filtros rápidos:** Buscador instantáneo sin tildes ni dependencia de mayúsculas, filtros (`Todos`, `0,0% Sin Alcohol`, `Sin Gluten`, `Packs & Botellas`) y barra horizontal de categorías con scroll suave.
- **Catálogo completo:** Cervezas, smoothies (con y sin alcohol), cafés, gofres, refrescos, mojitos, ginebras estándar y premium, ron, whisky, vodka, licores, botellas/packs y vinos.
- **Modo Demo:** Edición de precios en memoria en tiempo real para simular cambios de carta sin reimprimir códigos QR, con opción de restaurar valores originales.

## Estructura del proyecto
- `index.html`: estructura principal, controles fijos, pie legal, modal de edición rápida y controles del modo demo.
- `styles.css`: estilos visuales, ajustes táctiles, animaciones y estados del modo demo.
- `app.js`: datos de la carta, lógica de filtrado/búsqueda, navegación por secciones y gestión de precios en memoria.

## Ejecución local
Abre `index.html` directamente en el navegador o sirve el directorio con un servidor estático:
```bash
npx serve .
# o con Python
python -m http.server 8080
```
