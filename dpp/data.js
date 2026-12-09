/* =========================================================
   DPP · Datos iniciales (semilla)
   Todo esto es editable desde Administración dentro de la app.
   PRECIOS Y COSTOS SON DE EJEMPLO: actualizarlos antes de usar.
   ========================================================= */
(function () {
  const P = []; // productos
  let n = 0;
  // sku, nombre, cat, marca, unidad, precio (sin IVA), costo, peso kg por unidad, extras
  function add(sku, nombre, cat, marca, unidad, precio, costo, peso, extra) {
    n++;
    P.push(Object.assign({
      id: 'p' + String(n).padStart(4, '0'),
      sku, nombre, cat, marca, unidad,
      precio, costo: costo || Math.round(precio * 0.78 * 100) / 100,
      peso: peso || 0,
      contenido: 1,        // unidades base por unidad de venta (p.ej. 1000 pzas por caja)
      unidadBase: unidad,  // unidad en que la calculadora cuenta (pza, m, kg)
      m2: 0,               // m² que cubre una hoja (solo paneles)
      desc: '',
      activo: true
    }, extra || {}));
  }

  /* ---------- PANELES DE YESO (Panel Rey) ---------- */
  const M2 = { '4x8': 2.973, '4x10': 3.716, '4x12': 4.459 };
  const paneles = [
    // clave, nombre, espesor, medida, precio, peso, desc, uso
    ['REG12', 'Panel Regular', '1/2"', '4x8', 219, 23, 'Núcleo incombustible de yeso con papel 100% reciclado. Uso interior.', 'Interior'],
    ['REG12', 'Panel Regular', '1/2"', '4x10', 279, 29, 'Núcleo incombustible de yeso con papel 100% reciclado. Uso interior.', 'Interior'],
    ['REG12', 'Panel Regular', '1/2"', '4x12', 339, 35, 'Núcleo incombustible de yeso con papel 100% reciclado. Uso interior.', 'Interior'],
    ['REG58', 'Panel Regular', '5/8"', '4x8', 289, 29, 'Panel regular de mayor espesor para muros más rígidos.', 'Interior'],
    ['LIG12', 'Light Rey', '1/2"', '4x8', 229, 19, 'Ligero para cielos y muros. Núcleo incombustible.', 'Interior'],
    ['FLX14', 'Flex Rey', '1/4"', '4x8', 265, 12, 'Ligero y con mayor flexión: ideal para curvas y arcos.', 'Interior'],
    ['FRC12', 'Fire Rey C', '1/2"', '4x8', 315, 25, 'Resistente al fuego con fibras y aditivos especiales.', 'Interior'],
    ['FRC58', 'Fire Rey C', '5/8"', '4x8', 365, 30, 'Resistente al fuego con fibras y aditivos especiales.', 'Interior'],
    ['FRX12', 'Fire Rey X', '1/2"', '4x8', 305, 25, 'Resistente al fuego tipo X.', 'Interior'],
    ['FRX58', 'Fire Rey X', '5/8"', '4x8', 345, 30, 'Resistente al fuego tipo X.', 'Interior'],
    ['FRXL58', 'Fire Rey X Light', '5/8"', '4x8', 359, 26, 'Fire Rey X más ligero, mismo desempeño contra fuego.', 'Interior'],
    ['GRD12', 'Guard Rey', '1/2"', '4x8', 335, 25, 'Resistente a la humedad para baños y cocinas.', 'Interior'],
    ['CEI12', 'Ceiling Rey', '1/2"', '4x8', 265, 22, 'Diseñado para plafones: no se pandea.', 'Interior'],
    ['SND12', 'Sound Rey (acústico)', '1/2"', '4x8', 1450, 22, 'Panel acústico perforado para plafones.', 'Interior'],
    ['GLS12', 'Glass Rey', '1/2"', '4x8', 525, 28, 'Cara de fibra de vidrio, resistente al agua en ambas caras.', 'Exterior'],
    ['EXT12', 'Exterior Rey', '1/2"', '4x8', 365, 26, 'Para exteriores, marcos de muros y debajo de madera, ladrillo y estuco.', 'Exterior'],
    ['EXX58', 'Exterior Rey X', '5/8"', '4x8', 425, 31, 'Exterior resistente al fuego y a la humedad.', 'Exterior'],
    ['PMB12', 'PermaBase (cemento)', '1/2"', '4x8', 649, 40, 'Panel de cemento aligerado, resistente al agua e impactos.', 'Exterior']
  ];
  paneles.forEach(([k, nom, esp, med, precio, peso, desc, uso]) => {
    add(`PR-${k}-${med.replace('x', '')}`, `${nom} ${esp} ${med === '4x8' ? '1.22x2.44' : med === '4x10' ? '1.22x3.05' : '1.22x3.66'}`,
      'Paneles de yeso', 'Panel Rey', 'hoja', precio, 0, peso,
      { m2: M2[med], desc: `${desc} (${uso}) · ${med} pies`, panelRey: true });
  });

  /* ---------- PERFILES METÁLICOS (PerfiRey, Panel Rey) 3.05 m ---------- */
  const perf = [
    ['POS41-26', 'Poste metálico 4.10 cm cal. 26 · 3.05 m', 54, 1.0],
    ['POS63-26', 'Poste metálico 6.35 cm cal. 26 · 3.05 m', 64, 1.3],
    ['POS92-26', 'Poste metálico 9.20 cm cal. 26 · 3.05 m', 88, 1.7],
    ['POS63-22', 'Poste metálico 6.35 cm cal. 22 · 3.05 m', 108, 2.1],
    ['POS63-20', 'Poste metálico 6.35 cm cal. 20 · 3.05 m', 135, 2.6],
    ['POS92-20', 'Poste metálico 9.20 cm cal. 20 · 3.05 m', 178, 3.3],
    ['POSFAC-20', 'Poste fachada 6.35 cm cal. 20 · 3.05 m', 149, 2.8],
    ['POSVIG-20', 'Poste viga 6.35 cm cal. 20 · 3.05 m', 169, 3.0],
    ['CAN41-26', 'Canal de amarre 4.10 cm cal. 26 · 3.05 m', 46, 0.9],
    ['CAN63-26', 'Canal de amarre 6.35 cm cal. 26 · 3.05 m', 54, 1.1],
    ['CAN92-26', 'Canal de amarre 9.20 cm cal. 26 · 3.05 m', 74, 1.5],
    ['CAN63-20', 'Canal de carga 6.35 cm cal. 20 · 3.05 m', 118, 2.3],
    ['LIST-26', 'Canal listón cal. 26 · 3.05 m', 44, 0.9],
    ['CCAR-22', 'Canaleta de carga 1 1/2" cal. 22 · 3.05 m', 59, 1.4],
    ['AAM-26', 'Ángulo de amarre cal. 26 · 3.05 m', 33, 0.6],
    ['ANGL-20', 'Ángulo L cal. 20 · 3.05 m', 49, 1.2],
    ['ESQ-26', 'Esquinero metálico cal. 26 · 3.05 m', 31, 0.5],
    ['CRES-25', 'Canal resilente cal. 25 · 3.05 m', 57, 0.8],
    ['REBJ-26', 'Reborde J metálico cal. 26 · 3.05 m', 33, 0.5]
  ];
  perf.forEach(([k, nom, pr, kg]) => add('PFR-' + k, nom, 'Perfiles metálicos', 'PerfiRey (Panel Rey)', 'pza', pr, 0, kg, { panelRey: true }));

  /* ---------- PERFILES DE PVC (Vinyl Pro) ---------- */
  [['EC12', 'Entre calle 1/2" (EIFS)', 58], ['EC1', 'Entre calle 1" (EIFS)', 68], ['JC', 'Junta control', 89],
   ['RJ', 'Reborde J PVC', 42], ['ER90', 'Esquinero recto 90°', 39], ['EBN', 'Esquinero bullnose', 52],
   ['ER90A', 'Esquinero recto 90° para arcos', 65], ['EBNA', 'Esquinero bullnose para arcos', 72]]
    .forEach(([k, nom, pr]) => add('VP-' + k, nom + ' · 3.05 m', 'Perfiles de PVC', 'Vinyl Pro', 'pza', pr, 0, 0.3));

  /* ---------- COMPUESTOS Y POLVOS (Panel Rey) ---------- */
  add('PR-PROTEKTO', 'Basecoat Protekto Plus · saco 22.7 kg', 'Compuestos y polvos', 'Panel Rey', 'saco', 399, 0, 22.7, { contenido: 22.7, unidadBase: 'kg', panelRey: true, desc: 'Para uniones, esquinas, molduras y adherir placas de aislamiento.' });
  add('PR-BASEMAX', 'Base Max Basecoat blanco · saco 20 kg', 'Compuestos y polvos', 'Panel Rey', 'saco', 329, 0, 20, { contenido: 20, unidadBase: 'kg', panelRey: true, desc: 'Capa base para fijar malla de fibra de vidrio en paneles exteriores.' });
  add('PR-RMSTD', 'Ready Mix Estándar Plus · cubeta 28 kg', 'Compuestos y polvos', 'Panel Rey', 'cubeta', 369, 0, 28, { contenido: 28, unidadBase: 'kg', panelRey: true, desc: 'Compuesto multiusos listo para usar.' });
  add('PR-RMLIGHT', 'Ready Mix Ultima Light · cubeta 19 L', 'Compuestos y polvos', 'Panel Rey', 'cubeta', 429, 0, 21.8, { contenido: 21.8, unidadBase: 'kg', panelRey: true, desc: '20% más ligero que el compuesto regular.' });
  add('PR-ADPANEL', 'AD Panel adhesivo · saco 25 kg', 'Compuestos y polvos', 'Panel Rey', 'saco', 249, 0, 25, { contenido: 25, unidadBase: 'kg', panelRey: true, desc: 'Adhesivo para pegar panel sobre mampostería.' });
  [5, 20, 45, 90].forEach(m => add('PR-EASY' + m, `Easy Set ${m} min · saco 8.1 kg`, 'Compuestos y polvos', 'Panel Rey', 'saco', 149, 0, 8.1, { contenido: 8.1, unidadBase: 'kg', panelRey: true, desc: 'Compuesto de fraguado controlado.' }));

  /* ---------- CINTAS Y AISLAMIENTOS ---------- */
  add('PR-CINTAPAP', 'Cinta de papel 2" · rollo 75 m', 'Cintas y aislamientos', 'Panel Rey', 'rollo', 89, 0, 0.6, { contenido: 75, unidadBase: 'm', panelRey: true });
  add('PR-CINTAMET', 'Cinta metal papel · rollo 30 m', 'Cintas y aislamientos', 'Panel Rey', 'rollo', 315, 0, 1.2, { contenido: 30, unidadBase: 'm', panelRey: true });
  add('PR-CINTAFV', 'Cinta de fibra de vidrio (PermaBase) 4" · rollo 45.7 m', 'Cintas y aislamientos', 'Panel Rey', 'rollo', 289, 0, 0.9, { contenido: 45.7, unidadBase: 'm', panelRey: true });
  add('AIS-LANAMIN', 'Lana mineral placa 2" (paquete)', 'Cintas y aislamientos', 'Genérico', 'paquete', 955, 0, 12);
  add('AIS-TYVEK', 'Tyvek StuccoWrap · rollo 2.74 x 30.5 m', 'Cintas y aislamientos', 'DuPont', 'rollo', 4850, 0, 11, { contenido: 83.6, unidadBase: 'm²' });
  add('AIS-FV', 'Aislamiento termoacústico fibra de vidrio · rollo', 'Cintas y aislamientos', 'Genérico', 'rollo', 1250, 0, 9);
  add('AIS-URSA', 'URSA Glasswool panel enrollado', 'Cintas y aislamientos', 'URSA', 'rollo', 1150, 0, 8);

  /* ---------- HERRAMIENTAS (Panel Rey) ---------- */
  [['CHAINOX', 'Charola de acero inoxidable 12"', 289], ['CHAPLA', 'Charola de plástico 12"', 129],
   ['GB350', 'Herramienta de fijación GB-350', 4890], ['ESCRUDO', 'Escofina de uso rudo', 245], ['ESCOF', 'Escofina', 165],
   ['ESP6', 'Espátula acero inoxidable 6"', 159], ['ESP8', 'Espátula acero inoxidable 8"', 179],
   ['ESP10', 'Espátula acero inoxidable 10"', 199], ['ESP12', 'Espátula acero inoxidable 12"', 225],
   ['ZANCOS', 'Zancos 24"-40"', 3290], ['TIJIZQ', 'Tijera de corte izquierda', 285], ['TIJDER', 'Tijera de corte derecha', 285],
   ['TIJREC', 'Tijera de corte recta', 285], ['SERRO', 'Serrotillo 6 1/2"', 169]]
    .forEach(([k, nom, pr]) => add('PR-H-' + k, nom, 'Herramientas', 'Panel Rey', 'pza', pr, 0, 0.8, { panelRey: true }));

  /* ---------- TORNILLOS Y FIJACIONES (TorniPanel) ---------- */
  const torn = [
    ['CS6X1', 'Tornillo Std cuerda sencilla 6 x 1" · caja 1000', 215, 1000, 2.2],
    ['CS6X118', 'Tornillo Std cuerda sencilla 6 x 1 1/8" · caja 1000', 235, 1000, 2.5],
    ['CS6X158', 'Tornillo Std cuerda sencilla 6 x 1 5/8" · caja 1000', 325, 1000, 3.4],
    ['CS7X2', 'Tornillo Std cuerda sencilla 7 x 2" · caja 1000', 465, 1000, 4.8],
    ['CS8X212', 'Tornillo Std cuerda sencilla 8 x 2 1/2" · caja 1000', 655, 1000, 7.2],
    ['CS8X3', 'Tornillo Std cuerda sencilla 8 x 3" · caja 1000', 785, 1000, 8.6],
    ['FR7X716', 'Tornillo Std Framer 7 x 7/16" · caja 1000', 195, 1000, 1.3],
    ['PBC118', 'Tornillo punta de broca cabeza corneta 6 x 1 1/8" · caja 1000', 295, 1000, 2.6],
    ['PBC158', 'Tornillo punta de broca cabeza corneta 6 x 1 5/8" · caja 1000', 365, 1000, 3.5],
    ['PBC178', 'Tornillo punta de broca cabeza corneta 6 x 1 7/8" · caja 1000', 415, 1000, 4.0],
    ['PBEP8112', 'Tornillo punta de broca cabeza extra plana 8 x 1 1/2" · caja 500', 345, 500, 2.8],
    ['CSEP8X1', 'Tornillo cuerda sencilla cabeza extra plana 8 x 1" · caja 500', 245, 500, 2.0],
    ['PBH1034', 'Tornillo punta de broca cabeza hexagonal 10 x 3/4" · caja 500', 315, 500, 2.6],
    ['PMB8X112', 'Tornillo punta de broca PermaBase 8 x 1 1/2" · caja 500', 395, 500, 2.9]
  ];
  torn.forEach(([k, nom, pr, cont, kg]) => add('TP-' + k, nom, 'Tornillos y fijaciones', 'TorniPanel', 'caja', pr, 0, kg, { contenido: cont, unidadBase: 'pza' }));
  add('TP-CLAVARA', 'Clavo con arandela (fulminante) · caja 100', 'Tornillos y fijaciones', 'TorniPanel', 'caja', 189, 0, 1.0, { contenido: 100, unidadBase: 'pza' });
  add('TP-CARGA', 'Carga carrillera calibre 22 · caja 100', 'Tornillos y fijaciones', 'TorniPanel', 'caja', 159, 0, 0.4, { contenido: 100, unidadBase: 'pza' });
  add('TP-CLACON', 'Clavo para concreto · caja 100', 'Tornillos y fijaciones', 'TorniPanel', 'caja', 95, 0, 0.8, { contenido: 100, unidadBase: 'pza' });
  add('TP-ANGPRE', 'Ángulo premontado con clavo · caja 100', 'Tornillos y fijaciones', 'TorniPanel', 'caja', 489, 0, 2.5, { contenido: 100, unidadBase: 'pza' });
  add('TP-TOGGLE', 'Toggle de resistencia · bolsa 25', 'Tornillos y fijaciones', 'TorniPanel', 'bolsa', 129, 0, 0.3, { contenido: 25, unidadBase: 'pza' });
  add('TP-EZLITE', 'Taquete EZ Ancor Lite (5 kg) · bolsa 25', 'Tornillos y fijaciones', 'TorniPanel', 'bolsa', 119, 0, 0.2, { contenido: 25, unidadBase: 'pza' });
  add('TP-EZPLAS', 'Taquete EZ Ancor Plastic (10 kg) · bolsa 25', 'Tornillos y fijaciones', 'TorniPanel', 'bolsa', 139, 0, 0.2, { contenido: 25, unidadBase: 'pza' });
  add('TP-TAQMAD', 'Taquete de madera · bolsa 100', 'Tornillos y fijaciones', 'TorniPanel', 'bolsa', 79, 0, 0.5, { contenido: 100, unidadBase: 'pza' });
  add('TP-ALAM12', 'Alambre galvanizado cal. 12 · kg', 'Tornillos y fijaciones', 'TorniPanel', 'kg', 52, 0, 1, { unidadBase: 'kg' });
  add('TP-ALAM16', 'Alambre galvanizado cal. 16 · kg', 'Tornillos y fijaciones', 'TorniPanel', 'kg', 58, 0, 1, { unidadBase: 'kg' });

  /* ---------- PLAFONES (TextuRey de Panel Rey · Stabilit) ---------- */
  [['STD', 'Plafón TextuRey Standard 61x61', 42], ['STDGF', 'Plafón TextuRey Standard Gota Fina 61x61', 46], ['CLEAN', 'Plafón Clean Rey (vinílico) 61x61', 69]]
    .forEach(([k, nom, pr]) => add('PR-TX-' + k, nom, 'Plafones', 'TextuRey (Panel Rey)', 'pza', pr, 0, 1.6, { m2: 0.372, panelRey: true }));
  ['Blanco', 'Almendra', 'Gris'].forEach(c => {
    add('STB-GL61-' + c.toUpperCase(), `Plafón Glasliner 61x61 ${c} embozado`, 'Plafones', 'Stabilit', 'pza', 95, 0, 1.2, { m2: 0.372 });
    add('STB-GL122-' + c.toUpperCase(), `Plafón Glasliner 61x122 ${c} embozado`, 'Plafones', 'Stabilit', 'pza', 179, 0, 2.3, { m2: 0.743 });
  });

  /* ---------- ARMSTRONG ---------- */
  [['704', 'Cortega 704', 49], ['1774', 'Dune 1774', 135], ['303', 'Tundra 303', 62], ['1911', 'Ultima 1911', 215],
   ['755', 'Fissured 755', 79], ['705', 'Fissured 705', 72], ['1732', 'Fine Fissured 1732', 98], ['CANYON', 'Canyon', 110],
   ['SOUND', 'Soundscapes', 690], ['3900', 'Optima 3900', 245], ['WOOD', 'Woodworks', 1290], ['686', 'Cleanroom 686', 189],
   ['2820', 'Calla 2820', 229], ['680', 'Mesa 680', 118]]
    .forEach(([k, nom, pr]) => add('ARM-' + k, `Plafón Armstrong ${nom} 61x61`, 'Armstrong plafones', 'Armstrong', 'pza', pr, 0, 1.8, { m2: 0.372 }));
  add('ARM-PRE-TP', 'Suspensión Prelude 15/16" Tee principal 3.66 m', 'Armstrong suspensión', 'Armstrong', 'pza', 89, 0, 1.6);
  add('ARM-PRE-T122', 'Suspensión Prelude 15/16" Tee secundaria 1.22 m', 'Armstrong suspensión', 'Armstrong', 'pza', 29, 0, 0.5);
  add('ARM-PRE-T61', 'Suspensión Prelude 15/16" Tee secundaria 0.61 m', 'Armstrong suspensión', 'Armstrong', 'pza', 16, 0, 0.25);
  add('ARM-PRE-ANG', 'Ángulo perimetral 15/16" · 3.05 m', 'Armstrong suspensión', 'Armstrong', 'pza', 45, 0, 0.6);
  add('ARM-SUP-TP', 'Suspensión Suprafine 9/16" Tee principal 3.66 m', 'Armstrong suspensión', 'Armstrong', 'pza', 115, 0, 1.6);
  add('ARM-SUP-T122', 'Suspensión Suprafine 9/16" Tee secundaria 1.22 m', 'Armstrong suspensión', 'Armstrong', 'pza', 39, 0, 0.5);
  add('ARM-SUP-T61', 'Suspensión Suprafine 9/16" Tee secundaria 0.61 m', 'Armstrong suspensión', 'Armstrong', 'pza', 22, 0, 0.25);
  add('ARM-AXIOM', 'Axiom Classic borde perimetral aluminio · 3.05 m', 'Armstrong suspensión', 'Armstrong', 'pza', 890, 0, 2.0);

  /* ---------- PANEL W ---------- */
  [['ME2', 'Muro estructural 2"', 489], ['ME3', 'Muro estructural 3"', 559], ['ME4', 'Muro estructural 4"', 629],
   ['DV2', 'Divisorio 2"', 429], ['DV3', 'Divisorio 3"', 489], ['DV4', 'Divisorio 4"', 549], ['LO3', 'Losa 3"', 619], ['LO4', 'Losa 4"', 689]]
    .forEach(([k, nom, pr]) => add('PW-' + k, `Panel W ${nom} 1.22x2.44`, 'Panel W', 'Panel W', 'pza', pr, 0, 14, { m2: 2.973 }));

  /* ---------- ACCESORIOS PARA PINTURA (BYP) ---------- */
  [3, 4, 5, 6].forEach(s => add('BYP-REG' + s, `Brocha Regia ${s}"`, 'Accesorios para pintura', 'BYP', 'pza', 45 + s * 12, 0, 0.2));
  [['12', '1/2'], ['1', '1'], ['112', '1 1/2'], ['2', '2'], ['3', '3']].forEach(([k, s], i) => add('BYP-CAM' + k, `Brocha Camelus ${s}"`, 'Accesorios para pintura', 'BYP', 'pza', 22 + i * 10, 0, 0.1));
  [['212', '2 1/2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6']].forEach(([k, s], i) => add('BYP-PRO' + k, `Brocha Profesional ${s}"`, 'Accesorios para pintura', 'BYP', 'pza', 79 + i * 18, 0, 0.2));
  [['FEPOX', 'Felpa para epóxicos 9"', 98], ['CAZUL', 'Cinta azul', 85], ['CMASK', 'Cinta masking', 39], ['PISTS', 'Pistola calafateadora sencilla', 89],
   ['PISTR', 'Pistola calafateadora reforzada', 149], ['MANER', 'Maneral con jaula', 69], ['PLASL', 'Plastiprotector uso ligero', 35],
   ['PLASR', 'Plastiprotector uso rudo', 59], ['CUNAM', 'Cuña de acero con mango', 45], ['CUNAS', 'Cuña de acero sin mango', 32],
   ['FPROF', 'Felpa profesional 9"', 115], ['LIJA', 'Lija de agua', 12], ['FMICRO', 'Felpa microfibra 9"', 105], ['FALTA', 'Felpa alta densidad 9"', 95],
   ['CHA9', 'Charola 9"', 59], ['CHA4', 'Charola 4"', 35], ['FLEX3', 'Flexómetro 3 m', 89], ['ESPRIG', 'Espátula acero rígida', 55],
   ['ESPFLE', 'Espátula acero flexible', 55], ['PSUPER', 'Plástico super protector 10 m²', 49], ['EXTMET', 'Extensión de metal', 129],
   ['CEPIX', 'Cepillo ixtle estándar', 75], ['PALOM', 'Palo de madera', 25], ['FILTRO', 'Filtro de papel', 8], ['ESTOPA', 'Estopa blanca 1 kg', 65]]
    .forEach(([k, nom, pr]) => add('BYP-' + k, nom, 'Accesorios para pintura', 'BYP', 'pza', pr, 0, 0.3));

  /* ---------- SELLADORES (Soudal) ---------- */
  [['ACRY', 'Acryrub', 89], ['ACRYSLC', 'Acryrub SLC', 109], ['SILAC', 'Silicone AC', 115], ['UNIV', 'Universal', 99],
   ['SILS', 'Silirub S', 129], ['SIL2', 'Silirub +2', 139], ['MULTI', 'Multibond', 159], ['FIXALL', 'Fix All Crystal', 189]]
    .forEach(([k, nom, pr]) => add('SOU-' + k, `Sellador Soudal ${nom} · cartucho 300 ml`, 'Selladores', 'Soudal', 'pza', pr, 0, 0.4));

  /* =========================================================
     REGLAS DE LA CALCULADORA (factores por m²)
     tipo 'panel'  -> hojas = caras / m² de la hoja elegida
     factor        -> unidades base por m² (pza, m, kg)
     Basado en la Guía práctica de instalación Panel Rey:
     postes a 61 cm, tornillo de panel a cada 30 cm en postes
     intermedios y 20 cm en extremos. Ajustable por el admin.
     ========================================================= */
  const RULES = [
    {
      id: 'r1', nombre: 'Muro divisorio (2 caras)', icono: 'wall',
      desc: 'Bastidor de poste 6.35 cm cal. 26 a cada 61 cm, panel en ambas caras, altura típica 2.44–3.05 m.',
      merma: 5, caras: 2,
      items: [
        { tipo: 'panel', sku: 'PR-REG12-48', nota: 'Hojas por ambas caras' },
        { sku: 'PFR-POS63-26', factor: 0.62, nota: 'Postes a 61 cm' },
        { sku: 'PFR-CAN63-26', factor: 0.30, nota: 'Canal piso y techo' },
        { sku: 'TP-CS6X1', factor: 30, nota: '≈15 tornillos por m² por cara' },
        { sku: 'TP-FR7X716', factor: 3, nota: 'Unión poste–canal' },
        { sku: 'TP-CLAVARA', factor: 1.4, nota: 'Fijar canal a losa/piso' },
        { sku: 'TP-CARGA', factor: 1.4, nota: 'Una carga por clavo' },
        { sku: 'PR-CINTAPAP', factor: 3, nota: '≈1.5 m de cinta por m² por cara' },
        { sku: 'PR-RMSTD', factor: 2, nota: '≈1 kg de compuesto por m² por cara' }
      ]
    },
    {
      id: 'r2', nombre: 'Muro una cara / recubrimiento', icono: 'panel',
      desc: 'Forro de muro existente o muro de una sola cara con poste 4.10 cm cal. 26.',
      merma: 5, caras: 1,
      items: [
        { tipo: 'panel', sku: 'PR-REG12-48', nota: 'Hojas una cara' },
        { sku: 'PFR-POS41-26', factor: 0.62, nota: 'Postes a 61 cm' },
        { sku: 'PFR-CAN41-26', factor: 0.30, nota: 'Canal piso y techo' },
        { sku: 'TP-CS6X1', factor: 15, nota: '' },
        { sku: 'TP-FR7X716', factor: 3, nota: '' },
        { sku: 'TP-CLAVARA', factor: 1.4, nota: '' },
        { sku: 'TP-CARGA', factor: 1.4, nota: '' },
        { sku: 'PR-CINTAPAP', factor: 1.5, nota: '' },
        { sku: 'PR-RMSTD', factor: 1, nota: '' }
      ]
    },
    {
      id: 'r3', nombre: 'Plafón corrido de tablaroca', icono: 'ceiling',
      desc: 'Canaleta de carga a cada 1.22 m, canal listón a cada 61 cm, colgantes de alambre a cada 1.22 m.',
      merma: 7, caras: 1,
      items: [
        { tipo: 'panel', sku: 'PR-CEI12-48', nota: 'Panel para plafón' },
        { sku: 'PFR-LIST-26', factor: 0.55, nota: 'Canal listón a 61 cm' },
        { sku: 'PFR-CCAR-22', factor: 0.30, nota: 'Canaleta de carga a 1.22 m' },
        { sku: 'PFR-AAM-26', factor: 0.15, nota: 'Perimetral (varía con la forma del cuarto)' },
        { sku: 'TP-ALAM12', factor: 0.08, nota: 'Colgantes cal. 12' },
        { sku: 'TP-ALAM16', factor: 0.03, nota: 'Amarres cal. 16' },
        { sku: 'TP-CS6X1', factor: 18, nota: '' },
        { sku: 'TP-CLAVARA', factor: 0.9, nota: 'Anclaje de colgantes y perímetro' },
        { sku: 'TP-CARGA', factor: 0.9, nota: '' },
        { sku: 'PR-CINTAPAP', factor: 1.5, nota: '' },
        { sku: 'PR-RMSTD', factor: 1, nota: '' }
      ]
    },
    {
      id: 'r4', nombre: 'Plafón reticular 61x61 (Armstrong)', icono: 'grid',
      desc: 'Suspensión Prelude 15/16": tee principal a 1.22 m, tees secundarias de 1.22 y 0.61 m.',
      merma: 3, caras: 1,
      items: [
        { tipo: 'panel', sku: 'ARM-704', nota: 'Plafones 61x61 (2.69 por m²)' },
        { sku: 'ARM-PRE-TP', factor: 0.23, nota: 'Tee principal 3.66 m' },
        { sku: 'ARM-PRE-T122', factor: 1.35, nota: 'Tee 1.22 m' },
        { sku: 'ARM-PRE-T61', factor: 1.35, nota: 'Tee 0.61 m' },
        { sku: 'ARM-PRE-ANG', factor: 0.15, nota: 'Perimetral (varía con la forma del cuarto)' },
        { sku: 'TP-ALAM12', factor: 0.07, nota: 'Colgantes' },
        { sku: 'TP-CLAVARA', factor: 0.8, nota: '' },
        { sku: 'TP-CARGA', factor: 0.8, nota: '' }
      ]
    },
    {
      id: 'r5', nombre: 'Fachada / muro exterior PermaBase', icono: 'building',
      desc: 'Poste fachada cal. 20 a cada 40.6 cm, Tyvek, PermaBase, malla y Base Max.',
      merma: 7, caras: 1,
      items: [
        { tipo: 'panel', sku: 'PR-PMB12-48', nota: 'Panel de cemento' },
        { sku: 'PFR-POSFAC-20', factor: 0.95, nota: 'Postes a 40.6 cm' },
        { sku: 'PFR-CAN63-20', factor: 0.30, nota: 'Canal de carga piso y techo' },
        { sku: 'AIS-TYVEK', factor: 1.1, nota: 'Barrera de viento y agua' },
        { sku: 'TP-PMB8X112', factor: 20, nota: 'Tornillo PermaBase' },
        { sku: 'TP-PBEP8112', factor: 4, nota: 'Unión de bastidor cal. 20' },
        { sku: 'TP-CLAVARA', factor: 1.6, nota: '' },
        { sku: 'TP-CARGA', factor: 1.6, nota: '' },
        { sku: 'PR-CINTAFV', factor: 1.6, nota: 'Malla en juntas' },
        { sku: 'PR-BASEMAX', factor: 4.5, nota: '≈4.5 kg/m² basecoat' }
      ]
    }
  ];

  /* ---------- ZONAS (CDMX y zona metropolitana) ---------- */
  const ZONES = [
    { id: 'z1', nombre: 'Centro (Cuauhtémoc)', lat: 19.4326, lng: -99.1450, color: '#0A5A9C' },
    { id: 'z2', nombre: 'Norte (Azcapotzalco / GAM)', lat: 19.4930, lng: -99.1380, color: '#E0662B' },
    { id: 'z3', nombre: 'Poniente (Miguel Hidalgo / Álvaro Obregón)', lat: 19.4050, lng: -99.2000, color: '#2E9E5B' },
    { id: 'z4', nombre: 'Santa Fe / Cuajimalpa', lat: 19.3620, lng: -99.2700, color: '#8A4FBF' },
    { id: 'z5', nombre: 'Benito Juárez', lat: 19.3800, lng: -99.1620, color: '#D4A017' },
    { id: 'z6', nombre: 'Sur (Coyoacán / Tlalpan)', lat: 19.3050, lng: -99.1650, color: '#C0392B' },
    { id: 'z7', nombre: 'Oriente (Iztapalapa / Iztacalco / V. Carranza)', lat: 19.3700, lng: -99.0750, color: '#16A0B5' },
    { id: 'z8', nombre: 'Xochimilco / Tláhuac', lat: 19.2700, lng: -99.0600, color: '#7F8C2B' },
    { id: 'z9', nombre: 'Naucalpan / Tlalnepantla', lat: 19.5250, lng: -99.2200, color: '#B5476F' },
    { id: 'z10', nombre: 'Ecatepec / Tecámac', lat: 19.6000, lng: -99.0400, color: '#4F6D7A' },
    { id: 'z11', nombre: 'Neza / Chalco / Los Reyes', lat: 19.3950, lng: -98.9950, color: '#A0522D' },
    { id: 'z12', nombre: 'Cuautitlán / Tultitlán / Izcalli', lat: 19.6600, lng: -99.1900, color: '#2C3E91' }
  ];

  /* ---------- VEHÍCULOS PARA FLETE ---------- */
  const VEHICLES = [
    { id: 'v1', nombre: 'Camioneta 1.5 t', capacidad: 1500, costoKm: 9, salida: 350, activo: true },
    { id: 'v2', nombre: 'Camión 3.5 t', capacidad: 3500, costoKm: 14, salida: 600, activo: true },
    { id: 'v3', nombre: 'Rabón 8 t', capacidad: 8000, costoKm: 22, salida: 1100, activo: true },
    { id: 'v4', nombre: 'Tortón 14 t', capacidad: 14000, costoKm: 30, salida: 1600, activo: true }
  ];

  /* ---------- INDUSTRIAS (peso para el score) ---------- */
  const INDUSTRIES = [
    { id: 'i1', nombre: 'Constructora', peso: 1.0 },
    { id: 'i2', nombre: 'Desarrollador inmobiliario', peso: 1.0 },
    { id: 'i3', nombre: 'Contratista / instalador de tablaroca', peso: 0.85 },
    { id: 'i4', nombre: 'Ferretería / revendedor', peso: 0.8 },
    { id: 'i5', nombre: 'Arquitecto / despacho de diseño', peso: 0.7 },
    { id: 'i6', nombre: 'Gobierno / licitación', peso: 0.6 },
    { id: 'i7', nombre: 'Corporativo / mantenimiento', peso: 0.65 },
    { id: 'i8', nombre: 'Particular', peso: 0.3 }
  ];

  const SETTINGS = {
    id: 'main',
    empresa: 'Distribuidora de Plafones y Paneles de Yeso, S.A. de C.V.',
    corto: 'DPP',
    rfc: '',
    direccion: 'Sor Juana 44, Sta. Ma. la Ribera, CDMX',
    telefonos: '55 5027-0709 / 55 5541-6293',
    email: '',
    web: 'www.dpp.mx',
    redes: '@dpplafones',
    iva: 16,
    vigencia: 15,
    diasSeguimiento: 2,
    condiciones: 'Precios en pesos mexicanos más IVA. Sujetos a cambio sin previo aviso y a disponibilidad de inventario. Flete según zona de entrega. Descarga a pie de camión. Material no tiene cambios ni devoluciones una vez entregado.',
    bodegaLat: 19.4497, bodegaLng: -99.1600,
    factorCarretera: 1.4, velocidad: 20, minParada: 25,
    fleteGratisDesde: 30000, margenFlete: 10, maniobraTon: 120,
    margenMinimo: 12,
    tier: { A: 1.5, B: 1.0, C: 0.5 },
    supaUrl: '', supaKey: ''
  };

  window.DPP_SEED = { products: P, rules: RULES, zones: ZONES, vehicles: VEHICLES, industries: INDUSTRIES, settings: SETTINGS };
})();
