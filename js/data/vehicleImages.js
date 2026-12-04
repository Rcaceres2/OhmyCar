const TYPE_IMAGE = {
  'Sedán': 'sedan.svg',
  'Hatchback': 'hatchback.svg',
  'SUV': 'suv.svg',
  'Camioneta': 'pickup.svg',
  'Van': 'van.svg',
  'Motocicleta': 'motorcycle.svg',
  'Deportivo': 'sport.svg',
};

const MODEL_IMAGES = {
  toyota: {
    corolla: 'toyota/corolla.webp',
    camry: 'toyota/camry.webp',
    hilux: 'toyota/hilux.jpg',
  },
  honda: {
    civic: 'honda/civic.webp',
    accord: 'honda/accord.jpg',
    crv: 'honda/crv.webp',
  },
  ford: {
    focus: 'ford/focus.jpg',
    f150: 'ford/f-150.jpg',
    explorer: 'ford/explorer.webp',
  },
  chevrolet: {
    aveo: 'chevrolet/aveo.jpg',
    cruze: 'chevrolet/cruze.webp',
    silverado: 'chevrolet/silverado.jpg',
  },
  nissan: {
    versa: 'nissan/versa.webp',
    sentra: 'nissan/sentra.webp',
    frontier: 'nissan/frontier.webp',
  },
  hyundai: {
    accent: 'hyundai/accent.jpg',
    elantra: 'hyundai/elantra.webp',
    tucson: 'hyundai/tucson.webp',
  },
  kia: {
    rio: 'kia/rio.webp',
    cerato: 'kia/cerato.jpg',
    sportage: 'kia/sportage.jpg',
  },
  jeep: {
    renegade: 'jeep/renegade.webp',
    compass: 'jeep/compass.jpg',
    wrangler: 'jeep/wrangler.jpg',
  },
  mitsubishi: {
    lancer: 'mitsubishi/lancer.webp',
    montero: 'mitsubishi/montero.jpg',
    l200: 'mitsubishi/l200.jpg',
  },
  suzuki: {
    swift: 'suzuki/swift.webp',
    vitara: 'suzuki/vitara.jpg',
    jimny: 'suzuki/jimmy.webp',
  },
  fiat: {
    mobi: 'fiat/mobi.jpg',
    argo: 'fiat/argo.jpg',
    cronos: 'fiat/cronos.jpg',
  },
  volkswagen: {
    gol: 'volkswagen/gol.jpg',
    jetta: 'volkswagen/jetta.jpg',
    tiguan: 'volkswagen/tiguan.jpg',
  },
  renault: {
    logan: 'renault/logan.jpg',
    sandero: 'renault/sandero.jpg',
    duster: 'renault/duster.jpg',
  },
  peugeot: {
    208: 'pt/208.jpg',
    308: 'pt/308.jpg',
    3008: 'pt/3008.webp',
  },
};

const normalize = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]/g, '');

export function modelImageFor(brand, model) {
  const models = MODEL_IMAGES[normalize(brand)];
  const relative = models?.[normalize(model)];
  return relative ? `./assets/vehicles/${relative}` : null;
}

export function vehicleImageFor({ brand, model, type } = {}) {
  return modelImageFor(brand, model)
    || `./assets/vehicles/${TYPE_IMAGE[type] || 'sedan.svg'}`;
}
