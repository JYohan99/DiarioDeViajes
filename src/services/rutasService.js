// ─────────────────────────────────────────
// Configuración de modos de transporte
// ─────────────────────────────────────────

export const MODOS_TRANSPORTE = {
  caminando: {
    label: 'Caminando',
    emoji: '🚶',
    color: '#B0BEC5',
    lineaDash: true,
    osrmPerfil: 'foot',
    calleReal: true,
  },
  bicicleta: {
    label: 'Bicicleta',
    emoji: '🚲',
    color: '#8D7B3A',
    lineaDash: false,
    osrmPerfil: 'bike',
    calleReal: true,
  },
  auto: {
    label: 'Auto',
    emoji: '🚗',
    color: '#2E7D32',
    lineaDash: false,
    osrmPerfil: 'car',
    calleReal: true,
  },
  transporte: {
    label: 'Transporte público',
    emoji: '🚌',
    color: '#7B4B2A',
    lineaDash: false,
    osrmPerfil: 'car',
    calleReal: true,
  },
  barco: {
    label: 'Barco',
    emoji: '⛵',
    color: '#1565C0',
    lineaDash: false,
    osrmPerfil: null,
    calleReal: false,
  },
  avion: {
    label: 'Avión',
    emoji: '✈️',
    color: '#00838F',
    lineaDash: false,
    osrmPerfil: null,
    calleReal: false,
  },
};

// ─────────────────────────────────────────
// OSRM — routing por calles reales
// ─────────────────────────────────────────

const OSRM_BASE = 'https://router.project-osrm.org/route/v1';

const calcularTramoOSRM = async (origen, destino, perfil) => {
  try {
    const url =
      `${OSRM_BASE}/${perfil}/` +
      `${origen[0]},${origen[1]};${destino[0]},${destino[1]}` +
      `?overview=full&geometries=geojson`;

    const respuesta = await fetch(url);
    const datos = await respuesta.json();

    if (datos.code === 'Ok' && datos.routes?.length > 0) {
      return datos.routes[0].geometry.coordinates;
    }
    return [origen, destino];
  } catch (e) {
    return [origen, destino];
  }
};

const calcularTramoRecto = (origen, destino) => [origen, destino];

const calcularTramoParabola = (origen, destino, pasos = 24) => {
  const puntos = [];
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos;
    const lng = origen[0] + (destino[0] - origen[0]) * t;
    const lat = origen[1] + (destino[1] - origen[1]) * t;
    const distancia = Math.sqrt(
      Math.pow(destino[0] - origen[0], 2) + Math.pow(destino[1] - origen[1], 2),
    );
    const alturaMax = distancia * 0.18;
    const arco = alturaMax * Math.sin(Math.PI * t);
    puntos.push([lng, lat + arco]);
  }
  return puntos;
};

export const calcularTramos = async puntos => {
  if (!puntos || puntos.length < 2) return [];
  const tramos = [];

  for (let i = 0; i < puntos.length - 1; i++) {
    const origen = puntos[i].coordenadas;
    const destino = puntos[i + 1].coordenadas;
    const tipo = puntos[i].transporteHaciaSiguiente || 'auto';
    const modo = MODOS_TRANSPORTE[tipo];

    let coordenadasTramo;
    if (modo.calleReal) {
      coordenadasTramo = await calcularTramoOSRM(
        origen,
        destino,
        modo.osrmPerfil,
      );
    } else if (tipo === 'avion') {
      coordenadasTramo = calcularTramoParabola(origen, destino);
    } else {
      coordenadasTramo = calcularTramoRecto(origen, destino);
    }

    tramos.push({
      id: `tramo_${i}`,
      tipo,
      color: modo.color,
      lineaDash: modo.lineaDash,
      coordenadas: coordenadasTramo,
    });
  }

  return tramos;
};
