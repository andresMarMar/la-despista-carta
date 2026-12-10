(function () {
  'use strict';

  /* ========================================================================
     0. GOOGLE APPS SCRIPT / GOOGLE SHEETS DATA SOURCE CONFIGURATION
     ========================================================================
     Para activar la sincronización casi instantánea desde Google Apps Script:
     1. Abre tu Google Sheet -> Extensiones -> Apps Script.
     2. Copia el contenido de `apps-script/Code.gs` y guarda el proyecto.
     3. Implementar -> Nueva implementación -> Aplicación web:
        - Ejecutar como: Yo
        - Quién tiene acceso: Cualquier persona
     4. Copia la URL generada (terminada en `/exec`) y pégala en `SHEET_WEBAPP_URL`.

     Compatibilidad:
     - Si `SHEET_WEBAPP_URL` tiene una URL válida, se consulta de forma prioritaria.
     - Si `SHEET_WEBAPP_URL` está vacía, se mantiene `googleSheetsCsvUrl` como respaldo remoto.
     - También puedes probar cualquier endpoint `/exec` o CSV sin editar código
       pasando `?sheet=URL_ENDPOINT`.

     Columnas esperadas en la pestaña `carta`:
     categoria_id, categoria_nombre, categoria_icono, item_nombre,
     item_precio, item_descripcion, item_etiquetas, disponible
     ======================================================================== */
  const SHEET_WEBAPP_URL =
    'https://script.google.com/macros/s/AKfycbw63ynMCfE-sYmnSV1_2f3N7P13vNIpRjJLDbGOzx5UVB6vVJbg8tJlhXYjv1OoI2A/exec';

  const DATA_SOURCE_CONFIG = {
    sheetWebAppUrl: SHEET_WEBAPP_URL,
    googleSheetsCsvUrl:
      'https://docs.google.com/spreadsheets/d/e/2PACX-1vRdrfbMijAWHY86X3ujNCvo9bna7XUPR8ao73EwfL1g4Sc6G24jN4WG9ELJfJlrIq9xw6AwOPitIoim/pub?gid=1891888972&single=true&output=csv',
    fetchTimeoutMs: 15000,
    bypassCache: true,
  };

  /* ========================================================================
     1. LOCAL FALLBACK MENU CATALOG (La Despistá · C. Gonzalo Gallas, 3, Granada)
     ======================================================================== */
  const FALLBACK_MENU_CATEGORIES = [
    {
      id: 'cervezas',
      name: 'Cervezas',
      shortName: 'Cervezas',
      icon: '🍺',
      subtitle: 'Bien frías · Alhambra de barril y tercios seleccionados',
      accent: 'amber',
      items: [
        {
          id: 'cerv-cana',
          name: 'Caña Alhambra',
          description: 'Cerveza de barril bien fría',
          price: 3.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'cerv-jarra',
          name: 'Jarra Alhambra',
          description: 'Jarra grande de barril bien fría',
          price: 3.5,
          tags: ['con-alcohol'],
        },
        {
          id: 'cerv-tercio',
          name: '1/3 Alhambra',
          description: 'Botellín de tercio (33 cl)',
          price: 3.0,
          keywords: ['tercio', 'botellin', 'botella'],
          tags: ['con-alcohol'],
        },
        {
          id: 'cerv-tinto',
          name: 'Tinto de verano',
          description: 'Con limón o casera y mucho hielo',
          price: 3.0,
          tags: ['con-alcohol', 'sin-gluten'],
        },
        {
          id: 'cerv-1925',
          name: 'Alhambra Reserva 1925',
          description: 'Tercio especial de cuerpo intenso y equilibrado',
          price: 3.5,
          keywords: ['1925', 'reserva', 'milnoh', 'alhambra'],
          tags: ['con-alcohol'],
        },
        {
          id: 'cerv-roja',
          name: 'Alhambra Roja',
          description: 'Tercio tostado estilo Bock con notas maltosas',
          price: 3.5,
          keywords: ['tostada', 'roja', 'alhambra'],
          tags: ['con-alcohol'],
        },
        {
          id: 'cerv-coronita',
          name: 'Coronita',
          description: 'Cerveza rubia mexicana, suave y refrescante',
          price: 3.5,
          keywords: ['corona', 'mexicana'],
          tags: ['con-alcohol'],
        },
        {
          id: 'cerv-singluten',
          name: 'Cerveza Sin Gluten',
          description: 'Cerveza en botellín apta para celíacos (33 cl)',
          price: 3.5,
          badge: { label: 'Sin Gluten', tone: 'emerald' },
          keywords: ['celiacos', 'celiaco', 'gluten free'],
          tags: ['con-alcohol', 'sin-gluten'],
        },
      ],
    },
    {
      id: 'smoothies-sin-alcohol',
      name: 'Smoothies (Sin Alcohol)',
      shortName: 'Smoothies 0,0%',
      icon: '🥭',
      subtitle: 'Fruta natural batida al momento · 0,0% alcohol',
      sectionBadge: { label: 'Todos 7,50 €', tone: 'blue' },
      accent: 'blue',
      items: [
        {
          id: 'sm0-pina-colada',
          name: 'Piña Colada',
          description: 'Piña y coco',
          price: 7.5,
          badge: { label: '0,0%', tone: 'cyan' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'sm0-tropical-heaven',
          name: 'Tropical Heaven',
          description: 'Mango, melón, piña y kiwi',
          price: 7.5,
          badge: { label: '0,0%', tone: 'cyan' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'sm0-caribbean-passion',
          name: 'Caribbean Passion',
          description: 'Piña, mango y papaya',
          price: 7.5,
          badge: { label: '0,0%', tone: 'cyan' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'sm0-colada-jungle',
          name: 'Colada Jungle',
          description: 'Plátano, piña y coco',
          price: 7.5,
          badge: { label: '0,0%', tone: 'cyan' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'sm0-vitality',
          name: 'Vitality',
          description: 'Plátano y fresas',
          price: 7.5,
          badge: { label: '0,0%', tone: 'cyan' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'sm0-blackberry-bliss',
          name: 'Blackberry Bliss',
          description: 'Fresas, moras y frambuesas',
          price: 7.5,
          badge: { label: '0,0%', tone: 'cyan' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
      ],
    },
    {
      id: 'smoothies-con-alcohol',
      name: 'Smoothies (Con Alcohol)',
      shortName: 'Smoothies +18',
      icon: '🍹',
      subtitle: 'Cócteles frozen refrescantes para el tardeo y la noche',
      sectionBadge: { label: 'Todos 7,50 €', tone: 'amber' },
      accent: 'amber',
      compactGrid: true,
      items: [
        {
          id: 'sma-tequila-sunrise',
          name: 'Tequila Sunrise',
          description: 'Tequila, naranja, piña y granadina',
          price: 7.5,
          tags: ['con-alcohol'],
        },
        {
          id: 'sma-summer-night',
          name: 'Summer Night',
          description: 'Cóctel frozen frutal de la casa',
          price: 7.5,
          tags: ['con-alcohol'],
        },
        {
          id: 'sma-tropical-crazy',
          name: 'Tropical Crazy',
          description: 'Piña, mango, papaya, licor de mora y vodka',
          price: 7.5,
          tags: ['con-alcohol'],
        },
        {
          id: 'sma-solero-cocktail',
          name: 'Solero Cocktail',
          description: 'Cóctel frozen dulce de inspiración tropical',
          price: 7.5,
          tags: ['con-alcohol'],
        },
        {
          id: 'sma-banana-splash',
          name: 'Banana Splash',
          description: 'Ron blanco, coco, plátano y piña',
          price: 7.5,
          tags: ['con-alcohol'],
        },
        {
          id: 'sma-exotico',
          name: 'Exótico',
          description: 'Vodka, licor de melón, mango, melón, piña y kiwi',
          price: 7.5,
          tags: ['con-alcohol'],
        },
        {
          id: 'sma-blue-summer',
          name: 'Blue Summer',
          description: 'Cóctel frozen cítrico de tono azul',
          price: 7.5,
          tags: ['con-alcohol'],
        },
      ],
    },
    {
      id: 'cafes',
      name: 'Cafés',
      shortName: 'Cafés',
      icon: '☕',
      subtitle: 'Cafetería clásica, infusiones y combinados',
      accent: 'amber',
      items: [
        {
          id: 'cafe-clasico',
          name: 'Café solo / cortado / con leche',
          description: 'Espresso recién molido preparado a tu gusto',
          price: 1.5,
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'cafe-infusiones',
          name: 'Infusiones',
          description: 'Té, manzanilla, poleo menta, tila y más',
          price: 1.6,
          keywords: ['te', 'manzanilla', 'poleo', 'tila'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'cafe-capuccino',
          name: 'Capuccino',
          description: 'Espresso con leche vaporizada y espuma cremosa',
          price: 2.0,
          keywords: ['cappuccino'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'cafe-bombon',
          name: 'Café bombón',
          description: 'Espresso con base dulce de leche condensada',
          price: 2.0,
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'cafe-colacao',
          name: 'Cola-Cao',
          description: 'Cacao soluble con leche fría o caliente',
          price: 2.0,
          keywords: ['cacao', 'chocolate'],
          tags: ['sin-alcohol'],
        },
        {
          id: 'cafe-carajillo',
          name: 'Carajillo',
          description: 'Espresso con Baileys, coñac o whisky a elegir',
          price: 2.5,
          badge: { label: 'Con alcohol', tone: 'amber' },
          keywords: ['baileys', 'conac', 'cognac', 'brandy', 'whisky'],
          tags: ['con-alcohol'],
        },
        {
          id: 'cafe-trifasico',
          name: 'Café trifásico',
          description: 'Espresso, leche condensada y Baileys',
          price: 2.5,
          badge: { label: 'Con alcohol', tone: 'amber' },
          tags: ['con-alcohol'],
        },
        {
          id: 'cafe-dos-leches',
          name: 'Dos leches',
          description: 'Café con leche natural y leche condensada',
          price: 2.0,
          tags: ['sin-alcohol', 'sin-gluten'],
        },
      ],
    },
    {
      id: 'refrescos',
      name: 'Refrescos',
      shortName: 'Refrescos',
      icon: '🥤',
      subtitle: 'Refrescos, zumos, bebidas energéticas y agua',
      accent: 'blue',
      items: [
        {
          id: 'ref-zumos',
          name: 'Zumos',
          description: 'Piña, melocotón, naranja y sabores disponibles',
          price: 2.7,
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-agua-gas',
          name: 'Agua con gas',
          description: 'Botellín servido bien frío',
          price: 2.8,
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-cocacola',
          name: 'Coca-Cola',
          description: 'Original, Zero o Zero Zero',
          price: 3.0,
          keywords: ['coca cola', 'cola'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-fanta-limon',
          name: 'Fanta Limón',
          description: 'Refresco de limón con gas',
          price: 3.0,
          keywords: ['fanta', 'limon'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-fanta-naranja',
          name: 'Fanta Naranja',
          description: 'Refresco de naranja con gas',
          price: 3.0,
          keywords: ['fanta', 'naranja'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-nestea',
          name: 'Nestea',
          description: 'Té frío refrescante',
          price: 3.0,
          keywords: ['te frio'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-aquarius',
          name: 'Aquarius',
          description: 'Bebida isotónica (limón o naranja)',
          price: 3.0,
          keywords: ['isotonica'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-otros',
          name: 'Otros refrescos',
          description: 'Sprite, 7Up, tónica, Casera y más',
          price: 3.0,
          keywords: ['sprite', 'seven up', '7up', 'tonica', 'casera'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-burn',
          name: 'Burn',
          description: 'Bebida energética clásica',
          price: 3.5,
          keywords: ['energetica', 'energy'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-monster-original',
          name: 'Monster Energy',
          description: 'Bebida energética original',
          price: 3.5,
          keywords: ['energetica', 'energy', 'monster'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-monster-zero',
          name: 'Monster Zero Ultra',
          description: 'Energética sin azúcar de sabor cítrico',
          price: 3.5,
          keywords: ['energetica', 'energy', 'monster', 'zero'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-monster-mango',
          name: 'Monster Mango Loco',
          description: 'Energética con sabor tropical a mango',
          price: 3.5,
          keywords: ['energetica', 'energy', 'monster', 'mango'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
      ],
    },
    {
      id: 'mojitos',
      name: 'Mojitos',
      shortName: 'Mojitos',
      icon: '🌿',
      subtitle: 'Preparados al momento con hierbabuena y lima fresca',
      accent: 'amber',
      items: [
        {
          id: 'moj-sin-alcohol',
          name: 'Mojito Sin Alcohol',
          description: 'Hierbabuena, lima fresca y azúcar moreno · 0,0%',
          price: 5.5,
          badge: { label: '0,0% Sin Alcohol', tone: 'cyan' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'moj-clasico',
          name: 'Clásico',
          description: 'Ron blanco, hierbabuena, lima y azúcar moreno',
          price: 6.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'moj-mango',
          name: 'Mango',
          description: 'Mojito refrescante con toque tropical de mango',
          price: 6.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'moj-fresa',
          name: 'Fresa',
          description: 'Mojito dulce y fresco con sabor a fresa',
          price: 6.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'moj-pina',
          name: 'Piña',
          description: 'Mojito suave con notas dulces de piña',
          price: 6.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'moj-frutas-bosque',
          name: 'Frutas del bosque',
          description: 'Mojito aromático con mezcla de frutos rojos',
          price: 6.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'moj-melon',
          name: 'Melón',
          description: 'Mojito ligero y refrescante de melón',
          price: 6.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'moj-maracuya',
          name: 'Maracuyá',
          description: 'Mojito cítrico de fruta de la pasión',
          price: 6.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'moj-vodka-negro',
          name: 'Vodka negro',
          description: 'Versión intensa con vodka negro, lima y hierbabuena',
          price: 6.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'moj-rose',
          name: 'Mojito Rosé',
          description: 'Con Larios Rosé y fresas naturales',
          price: 6.0,
          featured: true,
          badge: { label: 'Especialidad', tone: 'amber' },
          tags: ['con-alcohol'],
        },
      ],
    },
    {
      id: 'ginebras',
      name: 'Ginebras',
      shortName: 'Ginebras',
      icon: '🍸',
      subtitle: 'Selección clásica en copa con tu mixer favorito',
      sectionBadge: { label: '6,00 €', tone: 'amber' },
      accent: 'amber',
      items: [
        {
          id: 'gin-clasicas',
          name: 'Ginebras clásicas',
          description: 'Copa combinada a elegir entre nuestras marcas habituales:',
          pills: [
            'Beefeater',
            'Tanqueray',
            'Seagrams',
            'Puerto de Indias',
            'Larios Rosé',
            'Larios',
            'Larios 12',
            'etc.',
          ],
          price: 6.0,
          keywords: ['gin', 'gintonic', 'gin tonic', 'copa'],
          tags: ['con-alcohol'],
        },
      ],
    },
    {
      id: 'ginebras-premium',
      name: 'Ginebras Premium',
      shortName: 'Gin Premium',
      icon: '✨',
      subtitle: 'Destilados selectos con perfil botánico',
      accent: 'amber',
      items: [
        {
          id: 'ginp-bombay',
          name: 'Bombay Sapphire',
          description: 'Seca-cítrica · Copa combinada',
          price: 7.0,
          keywords: ['gin', 'premium'],
          tags: ['con-alcohol'],
        },
        {
          id: 'ginp-bulldog',
          name: 'Bulldog',
          description: 'Seca y suave con botánicos exóticos',
          price: 7.0,
          keywords: ['gin', 'premium'],
          tags: ['con-alcohol'],
        },
        {
          id: 'ginp-nordes',
          name: 'Nordés',
          description: 'Floral y aromática de inspiración atlántica',
          price: 7.5,
          keywords: ['gin', 'premium'],
          tags: ['con-alcohol'],
        },
        {
          id: 'ginp-gvine',
          name: "G'Vine",
          description: 'Afrutada, elaborada a partir de uva',
          price: 8.0,
          keywords: ['gvine', 'g vine', 'gin', 'premium'],
          tags: ['con-alcohol'],
        },
        {
          id: 'ginp-martin-millers',
          name: "Martin Miller's",
          description: 'Seca, limpia y equilibrada',
          price: 8.0,
          keywords: ['martin millers', 'gin', 'premium'],
          tags: ['con-alcohol'],
        },
        {
          id: 'ginp-hendricks',
          name: "Hendrick's",
          description: 'Pepino-floral con infusión de pétalos de rosa',
          price: 8.5,
          keywords: ['hendricks', 'gin', 'premium'],
          tags: ['con-alcohol'],
        },
        {
          id: 'ginp-brockmans',
          name: 'Brockmans',
          description: 'Intensamente afrutada con notas de frutos rojos',
          price: 9.0,
          keywords: ['gin', 'premium'],
          tags: ['con-alcohol'],
        },
      ],
    },
    {
      id: 'ron',
      name: 'Ron',
      shortName: 'Ron',
      icon: '🥃',
      subtitle: 'Clásicos caribeños y añejos reserva',
      accent: 'amber',
      items: [
        {
          id: 'ron-clasico',
          name: 'Ron clásico',
          description: 'Selección habitual en copa:',
          pills: [
            'Ron pálido',
            'Barceló',
            'Cacique',
            'Santa Teresa',
            'Arehucas',
            'etc.',
          ],
          price: 6.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'ron-brugal-ev',
          name: 'Brugal Extra Viejo',
          description: 'Añejo dominicano suave con notas de madera',
          price: 7.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'ron-cacique-500',
          name: 'Cacique 500',
          description: 'Añejo reserva venezolano con notas de vainilla',
          price: 7.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'ron-havana-7',
          name: 'Havana Club 7',
          description: 'Añejo cubano de 7 años, equilibrado y aromático',
          price: 7.0,
          keywords: ['havana 7', 'havana'],
          tags: ['con-alcohol'],
        },
        {
          id: 'ron-matusalem10',
          name: 'Matusalem 10',
          description: 'Solera de 10 años, suave y acaramelado',
          price: 8.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'ron-barcelo-imperial',
          name: 'Barceló Imperial',
          description: 'Ron premium dominicano de guarda prolongada',
          price: 10.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'ron-zacapa',
          name: 'Ron Zacapa',
          description: 'Añejo de altura guatemalteco, intenso y sedoso',
          price: 12.0,
          featured: true,
          badge: { label: 'Reserva', tone: 'amber' },
          tags: ['con-alcohol'],
        },
      ],
    },
    {
      id: 'whisky',
      name: 'Whisky',
      shortName: 'Whisky',
      icon: '🥃',
      subtitle: 'Blended, Tennessee whiskey y single malt',
      accent: 'amber',
      items: [
        {
          id: 'whi-clasico',
          name: 'Whisky clásico',
          description: 'Selección habitual en copa:',
          pills: [
            'J&B',
            'Cutty Sark',
            'White Label',
            'Jameson',
            'Ballantines',
            'Johnnie Walker',
            'etc.',
          ],
          price: 6.0,
          keywords: ['whiskey', 'jb', 'ballantines'],
          tags: ['con-alcohol'],
        },
        {
          id: 'whi-jack-daniels',
          name: "Jack Daniel's",
          description: 'Tennessee Whiskey suave con notas de roble y caramelo',
          price: 7.5,
          keywords: ['jack daniels', 'bourbon', 'whiskey'],
          tags: ['con-alcohol'],
        },
        {
          id: 'whi-black-label',
          name: 'Johnnie Walker Black Label',
          description: 'Blended Scotch de 12 años con ligero toque ahumado',
          price: 8.0,
          keywords: ['johnnie black label', 'black label'],
          tags: ['con-alcohol'],
        },
        {
          id: 'whi-macallan',
          name: 'Macallan 12 años',
          description: 'Single Malt escocés elegante y equilibrado',
          price: 12.0,
          featured: true,
          badge: { label: 'Single Malt', tone: 'amber' },
          tags: ['con-alcohol'],
        },
      ],
    },
    {
      id: 'vodka',
      name: 'Vodka',
      shortName: 'Vodka',
      icon: '🧊',
      subtitle: 'Estándar y ultra-premium',
      accent: 'blue',
      items: [
        {
          id: 'vod-absolut',
          name: 'Absolut',
          description: 'Vodka sueco clásico en copa con refresco',
          price: 6.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'vod-smirnoff',
          name: 'Smirnoff',
          description: 'Vodka clásico en copa con refresco',
          price: 6.0,
          tags: ['con-alcohol'],
        },
        {
          id: 'vod-ciroc',
          name: 'Ciroc',
          description: 'Vodka ultra-premium destilado de uva',
          price: 7.5,
          tags: ['con-alcohol'],
        },
        {
          id: 'vod-belvedere',
          name: 'Belvedere',
          description: 'Vodka polaco de centeno ultra-premium',
          price: 8.5,
          tags: ['con-alcohol'],
        },
        {
          id: 'vod-grey-goose',
          name: 'Grey Goose',
          description: 'Vodka francés de trigo, limpio y sedoso',
          price: 8.5,
          tags: ['con-alcohol'],
        },
      ],
    },
    {
      id: 'licores',
      name: 'Licores',
      shortName: 'Licores',
      icon: '🥂',
      subtitle: 'Chupitos y copas de sobremesa',
      accent: 'amber',
      items: [
        {
          id: 'lic-chupito-2',
          name: 'Chupitos dulces',
          description: 'A elegir en barra:',
          pills: ['Tequila de fresa', 'Vodka caramelo', 'Ron miel'],
          price: 2.0,
          keywords: ['chupito', 'vodca caramelo', 'shots'],
          tags: ['con-alcohol'],
        },
        {
          id: 'lic-chupito-250',
          name: 'Chupitos especiales',
          description: 'A elegir en barra:',
          pills: ['Jägermeister', 'Jose Cuervo', 'Anís'],
          price: 2.5,
          keywords: ['chupito', 'jagger', 'jagermeister', 'jaggermeister', 'tequila', 'anis', 'shots'],
          tags: ['con-alcohol'],
        },
        {
          id: 'lic-copa-5',
          name: 'Copa de licor',
          description: 'Copa sola o con hielo a elegir:',
          pills: ['Pacharán', 'Ron miel', 'Baileys', 'Martini', 'Jägermeister'],
          price: 5.0,
          keywords: ['jagger', 'jagermeister'],
          tags: ['con-alcohol'],
        },
        {
          id: 'lic-baines',
          name: 'Pacharán Baines',
          description: 'Pacharán navarro de selección especial',
          price: 6.5,
          tags: ['con-alcohol'],
        },
      ],
    },
    {
      id: 'botellas',
      name: 'Botellas',
      shortName: 'Botellas',
      icon: '🍾',
      subtitle: 'Packs para mesa, terraza y celebraciones',
      sectionBadge: { label: 'Packs VIP', tone: 'amber' },
      accent: 'amber',
      items: [
        {
          id: 'bot-pack-60',
          name: 'Pack Botella + Shisha + Champán',
          description: 'Con una botella a elegir entre:',
          pills: ['Brugal', 'Larios', 'Larios 12', 'Larios Rosé', 'Dyc 8'],
          price: 60.0,
          featured: true,
          badge: { label: 'Pack Estrella', tone: 'amber' },
          keywords: ['cachimba', 'cava', 'mesa', 'vip', 'dic 8', 'dic'],
          tags: ['con-alcohol', 'packs-botellas'],
        },
        {
          id: 'bot-no-premium',
          name: 'Botella marcas no premium',
          description: 'Servicio de botella en mesa:',
          pills: ['Barceló', 'Red Label', 'Seagrams', 'etc.'],
          price: 70.0,
          keywords: ['resto marcas no premium', 'botella', 'pack'],
          tags: ['con-alcohol', 'packs-botellas'],
        },
        {
          id: 'bot-premium',
          name: 'Botella marcas premium',
          description: 'Consulta marcas disponibles y servicio en mesa',
          priceText: 'Preguntar',
          keywords: ['marcas premium', 'botella', 'pack', 'vip'],
          tags: ['con-alcohol', 'packs-botellas'],
        },
      ],
    },
    {
      id: 'vinos',
      name: 'Vinos',
      shortName: 'Vinos',
      icon: '🍷',
      subtitle: 'Por copas y botellas',
      accent: 'amber',
      items: [
        {
          id: 'vino-ribera',
          name: 'Ribera del Duero',
          description: 'Copa de vino tinto D.O. Ribera del Duero',
          price: 3.0,
          keywords: ['rivera del duero', 'tinto'],
          tags: ['con-alcohol', 'sin-gluten'],
        },
        {
          id: 'vino-rueda',
          name: 'Blanco Rueda',
          description: 'Copa de vino blanco D.O. Rueda',
          price: 3.0,
          keywords: ['verdejo'],
          tags: ['con-alcohol', 'sin-gluten'],
        },
        {
          id: 'vino-semidulce',
          name: 'Blanco Semidulce',
          description: 'Copa de vino blanco fresco y ligeramente dulce',
          price: 3.0,
          tags: ['con-alcohol', 'sin-gluten'],
        },
        {
          id: 'vino-frizzante',
          name: 'Frizzante botella',
          description: 'Botella espumosa fresca y afrutada',
          price: 12.0,
          badge: { label: 'Botella', tone: 'amber' },
          tags: ['con-alcohol', 'sin-gluten', 'packs-botellas'],
        },
        {
          id: 'vino-botella',
          name: 'Pide tu botella de vino',
          description: 'Consulta nuestras referencias disponibles en barra',
          price: 12.0,
          badge: { label: 'Botella', tone: 'amber' },
          tags: ['con-alcohol', 'sin-gluten', 'packs-botellas'],
        },
      ],
    },
    {
      id: 'shishas',
      name: 'Shishas',
      shortName: 'Shishas',
      icon: '💨',
      subtitle: 'Carta de sabores para mesa y terraza · +18',
      sectionBadge: { label: 'Especialidad · +18', tone: 'blue' },
      accent: 'blue',
      compactGrid: true,
      items: [
        {
          id: 'shisha-bloody-punch',
          name: 'Bloody Punch',
          description: 'Pomelo Naranja',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-miss-joosy',
          name: 'Miss Joosy',
          description: 'Frambuesa Fresa',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-ice-kaztuz',
          name: 'Ice Kaztuz',
          description: 'Cactus',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah', 'kaktuz'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-big-boy',
          name: 'Big Boy',
          description: 'Sandía Menta',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-casper',
          name: 'Casper',
          description: 'Limón',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-eskino-lemon',
          name: 'Eskino Lemon',
          description: '(Revoshi) Limón',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah', 'eskimo lemon', 'revoshi'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-black-nana',
          name: 'Black Nana',
          description: 'Uva',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-oasis',
          name: 'Oasis',
          description: 'Piña Pomelo Mango',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-carnival',
          name: 'Carnival',
          description: 'Mezcla de Frutas Exóticas',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-tokyo',
          name: 'Tokyo',
          description: 'Melocotón Lima Hielo',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-disco',
          name: 'Disco',
          description: 'Melocotón',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-bonnie-n-clyde',
          name: "Bonnie'n Clyde",
          description: 'Manzana Helada',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah', 'bonnie and clyde'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-unknown',
          name: 'Unknown',
          description: 'Higos con Lima',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-africa-queen',
          name: 'África Queen',
          description: 'Mix de Frutas',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah', 'african queen'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-purple-krush',
          name: 'Purple Krush',
          description: 'Refresco de Uva',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-cucumberita',
          name: 'Cucumberita',
          description: 'Cóctel Margarita Pepino',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-subzero',
          name: 'Subzero',
          description: 'Menta Floral',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
        {
          id: 'shisha-squeeze-yellow',
          name: 'Squeeze Yellow',
          description: 'Limonada Menta',
          priceText: 'Preguntar',
          keywords: ['shisha', 'cachimba', 'hookah'],
          tags: ['shisha'],
        },
      ],
    },
  ];

  /* ========================================================================
     2. STATE & DYNAMIC CATALOG INDEXING
     ======================================================================== */
  const itemLookup = new Map();
  const categoryByItemId = new Map();

  const state = {
    categories: FALLBACK_MENU_CATEGORIES,
    dataSource: 'local-fallback', // 'local-fallback' | 'google-apps-script' | 'google-sheets'
    lastSyncError: null,
    lastSyncAt: null,
    lastSyncMeta: null,
    isLoading: false,
    query: '',
    filter: 'all', // 'all' | 'sin-alcohol' | 'sin-gluten' | 'packs-botellas'
    activeCategoryId: FALLBACK_MENU_CATEGORIES[0].id,
    scrollLockUntil: 0,
  };

  // Exclude removed dessert categories/items (case- and accent-insensitive) even if present in remote CSV
  const EXCLUDED_MENU_PATTERN = /\b(?:gofres?|crepes?)\b/;

  function isExcludedText(text) {
    return EXCLUDED_MENU_PATTERN.test(normalizeText(text));
  }

  function sanitizeCategories(categories) {
    if (!Array.isArray(categories)) return [];
    return categories
      .filter((cat) => !isExcludedText(`${cat.id || ''} ${cat.name || ''}`))
      .map((cat) => ({
        ...cat,
        items: (cat.items || []).filter(
          (item) => !isExcludedText(`${item.id || ''} ${item.name || ''} ${item.description || ''}`)
        ),
      }))
      .filter((cat) => cat.items.length > 0);
  }

  function rebuildCatalogIndex(categories) {
    itemLookup.clear();
    categoryByItemId.clear();

    const cleaned = sanitizeCategories(categories);
    const usedFallback = cleaned.length === 0;
    const safeCategories = usedFallback ? sanitizeCategories(FALLBACK_MENU_CATEGORIES) : cleaned;

    state.categories = safeCategories;
    safeCategories.forEach((cat) => {
      cat.items.forEach((item) => {
        itemLookup.set(item.id, item);
        categoryByItemId.set(item.id, cat);
      });
    });

    if (safeCategories.length > 0 && !safeCategories.some((c) => c.id === state.activeCategoryId)) {
      state.activeCategoryId = safeCategories[0].id;
    }

    return {
      usedFallback,
      categoryCount: safeCategories.length,
      itemCount: itemLookup.size,
    };
  }

  rebuildCatalogIndex(FALLBACK_MENU_CATEGORIES);

  /* ========================================================================
     2B. GOOGLE SHEETS CSV PARSER & REMOTE SYNC
     ======================================================================== */
  const KNOWN_SHORT_NAMES = {
    'smoothies-sin-alcohol': 'Smoothies 0,0%',
    'smoothies-con-alcohol': 'Smoothies +18',
    'ginebras-premium': 'Gin Premium',
  };

  function slugify(str) {
    return normalizeText(str)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'categoria';
  }

  function detectCsvDelimiter(text) {
    const lines = String(text || '').split(/\r?\n/);
    const firstLine = lines.find((line) => line.trim() !== '') || '';
    let inQuotes = false;
    let commas = 0;
    let semicolons = 0;

    for (let i = 0; i < firstLine.length; i++) {
      const ch = firstLine[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (!inQuotes) {
        if (ch === ',') commas++;
        else if (ch === ';') semicolons++;
      }
    }

    return commas === 0 && semicolons > 0 ? ';' : ',';
  }

  /**
   * Lightweight RFC-4180 compliant CSV parser.
   * Handles UTF-8 BOM, quoted fields, escaped quotes (""), multiline cells and CRLF/LF.
   */
  function parseCsv(csvText) {
    const cleanText = String(csvText || '').replace(/^\uFEFF/, '');
    if (!cleanText.trim()) return [];

    const delimiter = detectCsvDelimiter(cleanText);
    const matrix = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < cleanText.length; i++) {
      const ch = cleanText[i];

      if (inQuotes) {
        if (ch === '"') {
          if (cleanText[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(field);
        field = '';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && cleanText[i + 1] === '\n') {
          i++;
        }
        row.push(field);
        if (row.some((cell) => cell.trim() !== '')) {
          matrix.push(row);
        }
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }

    // Flush final field/row
    row.push(field);
    if (row.some((cell) => cell.trim() !== '')) {
      matrix.push(row);
    }

    if (matrix.length < 2) return [];

    const headers = matrix[0].map((h) =>
      normalizeText(h)
        .trim()
        .replace(/[\s-]+/g, '_')
    );

    const records = [];
    for (let r = 1; r < matrix.length; r++) {
      const values = matrix[r];
      const obj = {};
      for (let c = 0; c < headers.length; c++) {
        const key = headers[c];
        if (!key) continue;
        obj[key] = values[c] !== undefined ? values[c].trim() : '';
      }
      records.push(obj);
    }

    return records;
  }

  function isRowAvailable(rawValue) {
    const val = String(rawValue == null ? '' : rawValue).trim().toUpperCase();
    if (!val) return true;
    return val !== 'NO' && val !== 'FALSE' && val !== 'FALSO' && val !== '0';
  }

  function parseSheetPrice(rawPrice) {
    const trimmed = rawPrice == null ? '' : String(rawPrice).trim();
    if (!trimmed) {
      return { priceText: 'Preguntar' };
    }

    const hasPlusPrefix = /^\+/.test(trimmed);
    const numericCandidate = trimmed
      .replace(/^\+/, '')
      .replace(/^(?:€|eur)\s*/iu, '')
      .replace(/\s*(?:€|eur)\s*$/iu, '')
      .trim()
      .replace(',', '.');

    if (/^-?\d+(\.\d+)?$/.test(numericCandidate)) {
      const value = Number(numericCandidate);
      if (Number.isFinite(value) && value >= 0) {
        const rounded = Math.round(value * 100) / 100;
        return {
          price: rounded,
          pricePrefix: hasPlusPrefix ? '+' : undefined,
        };
      }
    }

    return { priceText: trimmed };
  }

  function parseSheetTags(rawEtiquetas, categoryId) {
    // Protect decimal comma inside "0,0%" before splitting tags by comma/semicolon/pipe
    const protectedStr = String(rawEtiquetas || '').replace(/(\d),(\d)/g, '$1.$2');
    const tokens = protectedStr
      .split(/[,;|]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const filterTags = new Set();
    const keywords = [];
    let badge = null;
    let badgePriority = 0; // 1 = contextual (Con alcohol), 2 = dietary/0,0%/Botella, 3 = specialty
    let featured = false;

    const setBadge = (nextBadge, priority) => {
      if (priority >= badgePriority) {
        badge = nextBadge;
        badgePriority = priority;
      }
    };

    for (const rawToken of tokens) {
      const norm = normalizeText(rawToken);

      if (norm === 'con-alcohol' || norm === 'con alcohol') {
        filterTags.add('con-alcohol');
        if (categoryId === 'cafes') {
          setBadge({ label: 'Con alcohol', tone: 'amber' }, 1);
        }
        continue;
      }

      if (
        norm === 'sin-alcohol' ||
        norm === 'sin alcohol' ||
        norm === '0.0%' ||
        norm === '0.0' ||
        norm === '0.0% sin alcohol'
      ) {
        filterTags.add('sin-alcohol');
        if (norm.includes('0.0') || categoryId === 'mojitos') {
          setBadge(
            {
              label: norm === '0.0% sin alcohol' ? '0,0% Sin Alcohol' : '0,0%',
              tone: 'cyan',
            },
            2
          );
        }
        continue;
      }

      if (
        norm === 'sin-gluten' ||
        norm === 'sin gluten' ||
        norm === 'gluten-free' ||
        norm === 'celiacos' ||
        norm === 'apto celiacos'
      ) {
        filterTags.add('sin-gluten');
        keywords.push('celiacos', 'gluten free');
        if (norm === 'sin gluten') {
          setBadge({ label: 'Sin Gluten', tone: 'emerald' }, 2);
        }
        continue;
      }

      if (
        norm === 'packs-botellas' ||
        norm === 'packs & botellas' ||
        norm === 'packs y botellas' ||
        norm === 'packs' ||
        norm === 'pack' ||
        norm === 'botellas' ||
        norm === 'botella' ||
        norm === 'vip'
      ) {
        filterTags.add('packs-botellas');
        if (norm === 'botella') {
          setBadge({ label: 'Botella', tone: 'amber' }, 2);
        }
        continue;
      }

      if (norm === 'destacado' || norm === 'featured' || norm === 'estrella') {
        featured = true;
        continue;
      }

      if (norm === 'shisha' || norm === 'cachimba' || norm === 'hookah') {
        filterTags.add('shisha');
        keywords.push('shisha', 'cachimba', 'hookah');
        continue;
      }

      if (
        norm === 'especialidad' ||
        norm === 'pack estrella' ||
        norm === 'reserva' ||
        norm === 'single malt' ||
        norm === 'novedad'
      ) {
        if (norm === 'especialidad' && categoryId === 'shishas') {
          filterTags.add('shisha');
          keywords.push('shisha', 'cachimba', 'hookah');
          continue;
        }
        if (norm === 'pack estrella') {
          filterTags.add('packs-botellas');
          featured = true;
        }
        setBadge({ label: rawToken, tone: 'amber' }, 3);
        continue;
      }

      // Preserve any other custom label as searchable keyword
      keywords.push(rawToken);
    }

    return {
      tags: Array.from(filterTags),
      keywords,
      badge,
      featured,
    };
  }

  /**
   * Transforms parsed CSV/JSON rows with columns:
   * categoria_id, categoria_nombre, categoria_icono, item_nombre,
   * item_precio, item_descripcion, item_etiquetas, disponible
   * Isolates per-row errors so one malformed row never discards valid items.
   */
  function buildCategoriesWithDiagnostics(rows) {
    if (!Array.isArray(rows) || rows.length === 0) {
      return { categories: [], skippedRows: 0 };
    }

    const categoryMap = new Map();
    const orderedCategories = [];
    let skippedRows = 0;

    rows.forEach((row, index) => {
      try {
        if (!row || typeof row !== 'object') {
          skippedRows++;
          return;
        }

        if (!isRowAvailable(row.disponible)) return;

        const itemName = String(row.item_nombre == null ? '' : row.item_nombre).trim();
        if (!itemName) return;

        const rawCatName = String(row.categoria_nombre == null ? '' : row.categoria_nombre).trim();
        const rawCatId = String(row.categoria_id == null ? '' : row.categoria_id).trim();
        const description = String(row.item_descripcion == null ? '' : row.item_descripcion).trim();

        if (isExcludedText(`${rawCatId} ${rawCatName} ${itemName} ${description}`)) return;

        const catId = slugify(rawCatId || rawCatName || 'carta');
        const catName = rawCatName || rawCatId || 'Carta';
        const catIcon = String(row.categoria_icono == null ? '' : row.categoria_icono).trim();

        let category = categoryMap.get(catId);
        if (!category) {
          category = {
            id: catId,
            name: catName,
            shortName: KNOWN_SHORT_NAMES[catId] || catName,
            icon: catIcon,
            subtitle: '',
            accent:
              catId === 'smoothies-sin-alcohol' ||
              catId === 'refrescos' ||
              catId === 'vodka' ||
              catId === 'shishas'
                ? 'blue'
                : 'amber',
            compactGrid: catId === 'smoothies-con-alcohol' || catId === 'shishas',
            items: [],
          };
          categoryMap.set(catId, category);
          orderedCategories.push(category);
        } else if (!category.icon && catIcon) {
          category.icon = catIcon;
        }

        const priceInfo = parseSheetPrice(row.item_precio);
        const tagInfo = parseSheetTags(row.item_etiquetas, catId);

        const item = {
          id: `gs-${catId}-${index + 1}-${slugify(itemName).slice(0, 24)}`,
          name: itemName,
          description: description || undefined,
          price: priceInfo.price,
          priceText: priceInfo.priceText,
          pricePrefix: priceInfo.pricePrefix,
          badge: tagInfo.badge || undefined,
          featured: tagInfo.featured,
          keywords: tagInfo.keywords.length > 0 ? tagInfo.keywords : undefined,
          tags: tagInfo.tags,
        };

        category.items.push(item);
      } catch (rowError) {
        skippedRows++;
        console.warn(`[La Despistá] Fila remota #${index + 2} omitida por formato inválido:`, rowError);
      }
    });

    // Infer clean dynamic section badges when appropriate
    orderedCategories.forEach((cat) => {
      if (cat.id === 'botellas') {
        cat.sectionBadge = { label: 'Packs VIP', tone: 'amber' };
      } else if (cat.id === 'shishas') {
        cat.sectionBadge = { label: 'Especialidad · +18', tone: 'blue' };
      } else if (cat.id === 'smoothies-sin-alcohol' || cat.id === 'smoothies-con-alcohol') {
        cat.sectionBadge = {
          label: '',
          tone: cat.id === 'smoothies-sin-alcohol' ? 'blue' : 'amber',
        };
      }
    });

    return {
      categories: orderedCategories.filter((cat) => cat.items.length > 0),
      skippedRows,
    };
  }

  function buildCategoriesFromCsvRows(rows) {
    return buildCategoriesWithDiagnostics(rows).categories;
  }

  function isAppsScriptUrl(url) {
    return /script\.google\.com\/macros\/s\/.+\/exec/i.test(String(url || ''));
  }

  function normalizeRecordKeys(rawObj) {
    const normalized = {};
    if (!rawObj || typeof rawObj !== 'object') return normalized;
    Object.keys(rawObj).forEach((key) => {
      const cleanKey = normalizeText(key)
        .trim()
        .replace(/[\s-]+/g, '_');
      if (!cleanKey) return;
      const value = rawObj[key];
      normalized[cleanKey] = value == null ? '' : String(value).trim();
    });
    return normalized;
  }

  function parseJsonRows(jsonText) {
    const parsed = JSON.parse(jsonText);
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && Array.isArray(parsed.rows)
        ? parsed.rows
        : parsed && Array.isArray(parsed.data)
          ? parsed.data
          : parsed && Array.isArray(parsed.items)
            ? parsed.items
            : null;

    if (!Array.isArray(list) || list.length === 0) return [];

    // Support 2D matrix (header row + data rows)
    if (Array.isArray(list[0])) {
      if (list.length < 2) return [];
      const headers = list[0].map((h) =>
        normalizeText(h)
          .trim()
          .replace(/[\s-]+/g, '_')
      );
      const records = [];
      for (let r = 1; r < list.length; r++) {
        const rowValues = Array.isArray(list[r]) ? list[r] : [];
        const obj = {};
        for (let c = 0; c < headers.length; c++) {
          const key = headers[c];
          if (!key) continue;
          obj[key] = rowValues[c] == null ? '' : String(rowValues[c]).trim();
        }
        records.push(obj);
      }
      return records;
    }

    // Support array of row objects matching the 8-column schema
    return list
      .filter((entry) => entry && typeof entry === 'object' && !Array.isArray(entry))
      .map(normalizeRecordKeys);
  }

  function parseRemotePayload(rawText, contentType) {
    const trimmed = String(rawText || '').replace(/^\uFEFF/, '').trim();
    if (!trimmed) return [];

    const lowerType = String(contentType || '').toLowerCase();
    if (lowerType.includes('text/html') || /^<!doctype\s+html\b|^<html\b/i.test(trimmed)) {
      throw new Error(
        'La fuente remota devolvió HTML en lugar de datos (revisa el despliegue de Apps Script)'
      );
    }

    const looksLikeJson =
      lowerType.includes('application/json') ||
      lowerType.includes('+json') ||
      trimmed.startsWith('[') ||
      trimmed.startsWith('{');

    if (looksLikeJson) {
      try {
        return parseJsonRows(trimmed);
      } catch (jsonErr) {
        if (lowerType.includes('json')) {
          throw new Error(`JSON inválido recibido desde la fuente remota: ${jsonErr.message}`);
        }
      }
    }

    return parseCsv(trimmed);
  }

  function resolveRemoteDataUrl() {
    try {
      const params = new URLSearchParams(window.location ? window.location.search : '');
      const overrideUrl = (params.get('sheet') || '').trim();
      if (/^https?:\/\//i.test(overrideUrl)) {
        return overrideUrl;
      }
    } catch (_err) {
      // Ignore malformed query strings
    }

    const webAppUrl = String(DATA_SOURCE_CONFIG.sheetWebAppUrl || SHEET_WEBAPP_URL || '').trim();
    if (/^https?:\/\//i.test(webAppUrl)) {
      return webAppUrl;
    }

    const legacyCsvUrl = String(DATA_SOURCE_CONFIG.googleSheetsCsvUrl || '').trim();
    if (/^https?:\/\//i.test(legacyCsvUrl)) {
      return legacyCsvUrl;
    }

    return '';
  }

  function buildFetchUrl(baseUrl) {
    if (!DATA_SOURCE_CONFIG.bypassCache) return baseUrl;
    const cacheBuster = String(Date.now());
    try {
      const url = new URL(baseUrl);
      url.searchParams.set('_', cacheBuster);
      return url.toString();
    } catch (_err) {
      const separator = baseUrl.includes('?') ? '&' : '?';
      return `${baseUrl}${separator}_=${cacheBuster}`;
    }
  }

  let activeLoadRequestId = 0;
  let activeAbortController = null;

  function setLoadingState(loading) {
    state.isLoading = Boolean(loading);
    if (els.menuLoadingState) {
      els.menuLoadingState.classList.toggle('hidden', !state.isLoading);
    }
    if (state.isLoading) {
      els.menuContainer.classList.add('hidden');
      els.emptyState.classList.add('hidden');
      els.statusBar.classList.add('hidden');
      els.glutenNotice.classList.add('hidden');
    } else {
      els.menuContainer.classList.remove('hidden');
    }
  }

  async function loadCatalogData() {
    if (activeAbortController) {
      try {
        activeAbortController.abort();
      } catch (_abortErr) {
        // Ignore abort errors from superseded requests
      }
      activeAbortController = null;
    }

    const requestId = ++activeLoadRequestId;
    const remoteUrl = resolveRemoteDataUrl();
    if (!remoteUrl) {
      state.dataSource = 'local-fallback';
      state.lastSyncError = 'No hay URL remota configurada';
      state.lastSyncAt = new Date().toISOString();
      state.lastSyncMeta = { url: '', reason: 'empty-url' };
      rebuildCatalogIndex(FALLBACK_MENU_CATEGORIES);
      setLoadingState(false);
      renderMenu();
      syncStickyOffset();
      handleScroll();
      return;
    }

    setLoadingState(true);

    let timeoutId = null;
    let didTimeout = false;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    activeAbortController = controller;

    const fetchUrl = buildFetchUrl(remoteUrl);
    const syncMeta = {
      url: remoteUrl,
      fetchUrl,
      httpStatus: null,
      contentType: '',
      responseLength: 0,
      rawRowCount: 0,
      skippedRows: 0,
      categoryCount: 0,
      itemCount: 0,
    };

    try {
      if (controller && DATA_SOURCE_CONFIG.fetchTimeoutMs > 0) {
        timeoutId = setTimeout(() => {
          didTimeout = true;
          controller.abort();
        }, DATA_SOURCE_CONFIG.fetchTimeoutMs);
      }

      const response = await fetch(fetchUrl, {
        method: 'GET',
        cache: 'no-store',
        redirect: 'follow',
        signal: controller ? controller.signal : undefined,
      });

      syncMeta.httpStatus = response.status;
      syncMeta.contentType = response.headers ? response.headers.get('content-type') || '' : '';

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} al cargar la carta remota`);
      }

      const rawText = await response.text();
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }

      syncMeta.responseLength = rawText.length;

      const rows = parseRemotePayload(rawText, syncMeta.contentType);
      syncMeta.rawRowCount = rows.length;

      if (rows.length === 0) {
        const nonEmptyLineCount = rawText
          .split(/\r?\n/)
          .filter((line) => line.trim() !== '').length;
        throw new Error(
          nonEmptyLineCount === 1
            ? 'La fuente remota devolvió solo la cabecera y 0 filas de datos'
            : `La fuente remota no devolvió filas válidas (${nonEmptyLineCount} líneas recibidas)`
        );
      }

      const { categories: builtCategories, skippedRows } = buildCategoriesWithDiagnostics(rows);
      syncMeta.skippedRows = skippedRows;

      const sanitizedRemote = sanitizeCategories(builtCategories);
      if (sanitizedRemote.length === 0) {
        throw new Error(
          `La fuente remota devolvió ${rows.length} filas pero 0 productos disponibles válidos`
        );
      }

      if (requestId !== activeLoadRequestId) return;

      const indexStats = rebuildCatalogIndex(sanitizedRemote);
      if (indexStats.usedFallback) {
        throw new Error('No se pudo indexar el catálogo remoto; se mantiene el respaldo local');
      }

      syncMeta.categoryCount = indexStats.categoryCount;
      syncMeta.itemCount = indexStats.itemCount;

      state.dataSource = isAppsScriptUrl(remoteUrl) ? 'google-apps-script' : 'google-sheets';
      state.lastSyncError = null;
      state.lastSyncAt = new Date().toISOString();
      state.lastSyncMeta = syncMeta;
    } catch (error) {
      if (requestId !== activeLoadRequestId) return;
      const errorMessage = didTimeout
        ? `Timeout tras ${DATA_SOURCE_CONFIG.fetchTimeoutMs} ms al sincronizar la carta remota`
        : error && typeof error.message === 'string' && error.message.trim()
          ? error.message.trim()
          : String(error);

      state.lastSyncError = errorMessage;
      state.lastSyncAt = new Date().toISOString();
      state.lastSyncMeta = {
        ...syncMeta,
        errorName: error && error.name ? error.name : 'Error',
        errorMessage,
      };

      console.warn(
        '[La Despistá] Fallo al sincronizar la carta remota, usando carta local de respaldo:',
        errorMessage,
        error
      );
      state.dataSource = 'local-fallback';
      rebuildCatalogIndex(FALLBACK_MENU_CATEGORIES);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      if (activeAbortController === controller) {
        activeAbortController = null;
      }
      if (requestId !== activeLoadRequestId) return;
      setLoadingState(false);
      renderMenu();
      syncStickyOffset();
      handleScroll();
    }
  }

  function exportFallbackAsCsv() {
    const header = [
      'categoria_id',
      'categoria_nombre',
      'categoria_icono',
      'item_nombre',
      'item_precio',
      'item_descripcion',
      'item_etiquetas',
      'disponible',
    ];

    const escapeCsvCell = (value) => {
      const str = String(value == null ? '' : value);
      if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const lines = [header.join(',')];
    FALLBACK_MENU_CATEGORIES.forEach((cat) => {
      cat.items.forEach((item) => {
        const descParts = [];
        if (item.description) descParts.push(item.description);
        if (Array.isArray(item.pills) && item.pills.length > 0) {
          descParts.push(item.pills.join(', '));
        }

        const etiquetas = [];
        const seenEtiquetas = new Set();
        const pushTag = (label) => {
          const key = normalizeText(label).replace(/[\s-]+/g, '-');
          if (!label || seenEtiquetas.has(key)) return;
          seenEtiquetas.add(key);
          etiquetas.push(label);
        };

        (item.tags || []).forEach((tag) => {
          if (tag === 'con-alcohol') {
            pushTag('Con alcohol');
          } else if (tag === 'shisha') {
            pushTag('Especialidad');
          } else if (tag === 'sin-gluten' && item.badge && normalizeText(item.badge.label) === 'sin gluten') {
            pushTag('Sin Gluten');
          } else {
            pushTag(tag);
          }
        });

        if (item.featured) pushTag('destacado');
        if (item.badge) pushTag(item.badge.label);

        const priceStr = formatItemPrice(item).replace(/\s*€$/, '');

        lines.push(
          [
            cat.id,
            cat.name,
            cat.icon || '',
            item.name,
            priceStr,
            descParts.join(' '),
            etiquetas.join(', '),
            'SI',
          ]
            .map(escapeCsvCell)
            .join(',')
        );
      });
    });

    return lines.join('\n');
  }

  /* ========================================================================
     3. FORMATTERS & TEXT HELPERS
     ======================================================================== */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeText(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  /**
   * Highlights accent-insensitive occurrences of every search term inside `text` safely.
   */
  function highlightMatch(text, rawQuery) {
    const terms = normalizeText(rawQuery)
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (terms.length === 0) return escapeHtml(text);

    // Build normalized string with index map back to original UTF-16 code units
    const origChars = Array.from(String(text));
    const normChars = [];
    const indexMap = [];

    let origPos = 0;
    for (let i = 0; i < origChars.length; i++) {
      const ch = origChars[i];
      const norm = ch
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      for (let j = 0; j < norm.length; j++) {
        normChars.push(norm[j]);
        indexMap.push({ start: origPos, end: origPos + ch.length });
      }
      origPos += ch.length;
    }

    const normStr = normChars.join('');
    const rawRanges = [];

    for (const term of terms) {
      let searchFrom = 0;
      while (searchFrom < normStr.length) {
        const idx = normStr.indexOf(term, searchFrom);
        if (idx === -1) break;
        const origStart = indexMap[idx].start;
        const origEnd = indexMap[idx + term.length - 1].end;
        rawRanges.push([origStart, origEnd]);
        searchFrom = idx + term.length;
      }
    }

    if (rawRanges.length === 0) return escapeHtml(text);

    // Sort and merge overlapping ranges
    rawRanges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const merged = [rawRanges[0]];
    for (let i = 1; i < rawRanges.length; i++) {
      const prev = merged[merged.length - 1];
      const curr = rawRanges[i];
      if (curr[0] <= prev[1]) {
        prev[1] = Math.max(prev[1], curr[1]);
      } else {
        merged.push(curr);
      }
    }

    let out = '';
    let cursor = 0;
    const rawStr = String(text);
    for (const [start, end] of merged) {
      if (start > cursor) {
        out += escapeHtml(rawStr.slice(cursor, start));
      }
      out += `<mark class="search-mark">${escapeHtml(rawStr.slice(start, end))}</mark>`;
      cursor = end;
    }
    if (cursor < rawStr.length) {
      out += escapeHtml(rawStr.slice(cursor));
    }
    return out;
  }

  function formatEuroNumber(num) {
    return `${num.toFixed(2).replace('.', ',')} €`;
  }

  function formatItemPrice(item) {
    if (typeof item.priceText === 'string' && item.priceText.trim() !== '') {
      return item.priceText.trim();
    }
    if (typeof item.price !== 'number' || !Number.isFinite(item.price)) {
      return 'Preguntar';
    }
    const prefix = item.pricePrefix || '';
    return `${prefix}${formatEuroNumber(item.price)}`;
  }

  /* ========================================================================
     4. FILTERING & SEARCH LOGIC
     ======================================================================== */
  function itemMatchesFilter(item, filterKey) {
    if (filterKey === 'all') return true;
    return Array.isArray(item.tags) && item.tags.includes(filterKey);
  }

  function itemMatchesQuery(item, category, normalizedQuery) {
    if (!normalizedQuery) return true;
    const haystack = normalizeText(
      [
        item.name,
        item.description || '',
        ...(item.pills || []),
        ...(item.keywords || []),
        category.name,
        category.shortName,
      ].join(' ')
    );
    // Support multi-word queries ("gin floral", "sin alcohol", "pina coco")
    const terms = normalizedQuery.split(/\s+/).filter(Boolean);
    return terms.every((term) => haystack.includes(term));
  }

  function getFilteredCategories() {
    const normQuery = normalizeText(state.query).trim();
    const result = [];

    for (const cat of state.categories) {
      const matchingItems = cat.items.filter(
        (item) => itemMatchesFilter(item, state.filter) && itemMatchesQuery(item, cat, normQuery)
      );
      if (matchingItems.length > 0) {
        result.push({
          ...cat,
          items: matchingItems,
        });
      }
    }

    return result;
  }

  /* ========================================================================
     5. DOM REFERENCES
     ======================================================================== */
  const els = {
    stickyControls: document.getElementById('stickyControls'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    quickFilters: document.getElementById('quickFilters'),
    categoryNav: document.getElementById('categoryNav'),
    statusBar: document.getElementById('statusBar'),
    statusText: document.getElementById('statusText'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    glutenNotice: document.getElementById('glutenNotice'),
    menuLoadingState: document.getElementById('menuLoadingState'),
    menuContainer: document.getElementById('menuContainer'),
    emptyState: document.getElementById('emptyState'),
    emptyStateHint: document.getElementById('emptyStateHint'),
    emptyResetBtn: document.getElementById('emptyResetBtn'),
    backToTopBtn: document.getElementById('backToTopBtn'),
  };

  /* ========================================================================
     6. RENDERING
     ======================================================================== */
  function badgeClasses(tone) {
    if (tone === 'blue' || tone === 'cyan') {
      return 'bg-brand-cyan/10 text-cyan-200/90 border-brand-cyan/25';
    }
    if (tone === 'emerald') {
      return 'bg-emerald-500/12 text-emerald-300/95 border-emerald-400/25';
    }
    return 'bg-brand-yellow/12 text-amber-200/95 border-brand-yellow/25';
  }

  function renderCategoryNav(visibleCategories) {
    if (visibleCategories.length === 0) {
      els.categoryNav.innerHTML = '';
      return;
    }

    // Ensure activeCategoryId stays valid
    const stillExists = visibleCategories.some((c) => c.id === state.activeCategoryId);
    if (!stillExists) {
      state.activeCategoryId = visibleCategories[0].id;
    }

    els.categoryNav.innerHTML = visibleCategories
      .map((cat) => {
        const isActive = cat.id === state.activeCategoryId;
        const iconPrefix = cat.icon ? `<span class="mr-1 opacity-90" aria-hidden="true">${escapeHtml(cat.icon)}</span>` : '';
        return `
          <button
            type="button"
            data-cat-id="${cat.id}"
            aria-current="${isActive ? 'true' : 'false'}"
            class="cat-pill ${isActive ? 'cat-pill-active' : ''} shrink-0 min-h-[34px] px-3.5 py-1 rounded-full font-display text-xs font-medium tracking-wide whitespace-nowrap"
          >
            ${iconPrefix}${escapeHtml(cat.shortName)}
          </button>
        `;
      })
      .join('');
  }

  function renderItemCard(item, compactMode) {
    const query = state.query;
    const displayPrice = formatItemPrice(item);
    const isTextPrice = typeof item.priceText === 'string' && item.priceText.trim() !== '';

    const badgeHtml = item.badge
      ? `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide border ${badgeClasses(item.badge.tone)}">${escapeHtml(item.badge.label)}</span>`
      : '';

    const descHtml = item.description
      ? `<p class="text-[12.5px] text-slate-300/80 leading-relaxed mt-1.5">${highlightMatch(item.description, query)}</p>`
      : '';

    const pillsHtml =
      Array.isArray(item.pills) && item.pills.length > 0
        ? `<div class="flex flex-wrap gap-1.5 mt-3">
            ${item.pills
              .map(
                (pill) =>
                  `<span class="inline-flex items-center px-2.5 py-1 rounded-lg bg-night-950/75 border border-white/[0.08] text-[11px] font-medium text-slate-200/95">${highlightMatch(pill, query)}</span>`
              )
              .join('')}
          </div>`
        : '';

    const priceHtml = isTextPrice
      ? `<span class="price-pill price-consult shrink-0 inline-flex items-center font-sans leading-none mt-0.5">${escapeHtml(displayPrice)}</span>`
      : `<span class="price-pill price-numeric shrink-0 inline-flex items-center font-display font-bold text-[15px] sm:text-base leading-none pt-0.5">${escapeHtml(displayPrice)}</span>`;

    const cardPadding = compactMode ? 'px-4 py-3.5' : 'px-4 py-3.5 sm:px-5 sm:py-4';
    const featuredClass = item.featured ? 'menu-card-featured' : '';

    return `
      <article
        data-item-id="${item.id}"
        class="menu-card ${featuredClass} rounded-2xl ${cardPadding}"
      >
        <div class="flex items-start justify-between gap-3.5">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <h3 class="text-[15px] sm:text-[15.5px] font-semibold text-slate-50 leading-snug">
                ${highlightMatch(item.name, query)}
              </h3>
              ${badgeHtml}
            </div>
            ${descHtml}
          </div>

          ${priceHtml}
        </div>
        ${pillsHtml}
      </article>
    `;
  }

  function getDynamicSectionBadge(cat) {
    if (!cat.sectionBadge) return null;

    if (cat.id === 'smoothies-sin-alcohol' || cat.id === 'smoothies-con-alcohol') {
      const prices = cat.items.filter((it) => typeof it.price === 'number');
      if (prices.length === cat.items.length && prices.length > 0) {
        const unique = new Set(prices.map((p) => p.price));
        if (unique.size === 1) {
          const single = prices[0];
          return {
            label: `Todos ${formatEuroNumber(single.price)}`,
            tone: cat.sectionBadge.tone,
          };
        }
        const minPrice = Math.min(...prices.map((p) => p.price));
        return {
          label: `Desde ${formatEuroNumber(minPrice)}`,
          tone: cat.sectionBadge.tone,
        };
      }
    }

    if (cat.id === 'ginebras' && cat.items.length === 1) {
      return {
        label: formatItemPrice(cat.items[0]),
        tone: cat.sectionBadge.tone,
      };
    }

    return cat.sectionBadge.label ? cat.sectionBadge : null;
  }

  function renderMenu() {
    if (state.isLoading) return;
    const visibleCategories = getFilteredCategories();
    const totalItems = visibleCategories.reduce((sum, cat) => sum + cat.items.length, 0);
    const hasQuery = state.query.trim().length > 0;
    const hasFilter = state.filter !== 'all';

    // Update category navigation strip
    renderCategoryNav(visibleCategories);

    // Update status strip
    if (hasQuery || hasFilter) {
      const filterNames = {
        all: 'Toda la carta',
        'sin-alcohol': '0,0% Sin Alcohol',
        'sin-gluten': 'Sin Gluten',
        'packs-botellas': 'Packs & Botellas',
      };
      const parts = [];
      if (hasFilter) parts.push(filterNames[state.filter]);
      if (hasQuery) parts.push(`«${state.query.trim()}»`);
      els.statusText.textContent = `${totalItems} ${totalItems === 1 ? 'opción' : 'opciones'} · ${parts.join(' + ')}`;
      els.statusBar.classList.remove('hidden');
    } else {
      els.statusBar.classList.add('hidden');
    }

    // Gluten notice visibility
    els.glutenNotice.classList.toggle('hidden', state.filter !== 'sin-gluten' || totalItems === 0);

    // Empty state vs sections
    if (totalItems === 0) {
      els.menuContainer.innerHTML = '';
      els.emptyState.classList.remove('hidden');
      els.emptyStateHint.textContent = hasQuery
        ? `No hay coincidencias para «${state.query.trim()}» con el filtro actual.`
        : 'No hay productos en este filtro.';
      return;
    }

    els.emptyState.classList.add('hidden');

    els.menuContainer.innerHTML = visibleCategories
      .map((cat) => {
        const accentBar =
          cat.accent === 'blue'
            ? 'from-brand-cyan to-cyan-500'
            : 'from-brand-cyan via-cyan-400 to-brand-yellow';
        const dynamicBadge = getDynamicSectionBadge(cat);
        const sectionBadgeHtml = dynamicBadge
          ? `<span class="shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${badgeClasses(dynamicBadge.tone)}">${escapeHtml(dynamicBadge.label)}</span>`
          : '';

        const gridClass = cat.compactGrid
          ? 'grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5'
          : 'space-y-3';

        const sectionIconHtml = cat.icon
          ? `<span class="text-lg sm:text-xl leading-none" aria-hidden="true">${escapeHtml(cat.icon)}</span>`
          : '';

        return `
          <section id="cat-${cat.id}" data-section-id="${cat.id}" class="menu-section">
            <div class="flex items-end justify-between gap-3 mb-3.5">
              <div class="min-w-0">
                <div class="flex items-center gap-2.5">
                  <span class="w-1 h-5 rounded-full bg-gradient-to-b ${accentBar} shrink-0 opacity-90" aria-hidden="true"></span>
                  ${sectionIconHtml}
                  <h2 class="font-display text-xl sm:text-[22px] font-bold text-white leading-none tracking-tight">
                    ${escapeHtml(cat.name)}
                  </h2>
                </div>
                ${cat.subtitle ? `<p class="text-xs text-slate-400 mt-1.5 pl-3.5">${escapeHtml(cat.subtitle)}</p>` : ''}
              </div>
              ${sectionBadgeHtml}
            </div>
            <div class="${gridClass}">
              ${cat.items.map((item) => renderItemCard(item, Boolean(cat.compactGrid))).join('')}
            </div>
          </section>
        `;
      })
      .join('');
  }

  /* ========================================================================
     7. CATEGORY SCROLLSPY & STICKY OFFSET SYNC
     ======================================================================== */
  function syncStickyOffset() {
    if (!els.stickyControls) return;
    const height = els.stickyControls.getBoundingClientRect().height;
    document.documentElement.style.setProperty('--sticky-offset', `${Math.ceil(height + 16)}px`);
  }

  function setActiveCategoryPill(catId, scrollPillIntoView) {
    if (!catId || state.activeCategoryId === catId) return;
    state.activeCategoryId = catId;

    const pills = els.categoryNav.querySelectorAll('[data-cat-id]');
    pills.forEach((btn) => {
      const isMatch = btn.dataset.catId === catId;
      btn.classList.toggle('cat-pill-active', isMatch);
      btn.setAttribute('aria-current', isMatch ? 'true' : 'false');
      if (isMatch && scrollPillIntoView) {
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });
  }

  let scrollTicking = false;
  function handleScroll() {
    if (scrollTicking) return;
    scrollTicking = true;

    window.requestAnimationFrame(() => {
      scrollTicking = false;

      // Toggle back-to-top button
      const showTop = window.scrollY > 420;
      els.backToTopBtn.classList.toggle('btn-visible', showTop);

      // Update active category via scroll position (unless locked by tap scroll)
      if (Date.now() < state.scrollLockUntil) return;

      const sections = els.menuContainer.querySelectorAll('.menu-section');
      if (sections.length === 0) return;

      const stickyHeight = els.stickyControls ? els.stickyControls.getBoundingClientRect().height : 160;
      const threshold = stickyHeight + 48;

      let currentId = sections[0].dataset.sectionId;
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= threshold) {
          currentId = sec.dataset.sectionId;
        } else {
          break;
        }
      }

      // If reached bottom of page, highlight last visible section
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
        currentId = sections[sections.length - 1].dataset.sectionId;
      }

      setActiveCategoryPill(currentId, true);
    });
  }

  /* ========================================================================
     8. EVENT BINDINGS & INITIALIZATION
     ======================================================================== */
  function resetFilters() {
    state.query = '';
    state.filter = 'all';
    els.searchInput.value = '';
    els.clearSearchBtn.classList.add('hidden');
    syncFilterButtonsUI();
    renderMenu();
  }

  function syncFilterButtonsUI() {
    const buttons = els.quickFilters.querySelectorAll('[data-filter]');
    buttons.forEach((btn) => {
      const isActive = btn.dataset.filter === state.filter;
      btn.classList.toggle('filter-chip-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function bindEvents() {
    // Instant Search
    els.searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      els.clearSearchBtn.classList.toggle('hidden', state.query.length === 0);
      renderMenu();
    });

    els.clearSearchBtn.addEventListener('click', () => {
      state.query = '';
      els.searchInput.value = '';
      els.clearSearchBtn.classList.add('hidden');
      renderMenu();
      els.searchInput.focus();
    });

    // Quick Filters
    els.quickFilters.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      const nextFilter = btn.dataset.filter;
      if (state.filter === nextFilter) return;

      state.filter = nextFilter;
      syncFilterButtonsUI();
      renderMenu();

      // Scroll smoothly to top of menu if user is far down
      if (window.scrollY > 220) {
        const headerBottom = els.stickyControls.offsetTop;
        window.scrollTo({ top: Math.max(0, headerBottom - 10), behavior: 'smooth' });
      }
    });

    // Category Horizontal Bar smooth jump
    els.categoryNav.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat-id]');
      if (!btn) return;
      const catId = btn.dataset.catId;
      const targetSection = document.getElementById(`cat-${catId}`);
      if (!targetSection) return;

      state.scrollLockUntil = Date.now() + 750;
      setActiveCategoryPill(catId, true);
      syncStickyOffset();
      targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Reset buttons
    els.resetFiltersBtn.addEventListener('click', resetFilters);
    els.emptyResetBtn.addEventListener('click', resetFilters);

    // Back to top
    els.backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Scroll & resize listeners
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', syncStickyOffset, { passive: true });

    if (typeof ResizeObserver !== 'undefined' && els.stickyControls) {
      const ro = new ResizeObserver(syncStickyOffset);
      ro.observe(els.stickyControls);
    }
  }

  function init() {
    syncStickyOffset();
    bindEvents();
    loadCatalogData();
  }

  // Public helper API for reloading, inspecting sync diagnostics, or exporting template CSV
  window.LaDespistaCarta = {
    reload: loadCatalogData,
    getSource: () => state.dataSource,
    getLastError: () => state.lastSyncError,
    getSyncStatus: () => ({
      source: state.dataSource,
      isLoading: state.isLoading,
      lastSyncAt: state.lastSyncAt,
      lastSyncError: state.lastSyncError,
      meta: state.lastSyncMeta,
      categoryCount: state.categories.length,
      itemCount: itemLookup.size,
    }),
    getCategories: () => state.categories,
    getRemoteUrl: resolveRemoteDataUrl,
    buildFetchUrl,
    parseCsv,
    parseRemotePayload,
    buildCategoriesFromCsvRows,
    exportFallbackAsCsv,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
