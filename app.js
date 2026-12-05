(function () {
  'use strict';

  /* ========================================================================
     0. GOOGLE SHEETS CSV DATA SOURCE CONFIGURATION
     ========================================================================
     Para activar la sincronización en tiempo real desde Google Sheets:
     1. En Google Sheets ve a: Archivo -> Compartir -> Publicar en la web.
     2. Elige la hoja de la carta y el formato "Valores separados por comas (.csv)".
     3. Copia la URL generada y pégala en `googleSheetsCsvUrl`.
     También puedes probar cualquier hoja sin editar código pasando `?sheet=URL_CSV`.

     Columnas esperadas en la hoja:
     categoria_id, categoria_nombre, categoria_icono, item_nombre,
     item_precio, item_descripcion, item_etiquetas, disponible
     ======================================================================== */
  const DATA_SOURCE_CONFIG = {
    googleSheetsCsvUrl:
      'https://docs.google.com/spreadsheets/d/e/2PACX-1vRdrfbMijAWHY86X3ujNCvo9bna7XUPR8ao73EwfL1g4Sc6G24jN4WG9ELJfJlrIq9xw6AwOPitIoim/pub?gid=1891888972&single=true&output=csv',
    fetchTimeoutMs: 6500,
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
      subtitle: 'Bien frías · Alhambra y selección en botella',
      accent: 'amber',
      items: [
        {
          id: 'cerv-cana',
          name: 'Caña Alhambra',
          price: 3.0,
          tags: [],
        },
        {
          id: 'cerv-jarra',
          name: 'Jarra Alhambra',
          price: 3.5,
          tags: [],
        },
        {
          id: 'cerv-tercio',
          name: '1/3 Alhambra',
          price: 3.0,
          keywords: ['tercio', 'botellin', 'botella'],
          tags: [],
        },
        {
          id: 'cerv-tinto',
          name: 'Tinto de verano',
          price: 3.0,
          tags: ['sin-gluten'],
        },
        {
          id: 'cerv-especiales',
          name: '1925 / Alhambra Roja / Coronita',
          price: 3.5,
          keywords: ['reserva', 'milnoh', 'corona'],
          tags: [],
        },
        {
          id: 'cerv-singluten',
          name: 'Sin Gluten',
          description: 'Cerveza apta para celíacos',
          price: 3.5,
          badge: { label: 'Sin Gluten', tone: 'emerald' },
          keywords: ['celiacos', 'celiaco', 'gluten free'],
          tags: ['sin-gluten'],
        },
      ],
    },
    {
      id: 'smoothies-sin-alcohol',
      name: 'Smoothies (Sin Alcohol)',
      shortName: 'Smoothies 0,0%',
      subtitle: 'Fruta natural batida al momento · 0,0% alcohol',
      sectionBadge: { label: 'Todos 7,50 €', tone: 'blue' },
      accent: 'blue',
      items: [
        {
          id: 'sm0-pina-colada',
          name: 'Piña Colada',
          description: 'Piña y coco',
          price: 7.5,
          badge: { label: '0,0%', tone: 'blue' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'sm0-tropical-heaven',
          name: 'Tropical Heaven',
          description: 'Mango, melón, piña y kiwi',
          price: 7.5,
          badge: { label: '0,0%', tone: 'blue' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'sm0-caribbean-passion',
          name: 'Caribbean Passion',
          description: 'Piña, mango y papaya',
          price: 7.5,
          badge: { label: '0,0%', tone: 'blue' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'sm0-colada-jungle',
          name: 'Colada Jungle',
          description: 'Plátano, piña y coco',
          price: 7.5,
          badge: { label: '0,0%', tone: 'blue' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'sm0-vitality',
          name: 'Vitality',
          description: 'Plátano y fresas',
          price: 7.5,
          badge: { label: '0,0%', tone: 'blue' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'sm0-blackberry-bliss',
          name: 'Blackberry Bliss',
          description: 'Fresas, moras y frambuesas',
          price: 7.5,
          badge: { label: '0,0%', tone: 'blue' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
      ],
    },
    {
      id: 'smoothies-con-alcohol',
      name: 'Smoothies (Con Alcohol)',
      shortName: 'Smoothies +18',
      subtitle: 'Cócteles frozen refrescantes para la noche',
      sectionBadge: { label: 'Todos 7,50 €', tone: 'amber' },
      accent: 'amber',
      compactGrid: true,
      items: [
        { id: 'sma-tequila-sunrise', name: 'Tequila Sunrise', price: 7.5, tags: [] },
        { id: 'sma-summer-night', name: 'Summer Night', price: 7.5, tags: [] },
        { id: 'sma-tropical-crazy', name: 'Tropical Crazy', price: 7.5, tags: [] },
        { id: 'sma-solero-cocktail', name: 'Solero Cocktail', price: 7.5, tags: [] },
        { id: 'sma-banana-splash', name: 'Banana Splash', price: 7.5, tags: [] },
        { id: 'sma-exotico', name: 'Exótico', price: 7.5, tags: [] },
        { id: 'sma-blue-summer', name: 'Blue Summer', price: 7.5, tags: [] },
      ],
    },
    {
      id: 'cafes',
      name: 'Cafés',
      shortName: 'Cafés',
      subtitle: 'Cafetería clásica, infusiones y combinados',
      accent: 'amber',
      items: [
        {
          id: 'cafe-clasico',
          name: 'Café solo / cortado / con leche',
          price: 1.5,
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'cafe-infusiones',
          name: 'Infusiones',
          price: 1.6,
          keywords: ['te', 'manzanilla', 'poleo', 'tila'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'cafe-capuccino',
          name: 'Capuccino',
          price: 2.0,
          keywords: ['cappuccino'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'cafe-bombon',
          name: 'Café bombón',
          price: 2.0,
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'cafe-colacao',
          name: 'Cola-Cao',
          price: 2.0,
          keywords: ['cacao', 'chocolate'],
          tags: ['sin-alcohol'],
        },
        {
          id: 'cafe-carajillo',
          name: 'Carajillo Baileys / coñac / whisky',
          price: 2.5,
          badge: { label: 'Con alcohol', tone: 'amber' },
          keywords: ['cognac', 'brandy'],
          tags: [],
        },
        {
          id: 'cafe-trifasico',
          name: 'Café trifásico',
          description: 'Leche condensada y Baileys',
          price: 2.5,
          badge: { label: 'Con alcohol', tone: 'amber' },
          tags: [],
        },
        {
          id: 'cafe-dos-leches',
          name: 'Dos leches',
          price: 2.0,
          tags: ['sin-alcohol', 'sin-gluten'],
        },
      ],
    },
    {
      id: 'gofres',
      name: 'Gofres',
      shortName: 'Gofres',
      subtitle: 'Recién hechos · Elige sabor y toppings a tu gusto',
      sectionBadge: { label: 'Desde 3,50 €', tone: 'amber' },
      accent: 'amber',
      items: [
        {
          id: 'gofre-base',
          name: 'Gofre con 1 sabor a elegir',
          description: 'Incluye un sirope o crema a elegir:',
          pills: [
            'Nutella',
            'Chocolate',
            'Chocolate blanco',
            'Leche condensada',
            'Caramelo',
            'Miel',
          ],
          price: 3.5,
          featured: true,
          keywords: ['dulce', 'merienda', 'postre'],
          tags: ['sin-alcohol'],
        },
        {
          id: 'gofre-extra-sabor',
          name: 'Cada sabor adicional',
          description: 'Nutella, chocolate, chocolate blanco, leche condensada, caramelo o miel',
          price: 0.5,
          pricePrefix: '+',
          tags: ['sin-alcohol'],
        },
        {
          id: 'gofre-topping',
          name: 'Topping a elegir',
          description: 'Añade un extra crujiente a tu gofre:',
          pills: [
            'KitKat',
            'Oreo',
            'Lacasitos',
            'Crocanti de almendra',
            'Kinder Bueno',
          ],
          price: 0.5,
          pricePrefix: '+',
          tags: ['sin-alcohol'],
        },
      ],
    },
    {
      id: 'refrescos',
      name: 'Refrescos',
      shortName: 'Refrescos',
      subtitle: 'Refrescos, zumos, energéticas y agua',
      accent: 'blue',
      items: [
        {
          id: 'ref-zumos',
          name: 'Zumos',
          price: 2.7,
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-nestea-aquarius',
          name: 'Nestea y Aquarius',
          price: 3.0,
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-cocacola-fanta',
          name: 'Coca-Cola / Fanta limón / Naranja, etc.',
          price: 3.0,
          keywords: ['coca cola', 'sprite', 'seven up', 'tonica', 'casera'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-energy',
          name: 'Burn / Monster Energy / Zero Ultra / Mango loco',
          price: 3.5,
          keywords: ['energetica', 'energy'],
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        {
          id: 'ref-agua-gas',
          name: 'Agua con gas',
          price: 2.8,
          tags: ['sin-alcohol', 'sin-gluten'],
        },
      ],
    },
    {
      id: 'mojitos',
      name: 'Mojitos',
      shortName: 'Mojitos',
      subtitle: 'Preparados al momento con hierbabuena y lima fresca',
      accent: 'amber',
      items: [
        {
          id: 'moj-sin-alcohol',
          name: 'Sin alcohol',
          description: 'Todo el frescor del mojito en versión 0,0%',
          price: 5.5,
          badge: { label: '0,0% Sin Alcohol', tone: 'blue' },
          tags: ['sin-alcohol', 'sin-gluten'],
        },
        { id: 'moj-clasico', name: 'Clásico', price: 6.0, tags: [] },
        { id: 'moj-mango', name: 'Mango', price: 6.0, tags: [] },
        { id: 'moj-fresa', name: 'Fresa', price: 6.0, tags: [] },
        { id: 'moj-pina', name: 'Piña', price: 6.0, tags: [] },
        { id: 'moj-frutas-bosque', name: 'Frutas del bosque', price: 6.0, tags: [] },
        { id: 'moj-melon', name: 'Melón', price: 6.0, tags: [] },
        { id: 'moj-maracuya', name: 'Maracuyá', price: 6.0, tags: [] },
        { id: 'moj-vodka-negro', name: 'Vodka negro', price: 6.0, tags: [] },
        {
          id: 'moj-rose',
          name: 'Mojito Rosé',
          description: 'Con Larios Rosé y fresas naturales',
          price: 6.0,
          featured: true,
          badge: { label: 'Especialidad', tone: 'amber' },
          tags: [],
        },
      ],
    },
    {
      id: 'ginebras',
      name: 'Ginebras',
      shortName: 'Ginebras',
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
          tags: [],
        },
      ],
    },
    {
      id: 'ginebras-premium',
      name: 'Ginebras Premium',
      shortName: 'Gin Premium',
      subtitle: 'Destilados selectos con perfil botánico',
      accent: 'amber',
      items: [
        {
          id: 'ginp-bombay',
          name: 'Bombay Sapphire',
          description: 'Seca-cítrica',
          price: 7.0,
          keywords: ['gin', 'premium'],
          tags: [],
        },
        {
          id: 'ginp-bulldog',
          name: 'Bulldog',
          description: 'Seca',
          price: 7.0,
          keywords: ['gin', 'premium'],
          tags: [],
        },
        {
          id: 'ginp-nordes',
          name: 'Nordés',
          description: 'Floral',
          price: 7.5,
          keywords: ['gin', 'premium'],
          tags: [],
        },
        {
          id: 'ginp-gvine',
          name: 'Gvine',
          description: 'Afrutada',
          price: 8.0,
          keywords: ["g'vine", 'g vine', 'gin', 'premium'],
          tags: [],
        },
        {
          id: 'ginp-martin-millers',
          name: 'Martin Millers',
          description: 'Seca',
          price: 8.0,
          keywords: ["martin miller's", 'gin', 'premium'],
          tags: [],
        },
        {
          id: 'ginp-hendricks',
          name: 'Hendricks',
          description: 'Pepino-floral',
          price: 8.5,
          keywords: ["hendrick's", 'gin', 'premium'],
          tags: [],
        },
        {
          id: 'ginp-brockmans',
          name: 'Brockmans',
          description: 'Afrutada',
          price: 9.0,
          keywords: ['gin', 'premium'],
          tags: [],
        },
      ],
    },
    {
      id: 'ron',
      name: 'Ron',
      shortName: 'Ron',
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
          tags: [],
        },
        { id: 'ron-brugal-ev', name: 'Brugal Extra Viejo', price: 7.0, tags: [] },
        { id: 'ron-cacique500-havana7', name: 'Cacique 500 / Havana 7', price: 7.0, tags: [] },
        { id: 'ron-matusalem10', name: 'Matusalem 10', price: 8.0, tags: [] },
        { id: 'ron-barcelo-imperial', name: 'Barceló Imperial', price: 10.0, tags: [] },
        {
          id: 'ron-zacapa',
          name: 'Ron Zacapa',
          price: 12.0,
          badge: { label: 'Reserva', tone: 'amber' },
          tags: [],
        },
      ],
    },
    {
      id: 'whisky',
      name: 'Whisky',
      shortName: 'Whisky',
      subtitle: 'Blended, bourbon y single malt',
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
          tags: [],
        },
        { id: 'whi-jack-daniels', name: 'Jack Daniels', price: 7.0, keywords: ["jack daniel's", 'bourbon'], tags: [] },
        { id: 'whi-black-label', name: 'Johnnie Black Label', price: 8.0, keywords: ['johnnie walker'], tags: [] },
        {
          id: 'whi-macallan',
          name: 'Macallan 12 años',
          price: 12.0,
          badge: { label: 'Single Malt', tone: 'amber' },
          tags: [],
        },
      ],
    },
    {
      id: 'vodka',
      name: 'Vodka',
      shortName: 'Vodka',
      subtitle: 'Estándar y ultra-premium',
      accent: 'blue',
      items: [
        { id: 'vod-absolut-smirnoff', name: 'Absolut / Smirnoff', price: 6.0, tags: [] },
        { id: 'vod-ciroc', name: 'Ciroc', price: 7.5, tags: [] },
        { id: 'vod-belvedere', name: 'Belvedere', price: 8.5, tags: [] },
        { id: 'vod-grey-goose', name: 'Grey Goose', price: 8.5, tags: [] },
      ],
    },
    {
      id: 'licores',
      name: 'Licores',
      shortName: 'Licores',
      subtitle: 'Chupitos y copas de sobremesa',
      accent: 'amber',
      items: [
        {
          id: 'lic-chupito-2',
          name: 'Chupito tequila de fresa / vodca caramelo / ron miel',
          price: 2.0,
          keywords: ['vodka caramelo', 'shots'],
          tags: [],
        },
        {
          id: 'lic-chupito-250',
          name: 'Chupito Jagger / Jose Cuervo / anís',
          price: 2.5,
          keywords: ['jagermeister', 'jaggermeister', 'tequila', 'anis'],
          tags: [],
        },
        {
          id: 'lic-copa-5',
          name: 'Copa Pacharán / ron miel / Baileys / Martini / Jagger',
          price: 5.0,
          keywords: ['jagermeister'],
          tags: [],
        },
        {
          id: 'lic-baines',
          name: 'Pacharán Baines',
          price: 6.5,
          tags: [],
        },
      ],
    },
    {
      id: 'botellas',
      name: 'Botellas',
      shortName: 'Botellas',
      subtitle: 'Packs para mesa, terraza y celebraciones',
      sectionBadge: { label: 'Packs VIP', tone: 'amber' },
      accent: 'amber',
      items: [
        {
          id: 'bot-pack-60',
          name: 'Pack Botella + Shisha + Champán',
          description: 'Con una botella a elegir entre:',
          pills: ['Brugal', 'Larios', 'Larios 12', 'Larios Rosé', 'Dic 8'],
          price: 60,
          wholeEuroDefault: true,
          featured: true,
          badge: { label: 'Pack Estrella', tone: 'amber' },
          keywords: ['cachimba', 'cava', 'mesa', 'vip', 'dyc', 'dic'],
          tags: ['packs-botellas'],
        },
        {
          id: 'bot-no-premium',
          name: 'Resto marcas no premium',
          description: 'Barceló / Red Label / Seagrams, etc.',
          price: 70,
          wholeEuroDefault: true,
          keywords: ['botella', 'pack'],
          tags: ['packs-botellas'],
        },
        {
          id: 'bot-premium',
          name: 'Marcas premium',
          description: 'Consulta marcas disponibles y servicio en barra',
          priceText: 'Preguntar',
          keywords: ['botella', 'pack', 'vip'],
          tags: ['packs-botellas'],
        },
      ],
    },
    {
      id: 'vinos',
      name: 'Vinos',
      shortName: 'Vinos',
      subtitle: 'Por copas y botellas',
      accent: 'amber',
      items: [
        {
          id: 'vino-rivera',
          name: 'Rivera del Duero',
          price: 3.0,
          keywords: ['ribera del duero', 'tinto'],
          tags: ['sin-gluten'],
        },
        {
          id: 'vino-rueda',
          name: 'Blanco Rueda',
          price: 3.0,
          keywords: ['verdejo'],
          tags: ['sin-gluten'],
        },
        {
          id: 'vino-semidulce',
          name: 'Blanco Semidulce',
          price: 3.0,
          tags: ['sin-gluten'],
        },
        {
          id: 'vino-frizzante',
          name: 'Frizzante botella',
          price: 12.0,
          badge: { label: 'Botella', tone: 'amber' },
          tags: ['sin-gluten', 'packs-botellas'],
        },
        {
          id: 'vino-botella',
          name: 'Pide tu botella de vino',
          price: 12.0,
          badge: { label: 'Botella', tone: 'amber' },
          tags: ['sin-gluten', 'packs-botellas'],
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
    dataSource: 'local-fallback', // 'local-fallback' | 'google-sheets'
    isLoading: false,
    query: '',
    filter: 'all', // 'all' | 'sin-alcohol' | 'sin-gluten' | 'packs-botellas'
    activeCategoryId: FALLBACK_MENU_CATEGORIES[0].id,
    demoMode: false,
    // In-memory price overrides: itemId -> { price?: number, priceText?: string, wholeEuroDefault?: boolean }
    priceOverrides: new Map(),
    lastEditedItemId: null,
    scrollLockUntil: 0,
  };

  function rebuildCatalogIndex(categories) {
    itemLookup.clear();
    categoryByItemId.clear();

    const safeCategories = Array.isArray(categories) && categories.length > 0
      ? categories
      : FALLBACK_MENU_CATEGORIES;

    state.categories = safeCategories;
    safeCategories.forEach((cat) => {
      cat.items.forEach((item) => {
        itemLookup.set(item.id, item);
        categoryByItemId.set(item.id, cat);
      });
    });

    if (!safeCategories.some((c) => c.id === state.activeCategoryId)) {
      state.activeCategoryId = safeCategories[0].id;
    }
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
    const firstLine = String(text || '').split(/\r?\n/, 1)[0] || '';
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
    return val !== 'NO' && val !== 'FALSE' && val !== 'FALSO';
  }

  function parseSheetPrice(rawPrice) {
    const trimmed = String(rawPrice || '').trim();
    if (!trimmed) {
      return { priceText: 'Preguntar' };
    }

    const hasPlusPrefix = /^\+/.test(trimmed);
    const numericCandidate = trimmed
      .replace(/\s*€\s*$/u, '')
      .replace(/^\+/, '')
      .trim()
      .replace(',', '.');

    if (/^-?\d+(\.\d+)?$/.test(numericCandidate)) {
      const value = Number(numericCandidate);
      if (Number.isFinite(value) && value >= 0) {
        const rounded = Math.round(value * 100) / 100;
        const hadDecimals = /[.,]/.test(trimmed);
        return {
          price: rounded,
          pricePrefix: hasPlusPrefix ? '+' : undefined,
          wholeEuroDefault: !hadDecimals && Number.isInteger(rounded) && rounded >= 20,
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
    let featured = false;

    for (const rawToken of tokens) {
      const norm = normalizeText(rawToken);

      if (
        norm === 'sin-alcohol' ||
        norm === 'sin alcohol' ||
        norm === '0.0%' ||
        norm === '0.0' ||
        norm === '0.0% sin alcohol'
      ) {
        filterTags.add('sin-alcohol');
        if (!badge && (norm.includes('0.0') || categoryId === 'mojitos')) {
          badge = {
            label: norm === '0.0% sin alcohol' ? '0,0% Sin Alcohol' : '0,0%',
            tone: 'cyan',
          };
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
        if (!badge && (categoryId === 'cervezas' || norm === 'sin gluten')) {
          badge = { label: 'Sin Gluten', tone: 'emerald' };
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
        if (!badge && norm === 'botella') {
          badge = { label: 'Botella', tone: 'amber' };
        }
        continue;
      }

      if (norm === 'destacado' || norm === 'featured' || norm === 'estrella') {
        featured = true;
        continue;
      }

      if (
        norm === 'especialidad' ||
        norm === 'pack estrella' ||
        norm === 'reserva' ||
        norm === 'single malt' ||
        norm === 'con alcohol' ||
        norm === 'novedad'
      ) {
        if (norm === 'pack estrella') {
          filterTags.add('packs-botellas');
          featured = true;
        }
        badge = { label: rawToken, tone: 'amber' };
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
   * Transforms parsed CSV rows with columns:
   * categoria_id, categoria_nombre, categoria_icono, item_nombre,
   * item_precio, item_descripcion, item_etiquetas, disponible
   */
  function buildCategoriesFromCsvRows(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return [];

    const categoryMap = new Map();
    const orderedCategories = [];

    rows.forEach((row, index) => {
      if (!isRowAvailable(row.disponible)) return;

      const itemName = String(row.item_nombre || '').trim();
      if (!itemName) return;

      const rawCatName = String(row.categoria_nombre || '').trim();
      const rawCatId = String(row.categoria_id || '').trim();
      const catId = slugify(rawCatId || rawCatName || 'carta');
      const catName = rawCatName || rawCatId || 'Carta';
      const catIcon = String(row.categoria_icono || '').trim();

      let category = categoryMap.get(catId);
      if (!category) {
        category = {
          id: catId,
          name: catName,
          shortName: KNOWN_SHORT_NAMES[catId] || catName,
          icon: catIcon,
          subtitle: '',
          accent: catId === 'smoothies-sin-alcohol' || catId === 'refrescos' || catId === 'vodka' ? 'blue' : 'amber',
          compactGrid: catId === 'smoothies-con-alcohol',
          items: [],
        };
        categoryMap.set(catId, category);
        orderedCategories.push(category);
      } else if (!category.icon && catIcon) {
        category.icon = catIcon;
      }

      const priceInfo = parseSheetPrice(row.item_precio);
      const tagInfo = parseSheetTags(row.item_etiquetas, catId);
      const description = String(row.item_descripcion || '').trim();

      const item = {
        id: `gs-${catId}-${index + 1}-${slugify(itemName).slice(0, 24)}`,
        name: itemName,
        description: description || undefined,
        price: priceInfo.price,
        priceText: priceInfo.priceText,
        pricePrefix: priceInfo.pricePrefix,
        wholeEuroDefault: Boolean(priceInfo.wholeEuroDefault),
        badge: tagInfo.badge || undefined,
        featured: tagInfo.featured,
        keywords: tagInfo.keywords.length > 0 ? tagInfo.keywords : undefined,
        tags: tagInfo.tags,
      };

      category.items.push(item);
    });

    // Infer clean dynamic section badges when appropriate
    orderedCategories.forEach((cat) => {
      if (cat.id === 'botellas') {
        cat.sectionBadge = { label: 'Packs VIP', tone: 'amber' };
      } else if (cat.id === 'smoothies-sin-alcohol' || cat.id === 'smoothies-con-alcohol') {
        cat.sectionBadge = {
          label: '',
          tone: cat.id === 'smoothies-sin-alcohol' ? 'blue' : 'amber',
        };
      }
    });

    return orderedCategories.filter((cat) => cat.items.length > 0);
  }

  function resolveRemoteCsvUrl() {
    try {
      const params = new URLSearchParams(window.location ? window.location.search : '');
      const overrideUrl = (params.get('sheet') || '').trim();
      if (/^https?:\/\//i.test(overrideUrl)) {
        return overrideUrl;
      }
    } catch (_err) {
      // Ignore malformed query strings
    }
    return String(DATA_SOURCE_CONFIG.googleSheetsCsvUrl || '').trim();
  }

  function buildFetchUrl(baseUrl) {
    if (!DATA_SOURCE_CONFIG.bypassCache) return baseUrl;
    const separator = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${separator}_ts=${Date.now()}`;
  }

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
    const remoteUrl = resolveRemoteCsvUrl();
    if (!remoteUrl) {
      state.dataSource = 'local-fallback';
      rebuildCatalogIndex(FALLBACK_MENU_CATEGORIES);
      setLoadingState(false);
      renderMenu();
      handleScroll();
      return;
    }

    setLoadingState(true);

    let timeoutId = null;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;

    try {
      if (controller && DATA_SOURCE_CONFIG.fetchTimeoutMs > 0) {
        timeoutId = setTimeout(() => controller.abort(), DATA_SOURCE_CONFIG.fetchTimeoutMs);
      }

      const response = await fetch(buildFetchUrl(remoteUrl), {
        method: 'GET',
        cache: 'no-store',
        signal: controller ? controller.signal : undefined,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} al cargar Google Sheets CSV`);
      }

      const csvText = await response.text();
      const rows = parseCsv(csvText);
      const remoteCategories = buildCategoriesFromCsvRows(rows);

      if (remoteCategories.length === 0) {
        throw new Error('La hoja CSV no contiene productos disponibles válidos');
      }

      state.dataSource = 'google-sheets';
      state.priceOverrides.clear();
      rebuildCatalogIndex(remoteCategories);
    } catch (error) {
      console.warn('[La Despistá] Fallo al sincronizar Google Sheets, usando carta local de respaldo:', error);
      state.dataSource = 'local-fallback';
      rebuildCatalogIndex(FALLBACK_MENU_CATEGORIES);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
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

        const etiquetas = [...(item.tags || [])];
        if (item.featured) etiquetas.push('destacado');
        if (item.badge && !etiquetas.includes(normalizeText(item.badge.label))) {
          etiquetas.push(item.badge.label);
        }

        const priceStr = formatItemPrice(item, true).replace(/\s*€$/, '');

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

  function formatEuroNumber(num, wholeEuroDefault) {
    if (wholeEuroDefault && Number.isInteger(num)) {
      return `${num} €`;
    }
    return `${num.toFixed(2).replace('.', ',')} €`;
  }

  function getEffectivePriceObj(item) {
    if (state.priceOverrides.has(item.id)) {
      return state.priceOverrides.get(item.id);
    }
    return {
      price: item.price,
      priceText: item.priceText,
      wholeEuroDefault: Boolean(item.wholeEuroDefault),
    };
  }

  function formatItemPrice(item, useOriginal) {
    const p = useOriginal
      ? { price: item.price, priceText: item.priceText, wholeEuroDefault: Boolean(item.wholeEuroDefault) }
      : getEffectivePriceObj(item);

    if (typeof p.priceText === 'string' && p.priceText.trim() !== '') {
      return p.priceText.trim();
    }
    const prefix = item.pricePrefix || '';
    return `${prefix}${formatEuroNumber(p.price, p.wholeEuroDefault)}`;
  }

  function getEditableInputValue(item) {
    const p = getEffectivePriceObj(item);
    if (typeof p.priceText === 'string' && p.priceText.trim() !== '') {
      return p.priceText.trim();
    }
    if (p.wholeEuroDefault && Number.isInteger(p.price)) {
      return String(p.price);
    }
    return p.price.toFixed(2).replace('.', ',');
  }

  function parsePriceInput(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) {
      return { valid: false, error: 'Introduce un precio numérico o un texto (ej. 3,50 o Preguntar).' };
    }

    // Strip optional €, spaces, leading +
    const numericCandidate = trimmed.replace(/\s*€\s*$/u, '').replace(/^\+/, '').replace(',', '.');
    if (/^-?\d+(\.\d+)?$/.test(numericCandidate)) {
      const value = Number(numericCandidate);
      if (!Number.isFinite(value) || value < 0) {
        return { valid: false, error: 'El precio no puede ser negativo.' };
      }
      if (value > 9999) {
        return { valid: false, error: 'Introduce un importe realista (máximo 9.999 €).' };
      }
      const rounded = Math.round(value * 100) / 100;
      const hadDecimals = /[.,]/.test(trimmed);
      return {
        valid: true,
        override: {
          price: rounded,
          wholeEuroDefault: !hadDecimals && Number.isInteger(rounded) && rounded >= 20,
        },
      };
    }

    // Allow short custom text labels like "Preguntar", "Consultar", "Agotado"
    if (trimmed.length > 24) {
      return { valid: false, error: 'El texto personalizado debe tener 24 caracteres como máximo.' };
    }

    return {
      valid: true,
      override: { priceText: trimmed },
    };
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
    demoModeToggle: document.getElementById('demoModeToggle'),
    demoToggleLabel: document.getElementById('demoToggleLabel'),
    demoBanner: document.getElementById('demoBanner'),
    demoChangesBadge: document.getElementById('demoChangesBadge'),
    quickPickItemBtn: document.getElementById('quickPickItemBtn'),
    resetDemoPricesBtn: document.getElementById('resetDemoPricesBtn'),
    exitDemoBtn: document.getElementById('exitDemoBtn'),
    priceEditModal: document.getElementById('priceEditModal'),
    modalBackdrop: document.getElementById('modalBackdrop'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    priceEditForm: document.getElementById('priceEditForm'),
    editProductSelect: document.getElementById('editProductSelect'),
    editPriceInput: document.getElementById('editPriceInput'),
    originalPriceHint: document.getElementById('originalPriceHint'),
    editPriceError: document.getElementById('editPriceError'),
    restoreSingleBtn: document.getElementById('restoreSingleBtn'),
    toast: document.getElementById('toast'),
  };

  /* ========================================================================
     6. RENDERING
     ======================================================================== */
  function badgeClasses(tone) {
    if (tone === 'blue' || tone === 'cyan') {
      return 'bg-brand-cyan/15 text-cyan-300 border-brand-cyan/35';
    }
    if (tone === 'emerald') {
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35';
    }
    return 'bg-brand-yellow/15 text-brand-price border-brand-yellow/35';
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
        const iconPrefix = cat.icon ? `<span class="mr-1" aria-hidden="true">${escapeHtml(cat.icon)}</span>` : '';
        return `
          <button
            type="button"
            data-cat-id="${cat.id}"
            aria-current="${isActive ? 'true' : 'false'}"
            class="cat-pill ${isActive ? 'cat-pill-active' : ''} shrink-0 min-h-[36px] px-3.5 py-1.5 rounded-full font-display text-xs font-semibold tracking-wide whitespace-nowrap"
          >
            ${iconPrefix}${escapeHtml(cat.shortName)}
          </button>
        `;
      })
      .join('');
  }

  function renderItemCard(item, compactMode) {
    const query = state.query;
    const isModified = state.priceOverrides.has(item.id);
    const displayPrice = formatItemPrice(item, false);
    const isTextPrice = typeof getEffectivePriceObj(item).priceText === 'string';

    const badgeHtml = item.badge
      ? `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide border ${badgeClasses(item.badge.tone)}">${escapeHtml(item.badge.label)}</span>`
      : '';

    const editedBadgeHtml =
      isModified && state.demoMode
        ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-brand-cyan/15 text-cyan-200 border border-brand-cyan/40">Editado</span>`
        : '';

    const descHtml = item.description
      ? `<p class="text-xs text-slate-300/90 leading-relaxed mt-1">${highlightMatch(item.description, query)}</p>`
      : '';

    const pillsHtml =
      Array.isArray(item.pills) && item.pills.length > 0
        ? `<div class="flex flex-wrap gap-1.5 mt-2.5">
            ${item.pills
              .map(
                (pill) =>
                  `<span class="inline-flex items-center px-2.5 py-1 rounded-lg bg-night-900/90 border border-night-700 text-[11px] font-medium text-slate-200">${highlightMatch(pill, query)}</span>`
              )
              .join('')}
          </div>`
        : '';

    const pencilIcon = state.demoMode
      ? `<svg class="w-3.5 h-3.5 text-brand-cyan shrink-0 ml-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>`
      : '';

    const priceColorClass = isTextPrice
      ? 'text-brand-cyan text-xs sm:text-sm uppercase tracking-wider'
      : 'text-brand-price text-[15px] sm:text-base';
    const cardPadding = compactMode ? 'px-3.5 py-3' : 'px-4 py-3.5';
    const featuredClass = item.featured ? 'menu-card-featured' : '';

    return `
      <article
        data-item-id="${item.id}"
        class="menu-card ${featuredClass} rounded-2xl ${cardPadding} shadow-card"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <h3 class="text-[15px] sm:text-base font-semibold text-slate-50 leading-snug">
                ${highlightMatch(item.name, query)}
              </h3>
              ${badgeHtml}
              ${editedBadgeHtml}
            </div>
            ${descHtml}
          </div>

          <button
            type="button"
            data-edit-item="${item.id}"
            ${state.demoMode ? '' : 'tabindex="-1"'}
            aria-label="${state.demoMode ? `Editar precio de ${escapeHtml(item.name)}, actual ${escapeHtml(displayPrice)}` : `Precio ${escapeHtml(displayPrice)}`}"
            class="price-btn price-pill shrink-0 inline-flex items-center font-display font-bold ${priceColorClass} leading-none pt-0.5 ${state.demoMode ? '' : 'pointer-events-none'}"
          >
            <span>${escapeHtml(displayPrice)}</span>
            ${pencilIcon}
          </button>
        </div>
        ${pillsHtml}
      </article>
    `;
  }

  function getDynamicSectionBadge(cat) {
    if (!cat.sectionBadge) return null;

    if (cat.id === 'smoothies-sin-alcohol' || cat.id === 'smoothies-con-alcohol') {
      const prices = cat.items
        .map((it) => getEffectivePriceObj(it))
        .filter((p) => typeof p.price === 'number');
      if (prices.length === cat.items.length && prices.length > 0) {
        const unique = new Set(prices.map((p) => p.price));
        if (unique.size === 1) {
          const single = prices[0];
          return {
            label: `Todos ${formatEuroNumber(single.price, single.wholeEuroDefault)}`,
            tone: cat.sectionBadge.tone,
          };
        }
        const minPrice = Math.min(...prices.map((p) => p.price));
        return {
          label: `Desde ${formatEuroNumber(minPrice, false)}`,
          tone: cat.sectionBadge.tone,
        };
      }
    }

    if (cat.id === 'ginebras' && cat.items.length === 1) {
      return {
        label: formatItemPrice(cat.items[0], false),
        tone: cat.sectionBadge.tone,
      };
    }

    if (cat.id === 'gofres') {
      const base = itemLookup.get('gofre-base') || cat.items[0];
      if (base) {
        const eff = getEffectivePriceObj(base);
        if (typeof eff.price === 'number') {
          return {
            label: `Desde ${formatEuroNumber(eff.price, eff.wholeEuroDefault)}`,
            tone: cat.sectionBadge.tone,
          };
        }
      }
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
          ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'
          : 'space-y-2.5';

        const sectionIconHtml = cat.icon
          ? `<span class="text-lg sm:text-xl leading-none" aria-hidden="true">${escapeHtml(cat.icon)}</span>`
          : '';

        return `
          <section id="cat-${cat.id}" data-section-id="${cat.id}" class="menu-section">
            <div class="flex items-end justify-between gap-3 mb-3">
              <div class="min-w-0">
                <div class="flex items-center gap-2.5">
                  <span class="w-1.5 h-6 rounded-full bg-gradient-to-b ${accentBar} shrink-0 shadow-[0_0_12px_rgba(0,196,204,0.45)]" aria-hidden="true"></span>
                  ${sectionIconHtml}
                  <h2 class="font-display text-xl sm:text-2xl font-extrabold text-white leading-none tracking-tight">
                    ${escapeHtml(cat.name)}
                  </h2>
                </div>
                ${cat.subtitle ? `<p class="text-xs text-slate-400 mt-1.5 pl-4">${escapeHtml(cat.subtitle)}</p>` : ''}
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

    updateDemoIndicators();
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
     8. DEMO MODE & QUICK PRICE EDITOR (IN-MEMORY)
     ======================================================================== */
  let toastTimer = null;
  function showToast(message) {
    if (toastTimer) clearTimeout(toastTimer);
    els.toast.textContent = message;
    els.toast.classList.add('toast-visible');
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('toast-visible');
    }, 3200);
  }

  function populateModalProductSelect() {
    els.editProductSelect.innerHTML = state.categories.map((cat) => {
      const optionsHtml = cat.items
        .map((item) => {
          const priceLabel = formatItemPrice(item, false);
          return `<option value="${item.id}">${escapeHtml(item.name)} (${escapeHtml(priceLabel)})</option>`;
        })
        .join('');
      return `<optgroup label="${escapeHtml(cat.name)}">${optionsHtml}</optgroup>`;
    }).join('');
  }

  function syncModalToProduct(itemId) {
    const item = itemLookup.get(itemId);
    if (!item) return;

    els.editProductSelect.value = item.id;
    els.editPriceInput.value = getEditableInputValue(item);
    els.originalPriceHint.textContent = `Original: ${formatItemPrice(item, true)}`;
    els.editPriceError.classList.add('hidden');
    els.editPriceError.textContent = '';

    const isModified = state.priceOverrides.has(item.id);
    els.restoreSingleBtn.disabled = !isModified;
    els.restoreSingleBtn.classList.toggle('opacity-40', !isModified);
  }

  function openPriceModal(itemId) {
    populateModalProductSelect();
    const targetId =
      itemId ||
      state.lastEditedItemId ||
      (getFilteredCategories()[0]?.items[0]?.id) ||
      (state.categories[0]?.items[0]?.id);

    if (!targetId) return;
    syncModalToProduct(targetId);
    els.priceEditModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    // Focus input cleanly for quick edit
    window.requestAnimationFrame(() => {
      els.editPriceInput.focus();
      els.editPriceInput.select();
    });
  }

  function closePriceModal() {
    els.priceEditModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function updateDemoIndicators() {
    const count = state.priceOverrides.size;
    els.demoChangesBadge.textContent = `${count} ${count === 1 ? 'cambio' : 'cambios'}`;
    els.demoChangesBadge.classList.toggle('hidden', count === 0);
    els.resetDemoPricesBtn.classList.toggle('hidden', count === 0);

    els.demoModeToggle.setAttribute('aria-pressed', state.demoMode ? 'true' : 'false');
    if (state.demoMode) {
      els.demoToggleLabel.textContent = 'Salir de Modo Demo';
    } else if (count > 0) {
      els.demoToggleLabel.textContent = `Modo Demo / Editar precio rápido (${count} en memoria)`;
    } else {
      els.demoToggleLabel.textContent = 'Modo Demo / Editar precio rápido';
    }
  }

  function setDemoMode(enabled) {
    state.demoMode = Boolean(enabled);
    document.body.classList.toggle('demo-mode-active', state.demoMode);
    els.demoBanner.classList.toggle('hidden', !state.demoMode);
    renderMenu();

    if (state.demoMode) {
      showToast('Modo Demo activo · Toca cualquier precio o pulsa «Elegir producto»');
    } else if (state.priceOverrides.size > 0) {
      showToast('Vista cliente activa con los precios actualizados en memoria');
    }
  }

  function flashUpdatedCard(itemId) {
    const card = els.menuContainer.querySelector(`[data-item-id="${itemId}"]`);
    if (!card) return;
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const priceBtn = card.querySelector('.price-btn');
    if (priceBtn) {
      priceBtn.classList.remove('price-updated-flash');
      // Trigger reflow so repeat edits re-animate
      void priceBtn.offsetWidth;
      priceBtn.classList.add('price-updated-flash');
    }
  }

  function applyDelta(delta) {
    const item = itemLookup.get(els.editProductSelect.value);
    if (!item) return;

    const currentParsed = parsePriceInput(els.editPriceInput.value);
    let baseVal = 0;

    if (currentParsed.valid && typeof currentParsed.override.price === 'number') {
      baseVal = currentParsed.override.price;
    } else if (typeof item.price === 'number') {
      baseVal = item.price;
    }

    const nextVal = Math.max(0, Math.round((baseVal + delta) * 100) / 100);
    els.editPriceInput.value = nextVal.toFixed(2).replace('.', ',');
    els.editPriceError.classList.add('hidden');
  }

  function saveModalPrice(event) {
    event.preventDefault();
    const itemId = els.editProductSelect.value;
    const item = itemLookup.get(itemId);
    if (!item) return;

    const parsed = parsePriceInput(els.editPriceInput.value);
    if (!parsed.valid) {
      els.editPriceError.textContent = parsed.error;
      els.editPriceError.classList.remove('hidden');
      els.editPriceInput.focus();
      return;
    }

    // Check if value equals original -> remove override cleanly
    const origFormatted = formatItemPrice(item, true);
    state.priceOverrides.set(item.id, parsed.override);
    const newFormatted = formatItemPrice(item, false);

    if (newFormatted === origFormatted) {
      state.priceOverrides.delete(item.id);
    }

    state.lastEditedItemId = item.id;
    closePriceModal();
    renderMenu();
    flashUpdatedCard(item.id);
    showToast(`«${item.name}» actualizado a ${newFormatted} · Sin reimprimir QRs`);
  }

  function restoreSinglePrice() {
    const itemId = els.editProductSelect.value;
    const item = itemLookup.get(itemId);
    if (!item) return;

    state.priceOverrides.delete(item.id);
    closePriceModal();
    renderMenu();
    flashUpdatedCard(item.id);
    showToast(`«${item.name}» restaurado a ${formatItemPrice(item, true)}`);
  }

  function resetAllDemoPrices() {
    if (state.priceOverrides.size === 0) return;
    state.priceOverrides.clear();
    renderMenu();
    showToast('Todos los precios han vuelto a su valor original');
  }

  /* ========================================================================
     9. EVENT BINDINGS & INITIALIZATION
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

    // Click on any price button or card while Demo Mode is active
    els.menuContainer.addEventListener('click', (e) => {
      if (!state.demoMode) return;
      const priceBtn = e.target.closest('[data-edit-item]');
      if (priceBtn) {
        openPriceModal(priceBtn.dataset.editItem);
        return;
      }
      const card = e.target.closest('[data-item-id]');
      if (card) {
        openPriceModal(card.dataset.itemId);
      }
    });

    // Demo Mode Controls
    els.demoModeToggle.addEventListener('click', () => {
      setDemoMode(!state.demoMode);
    });

    els.exitDemoBtn.addEventListener('click', () => {
      setDemoMode(false);
    });

    els.quickPickItemBtn.addEventListener('click', () => {
      openPriceModal(null);
    });

    els.resetDemoPricesBtn.addEventListener('click', resetAllDemoPrices);

    // Modal Controls
    els.closeModalBtn.addEventListener('click', closePriceModal);
    els.modalBackdrop.addEventListener('click', closePriceModal);

    els.editProductSelect.addEventListener('change', (e) => {
      syncModalToProduct(e.target.value);
    });

    els.priceEditForm.addEventListener('submit', saveModalPrice);
    els.restoreSingleBtn.addEventListener('click', restoreSinglePrice);

    document.querySelectorAll('.delta-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = parseFloat(btn.dataset.delta);
        if (Number.isFinite(delta)) applyDelta(delta);
      });
    });

    // Keyboard shortcuts (Escape closes modal)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els.priceEditModal.classList.contains('hidden')) {
        closePriceModal();
      }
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

  // Public helper API for reloading, inspecting sync source, or exporting template CSV
  window.LaDespistaCarta = {
    reload: loadCatalogData,
    getSource: () => state.dataSource,
    parseCsv,
    buildCategoriesFromCsvRows,
    exportFallbackAsCsv,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
