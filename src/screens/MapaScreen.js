import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  PermissionsAndroid,
  Platform,
  Text,
  TouchableOpacity,
} from 'react-native';
import {
  Map,
  Camera,
  GeoJSONSource,
  Layer,
} from '@maplibre/maplibre-react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFocusEffect } from '@react-navigation/native';
import {
  obtenerFotos,
  obtenerRutas,
  guardarRuta,
  actualizarRuta,
  eliminarRuta,
  toggleVisibilidadRuta,
  obtenerViajes,
  guardarViaje,
  actualizarViaje,
  eliminarViaje,
  toggleVisibilidadViaje,
} from '../services/almacenamiento';
import { colors, fuentes } from '../theme';
import VisorFotos from '../components/galeria/VisorFotos';
import EditorRuta from '../components/rutas/EditorRuta';
import PanelRutas from '../components/rutas/PanelRutas';
import EditorViaje from '../components/viajes/EditorViaje';
import PanelViajes from '../components/viajes/PanelViajes';

const ESTILO_MAPA = 'https://tiles.openfreemap.org/styles/liberty';

const GEOJSON_VACIO = { type: 'FeatureCollection', features: [] };

export default function MapaScreen({ navigation }) {
  // Fotos
  const [marcadores, setMarcadores] = useState([]);
  const [visorVisible, setVisorVisible] = useState(false);
  const [fotosVisor, setFotosVisor] = useState([]);
  const [indiceVisor, setIndiceVisor] = useState(0);

  // Rutas
  const [rutas, setRutas] = useState([]);
  const [panelRutasAbierto, setPanelRutasAbierto] = useState(false);
  const [editorRutaVisible, setEditorRutaVisible] = useState(false);
  const [rutaEditando, setRutaEditando] = useState(null);

  // Viajes
  const [viajes, setViajes] = useState([]);
  const [panelViajesAbierto, setPanelViajesAbierto] = useState(false);
  const [editorViajeVisible, setEditorViajeVisible] = useState(false);
  const [viajeEditando, setViajeEditando] = useState(null);

  // Visibilidad general
  const [mostrarFotos, setMostrarFotos] = useState(true);
  const [mostrarRutas, setMostrarRutas] = useState(true);
  const [mostrarViajes, setMostrarViajes] = useState(true);

  useFocusEffect(
    useCallback(() => {
      cargarFotos();
      cargarRutas();
      cargarViajes();
    }, []),
  );

  useEffect(() => {
    solicitarPermisos();
  }, []);

  const solicitarPermisos = async () => {
    if (Platform.OS === 'android') {
      await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      );
    }
  };

  // ── Carga ──────────────────────────────────────

  const cargarFotos = async () => {
    const todas = await obtenerFotos();
    const conGPS = todas.filter(f => f.gps && f.gps.lat && f.gps.lon);
    const grupos = {};
    conGPS.forEach(f => {
      const clave = `${f.gps.lat}_${f.gps.lon}`;
      if (!grupos[clave]) grupos[clave] = [];
      grupos[clave].push(f);
    });
    setMarcadores(
      Object.values(grupos).map(grupo => ({
        id: grupo[0].id,
        // todos los IDs del grupo para detectar pertenencia a viaje
        fotoIds: grupo.map(f => f.id),
        lat: grupo[0].gps.lat,
        lon: grupo[0].gps.lon,
        cantidad: grupo.length,
        fotos: grupo,
      })),
    );
  };

  const cargarRutas = async () => {
    const datos = await obtenerRutas();
    setRutas(datos);
  };

  const cargarViajes = async () => {
    const datos = await obtenerViajes();
    setViajes(datos);
  };

  // ── Lógica de visibilidad ──────────────────────

  // Viajes con switch ON en el panel
  const viajesActivos = viajes.filter(v => v.visible);

  // IDs de rutas que pertenecen a viajes activos
  const rutaIdsDeViajesActivos = new Set(
    viajesActivos.flatMap(v => v.rutaIds || []),
  );

  // IDs de fotos que pertenecen a viajes activos
  // viaje.fotos es [{ fotoId, rutaId, puntoIdx }]
  const fotoIdsDeViajesActivos = new Set(
    viajesActivos.flatMap(v => (v.fotos || []).map(f => f.fotoId)),
  );

  // Un marcador pertenece a un viaje activo si CUALQUIERA de sus fotos está en el viaje
  const enViajeActivo = m =>
    (m.fotoIds || []).some(id => fotoIdsDeViajesActivos.has(id));

  // Fotos normales: mostrarFotos ON y no pertenecen a viaje activo
  const marcadoresNormales = marcadores.filter(
    m => mostrarFotos && !enViajeActivo(m),
  );

  // Fotos de viaje activo: mostrarViajes ON, con estilo diferente
  const marcadoresViaje = marcadores.filter(
    m => mostrarViajes && enViajeActivo(m),
  );

  // Rutas: visibles si (mostrarRutas ON y switch individual ON)
  // O si pertenecen a un viaje activo y mostrarViajes ON
  const rutasMostrar = rutas.filter(r => {
    const enViaje = rutaIdsDeViajesActivos.has(r.id) && mostrarViajes;
    const normal = mostrarRutas && r.visible;
    return normal || enViaje;
  });

  // ── GeoJSON fotos ──────────────────────────────

  const geoJSONFotosNormales = {
    type: 'FeatureCollection',
    features: marcadoresNormales.map(m => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [m.lon, m.lat] },
      properties: { id: m.id, cantidad: m.cantidad },
    })),
  };

  const geoJSONFotosViaje = {
    type: 'FeatureCollection',
    features: marcadoresViaje.map(m => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [m.lon, m.lat] },
      properties: { id: m.id, cantidad: m.cantidad },
    })),
  };

  // ── GeoJSON rutas ──────────────────────────────

  const featuresLineasSolidas = [];
  const featuresLineasDash = [];
  const featuresCambio = [];
  const featuresPuntosRuta = [];

  rutasMostrar.forEach(ruta => {
    ruta.tramos?.forEach(tramo => {
      const feat = {
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: tramo.coordenadas },
        properties: { color: tramo.color },
      };
      tramo.lineaDash
        ? featuresLineasDash.push(feat)
        : featuresLineasSolidas.push(feat);
    });

    ruta.puntos?.forEach((punto, idx) => {
      const esPrimero = idx === 0;
      const esUltimo = idx === ruta.puntos.length - 1;
      if (!esPrimero && !esUltimo) {
        featuresCambio.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: punto.coordenadas },
          properties: {
            indice: idx + 1,
            colorEntrada: ruta.tramos?.[idx - 1]?.color || colors.primario,
            colorSalida: ruta.tramos?.[idx]?.color || colors.primario,
          },
        });
      }
      if (esPrimero || esUltimo) {
        featuresPuntosRuta.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: punto.coordenadas },
          properties: {
            indice: idx + 1,
            color: esPrimero
              ? ruta.tramos?.[0]?.color || colors.primario
              : ruta.tramos?.[ruta.tramos.length - 1]?.color || colors.primario,
          },
        });
      }
    });
  });

  // Siempre pasamos un GeoJSON aunque esté vacío — evita que MapLibre
  // desmonte y remonte el source, lo que causaba que los números desaparecieran
  const geoJSONSolidas = {
    type: 'FeatureCollection',
    features: featuresLineasSolidas,
  };
  const geoJSONDash = {
    type: 'FeatureCollection',
    features: featuresLineasDash,
  };
  const geoJSONCambios = {
    type: 'FeatureCollection',
    features: featuresCambio,
  };
  const geoJSONPuntos = {
    type: 'FeatureCollection',
    features: featuresPuntosRuta,
  };

  // ── Contadores ─────────────────────────────────

  const totalFotos = marcadores.reduce((acc, m) => acc + m.cantidad, 0);
  const totalRutas = rutas.length;
  const totalViajes = viajes.length;

  // ── Paneles ────────────────────────────────────

  const togglePanelRutas = () => {
    setPanelViajesAbierto(false);
    setPanelRutasAbierto(prev => !prev);
  };

  const togglePanelViajes = () => {
    setPanelRutasAbierto(false);
    setPanelViajesAbierto(prev => !prev);
  };

  // ── Acciones fotos ─────────────────────────────

  const onPressMarcador = e => {
    try {
      const features = e?.nativeEvent?.features;
      if (features && features.length > 0) {
        const id = features[0]?.properties?.id;
        if (id) {
          const marcador = marcadores.find(m => m.id === id);
          if (marcador) {
            setFotosVisor(marcador.fotos);
            setIndiceVisor(0);
            setVisorVisible(true);
          }
        }
      }
    } catch (err) {}
  };

  // ── Acciones rutas ─────────────────────────────

  const onGuardarRuta = async rutaDatos => {
    if (rutaEditando) {
      await actualizarRuta(rutaEditando.id, {
        nombre: rutaDatos.nombre,
        puntos: rutaDatos.puntos,
        tramos: rutaDatos.tramos,
      });
    } else {
      await guardarRuta(rutaDatos);
    }
    setEditorRutaVisible(false);
    setRutaEditando(null);
    cargarRutas();
  };

  const onNuevaRuta = () => {
    setPanelRutasAbierto(false);
    setRutaEditando(null);
    setEditorRutaVisible(true);
  };

  const onEditarRuta = ruta => {
    setPanelRutasAbierto(false);
    setRutaEditando(ruta);
    setEditorRutaVisible(true);
  };

  const onEliminarRuta = async id => {
    await eliminarRuta(id);
    cargarRutas();
  };

  const onToggleVisibilidadRuta = async id => {
    await toggleVisibilidadRuta(id);
    cargarRutas();
  };

  // ── Acciones viajes ────────────────────────────

  const onVerViaje = viaje => {
    setPanelViajesAbierto(false);
    navigation.navigate('ViajeScreen', { viaje });
  };

  const onGuardarViaje = async viajeDatos => {
    if (viajeEditando) {
      await actualizarViaje(viajeEditando.id, viajeDatos);
    } else {
      await guardarViaje(viajeDatos);
    }
    setEditorViajeVisible(false);
    setViajeEditando(null);
    cargarViajes();
    cargarRutas();
  };

  const onNuevoViaje = () => {
    setPanelViajesAbierto(false);
    setViajeEditando(null);
    setEditorViajeVisible(true);
  };

  const onEditarViaje = viaje => {
    setPanelViajesAbierto(false);
    setViajeEditando(viaje);
    setEditorViajeVisible(true);
  };

  const onEliminarViaje = async id => {
    await eliminarViaje(id);
    cargarViajes();
  };

  const onToggleVisibilidadViaje = async id => {
    await toggleVisibilidadViaje(id);
    cargarViajes();
  };

  return (
    <GestureHandlerRootView style={estilos.contenedor}>
      <Map
        style={estilos.mapa}
        mapStyle={ESTILO_MAPA}
        logoEnabled={false}
        attributionEnabled={false}
      >
        <Camera zoom={4} center={[-56.1645, -34.9011]} />

        {/* Líneas sólidas — siempre montado, datos vacíos cuando no hay */}
        <GeoJSONSource id="rutasSolidas" data={geoJSONSolidas}>
          <Layer
            id="rutasSolidasLinea"
            type="line"
            paint={{
              'line-color': ['get', 'color'],
              'line-width': 4,
              'line-opacity': 0.9,
            }}
            layout={{ 'line-join': 'round', 'line-cap': 'round' }}
          />
        </GeoJSONSource>

        {/* Líneas punteadas — siempre montado */}
        <GeoJSONSource id="rutasDash" data={geoJSONDash}>
          <Layer
            id="rutasDashLinea"
            type="line"
            paint={{
              'line-color': ['get', 'color'],
              'line-width': 3,
              'line-opacity': 0.85,
              'line-dasharray': [2, 3],
            }}
            layout={{ 'line-join': 'round', 'line-cap': 'round' }}
          />
        </GeoJSONSource>

        {/* Puntos inicio/fin — siempre montado */}
        <GeoJSONSource id="puntosRuta" data={geoJSONPuntos}>
          <Layer
            id="puntosRutaCirculo"
            type="circle"
            paint={{
              'circle-radius': 11,
              'circle-color': ['get', 'color'],
              'circle-stroke-width': 2,
              'circle-stroke-color': '#ffffff',
            }}
          />
          <Layer
            id="puntosRutaNumero"
            type="symbol"
            layout={{
              'text-field': ['to-string', ['get', 'indice']],
              'text-size': 10,
              'text-font': ['Noto Sans Bold'],
              'text-allow-overlap': true,
            }}
            paint={{ 'text-color': '#ffffff' }}
          />
        </GeoJSONSource>

        {/* Cambios de transporte — siempre montado */}
        <GeoJSONSource id="cambiosTransporte" data={geoJSONCambios}>
          <Layer
            id="cambiosExterior"
            type="circle"
            paint={{
              'circle-radius': 11,
              'circle-color': ['get', 'colorEntrada'],
              'circle-stroke-width': 2.5,
              'circle-stroke-color': '#ffffff',
            }}
          />
          <Layer
            id="cambiosNumero"
            type="symbol"
            layout={{
              'text-field': ['to-string', ['get', 'indice']],
              'text-size': 10,
              'text-font': ['Noto Sans Bold'],
              'text-allow-overlap': true,
            }}
            paint={{ 'text-color': '#ffffff' }}
          />
        </GeoJSONSource>

        {/* Fotos normales — siempre montado */}
        <GeoJSONSource
          id="fotos"
          data={geoJSONFotosNormales}
          onPress={onPressMarcador}
        >
          <Layer
            id="fotosCirculo"
            type="circle"
            paint={{
              'circle-radius': 18,
              'circle-color': colors.primario,
              'circle-stroke-width': 2,
              'circle-stroke-color': '#ffffff',
            }}
          />
        </GeoJSONSource>

        {/* Fotos de viaje activo — siempre montado, estilo diferente */}
        <GeoJSONSource
          id="fotosViaje"
          data={geoJSONFotosViaje}
          onPress={onPressMarcador}
        >
          <Layer
            id="fotosViajeCirculo"
            type="circle"
            paint={{
              'circle-radius': 18,
              'circle-color': colors.fondo,
              'circle-stroke-width': 3,
              'circle-stroke-color': colors.acento,
            }}
          />
          <Layer
            id="fotosViajeIcono"
            type="symbol"
            layout={{
              'text-field': '📷',
              'text-size': 13,
              'text-allow-overlap': true,
            }}
          />
        </GeoJSONSource>
      </Map>

      {/* Contadores — botones de visibilidad general */}
      <View style={estilos.contadores}>
        <TouchableOpacity
          style={[estilos.contador, !mostrarFotos && estilos.contadorOff]}
          onPress={() => setMostrarFotos(prev => !prev)}
          activeOpacity={0.7}
        >
          <Text
            style={[
              estilos.contadorTexto,
              !mostrarFotos && estilos.contadorTextoOff,
            ]}
          >
            📷 {totalFotos}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[estilos.contador, !mostrarRutas && estilos.contadorOff]}
          onPress={() => setMostrarRutas(prev => !prev)}
          activeOpacity={0.7}
        >
          <Text
            style={[
              estilos.contadorTexto,
              !mostrarRutas && estilos.contadorTextoOff,
            ]}
          >
            🛤️ {totalRutas}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[estilos.contador, !mostrarViajes && estilos.contadorOff]}
          onPress={() => setMostrarViajes(prev => !prev)}
          activeOpacity={0.7}
        >
          <Text
            style={[
              estilos.contadorTexto,
              !mostrarViajes && estilos.contadorTextoOff,
            ]}
          >
            🧳 {totalViajes}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Botón de rutas */}
      <TouchableOpacity
        style={[
          estilos.botonMapa,
          panelRutasAbierto && estilos.botonMapaActivo,
        ]}
        onPress={togglePanelRutas}
        activeOpacity={0.8}
      >
        <Text style={estilos.botonMapaIcono}>🛤️</Text>
      </TouchableOpacity>

      {/* Botón de viajes */}
      <TouchableOpacity
        style={[
          estilos.botonMapa,
          estilos.botonMapaSegundo,
          panelViajesAbierto && estilos.botonMapaActivo,
        ]}
        onPress={togglePanelViajes}
        activeOpacity={0.8}
      >
        <Text style={estilos.botonMapaIcono}>🧳</Text>
      </TouchableOpacity>

      {/* Panel de rutas */}
      <PanelRutas
        rutas={rutas}
        abierto={panelRutasAbierto}
        onCerrar={() => setPanelRutasAbierto(false)}
        onToggleVisibilidad={onToggleVisibilidadRuta}
        onEditarRuta={onEditarRuta}
        onEliminarRuta={onEliminarRuta}
        onNuevaRuta={onNuevaRuta}
      />

      {/* Panel de viajes */}
      <PanelViajes
        viajes={viajes}
        abierto={panelViajesAbierto}
        onCerrar={() => setPanelViajesAbierto(false)}
        onToggleVisibilidad={onToggleVisibilidadViaje}
        onVerViaje={onVerViaje}
        onEditarViaje={onEditarViaje}
        onEliminarViaje={onEliminarViaje}
        onNuevoViaje={onNuevoViaje}
      />

      {/* Visor de fotos */}
      <VisorFotos
        visible={visorVisible}
        fotos={fotosVisor}
        indiceInicial={indiceVisor}
        onCerrar={() => setVisorVisible(false)}
        onActualizar={cargarFotos}
      />

      {/* Editor de ruta */}
      <EditorRuta
        visible={editorRutaVisible}
        rutaInicial={rutaEditando}
        onGuardar={onGuardarRuta}
        onCerrar={() => {
          setEditorRutaVisible(false);
          setRutaEditando(null);
        }}
      />

      {/* Editor de viaje */}
      <EditorViaje
        visible={editorViajeVisible}
        viajeInicial={viajeEditando}
        onGuardar={onGuardarViaje}
        onCerrar={() => {
          setEditorViajeVisible(false);
          setViajeEditando(null);
        }}
      />
    </GestureHandlerRootView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colors.fondo },
  mapa: { flex: 1 },

  contadores: {
    position: 'absolute',
    top: 52,
    left: 14,
    flexDirection: 'row',
    gap: 6,
  },
  contador: {
    backgroundColor: 'rgba(10,14,26,0.55)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(30,45,69,0.6)',
  },
  contadorOff: {
    backgroundColor: 'rgba(10,14,26,0.35)',
    borderColor: 'rgba(30,45,69,0.3)',
  },
  contadorTexto: {
    color: 'rgba(232,238,247,0.7)',
    fontSize: fuentes.pequena,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  contadorTextoOff: {
    color: 'rgba(232,238,247,0.25)',
    textDecorationLine: 'line-through',
  },

  botonMapa: {
    position: 'absolute',
    top: 104,
    right: 14,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(10,14,26,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borde,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  botonMapaSegundo: {
    top: 156,
  },
  botonMapaActivo: {
    backgroundColor: colors.acentoSuave,
    borderColor: colors.primario,
  },
  botonMapaIcono: {
    fontSize: 20,
  },
});
