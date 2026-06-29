import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE_FOTOS = 'fotos';
const CLAVE_RUTAS = 'rutas';
const CLAVE_VIAJES = 'viajes';

// ─────────────────────────────────────────
// FOTOS — sin cambios
// ─────────────────────────────────────────

export const guardarFoto = async foto => {
  try {
    const datos = await AsyncStorage.getItem(CLAVE_FOTOS);
    const fotos = datos ? JSON.parse(datos) : [];
    const nombre = foto.fileName || `foto_${Date.now()}`;
    const duplicado = fotos.find(f => f.nombre === nombre);
    if (duplicado) return { exito: false, mensaje: 'La foto ya existe' };
    const nuevaFoto = {
      id: Date.now().toString(),
      uri: foto.uri,
      nombre,
      fecha: new Date().toISOString(),
      ancho: foto.width,
      alto: foto.height,
      gps: null,
      descripcion: '',
    };
    const actualizadas = [...fotos, nuevaFoto];
    await AsyncStorage.setItem(CLAVE_FOTOS, JSON.stringify(actualizadas));
    return { exito: true, foto: nuevaFoto };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

export const obtenerFotos = async () => {
  try {
    const datos = await AsyncStorage.getItem(CLAVE_FOTOS);
    return datos ? JSON.parse(datos) : [];
  } catch (e) {
    return [];
  }
};

export const eliminarFotos = async ids => {
  try {
    const fotos = await obtenerFotos();
    const actualizadas = fotos.filter(f => !ids.includes(f.id));
    await AsyncStorage.setItem(CLAVE_FOTOS, JSON.stringify(actualizadas));
    return { exito: true };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

export const actualizarFoto = async (id, cambios) => {
  try {
    const fotos = await obtenerFotos();
    const actualizadas = fotos.map(f =>
      f.id === id ? { ...f, ...cambios } : f,
    );
    await AsyncStorage.setItem(CLAVE_FOTOS, JSON.stringify(actualizadas));
    return { exito: true };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

export const asignarGPSEnLote = async (ids, gps) => {
  try {
    const fotos = await obtenerFotos();
    const actualizadas = fotos.map(f =>
      ids.includes(f.id) ? { ...f, gps } : f,
    );
    await AsyncStorage.setItem(CLAVE_FOTOS, JSON.stringify(actualizadas));
    return { exito: true };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

// ─────────────────────────────────────────
// RUTAS — sin cambios
// ─────────────────────────────────────────

export const obtenerRutas = async () => {
  try {
    const datos = await AsyncStorage.getItem(CLAVE_RUTAS);
    return datos ? JSON.parse(datos) : [];
  } catch (e) {
    return [];
  }
};

export const guardarRuta = async ruta => {
  try {
    const rutas = await obtenerRutas();
    const contador = rutas.length + 1;
    const nuevaRuta = {
      id: Date.now().toString(),
      nombre: ruta.nombre?.trim() || `Ruta ${contador}`,
      visible: true,
      creadaEn: new Date().toISOString(),
      puntos: ruta.puntos,
      tramos: ruta.tramos,
    };
    const actualizadas = [...rutas, nuevaRuta];
    await AsyncStorage.setItem(CLAVE_RUTAS, JSON.stringify(actualizadas));
    return { exito: true, ruta: nuevaRuta };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

export const actualizarRuta = async (id, cambios) => {
  try {
    const rutas = await obtenerRutas();
    const actualizadas = rutas.map(r =>
      r.id === id ? { ...r, ...cambios } : r,
    );
    await AsyncStorage.setItem(CLAVE_RUTAS, JSON.stringify(actualizadas));
    return { exito: true };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

export const eliminarRuta = async id => {
  try {
    const rutas = await obtenerRutas();
    const actualizadas = rutas.filter(r => r.id !== id);
    await AsyncStorage.setItem(CLAVE_RUTAS, JSON.stringify(actualizadas));
    return { exito: true };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

export const toggleVisibilidadRuta = async id => {
  try {
    const rutas = await obtenerRutas();
    const actualizadas = rutas.map(r =>
      r.id === id ? { ...r, visible: !r.visible } : r,
    );
    await AsyncStorage.setItem(CLAVE_RUTAS, JSON.stringify(actualizadas));
    return { exito: true };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

// ─────────────────────────────────────────
// VIAJES
// ─────────────────────────────────────────

export const obtenerViajes = async () => {
  try {
    const datos = await AsyncStorage.getItem(CLAVE_VIAJES);
    return datos ? JSON.parse(datos) : [];
  } catch (e) {
    return [];
  }
};

export const guardarViaje = async viaje => {
  try {
    const viajes = await obtenerViajes();
    const nuevoViaje = {
      id: Date.now().toString(),
      nombre: viaje.nombre?.trim() || `Viaje ${viajes.length + 1}`,
      descripcion: viaje.descripcion?.trim() || '',
      fecha: viaje.fecha || new Date().toISOString().split('T')[0],
      visible: true,
      creadoEn: new Date().toISOString(),
      rutaIds: viaje.rutaIds || [],
      // fotos: [{ fotoId, rutaId, puntoIdx }]
      fotos: viaje.fotos || [],
    };
    const actualizados = [...viajes, nuevoViaje];
    await AsyncStorage.setItem(CLAVE_VIAJES, JSON.stringify(actualizados));
    return { exito: true, viaje: nuevoViaje };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

export const actualizarViaje = async (id, cambios) => {
  try {
    const viajes = await obtenerViajes();
    const actualizados = viajes.map(v =>
      v.id === id ? { ...v, ...cambios } : v,
    );
    await AsyncStorage.setItem(CLAVE_VIAJES, JSON.stringify(actualizados));
    return { exito: true };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

export const eliminarViaje = async id => {
  try {
    const viajes = await obtenerViajes();
    const actualizados = viajes.filter(v => v.id !== id);
    await AsyncStorage.setItem(CLAVE_VIAJES, JSON.stringify(actualizados));
    return { exito: true };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

export const toggleVisibilidadViaje = async id => {
  try {
    const viajes = await obtenerViajes();
    const actualizados = viajes.map(v =>
      v.id === id ? { ...v, visible: !v.visible } : v,
    );
    await AsyncStorage.setItem(CLAVE_VIAJES, JSON.stringify(actualizados));
    return { exito: true };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

// Agrega fotos a un viaje. Si la foto ya pertenece a otro viaje, la desvincula primero.
export const agregarFotosAViaje = async (viajeId, nuevasFotos) => {
  try {
    const viajes = await obtenerViajes();

    // Desanclar las fotos de cualquier viaje donde ya estén
    const fotoIds = nuevasFotos.map(f => f.fotoId);
    const viajesLimpios = viajes.map(v => ({
      ...v,
      fotos: v.fotos.filter(f => !fotoIds.includes(f.fotoId)),
    }));

    // Agregarlas al viaje destino
    const actualizados = viajesLimpios.map(v =>
      v.id === viajeId ? { ...v, fotos: [...v.fotos, ...nuevasFotos] } : v,
    );

    await AsyncStorage.setItem(CLAVE_VIAJES, JSON.stringify(actualizados));
    return { exito: true };
  } catch (e) {
    return { exito: false, mensaje: e.message };
  }
};

// Obtiene el viaje al que pertenece una foto (o null)
export const obtenerViajeDeFoto = async fotoId => {
  try {
    const viajes = await obtenerViajes();
    return viajes.find(v => v.fotos.some(f => f.fotoId === fotoId)) || null;
  } catch (e) {
    return null;
  }
};
