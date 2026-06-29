import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import {
  Map,
  Camera,
  GeoJSONSource,
  Layer,
} from '@maplibre/maplibre-react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { obtenerFotos, obtenerRutas } from '../services/almacenamiento';
import { colors, fuentes } from '../theme';
import VisorFotos from '../components/galeria/VisorFotos';

const ESTILO_MAPA = 'https://tiles.openfreemap.org/styles/liberty';
const ALTO_PANTALLA = Dimensions.get('window').height;
const ALTO_MAPA = ALTO_PANTALLA * 0.5;

export default function ViajeScreen({ route, navigation }) {
  const { viaje } = route.params;
  const cameraRef = useRef(null);

  const [fotosViaje, setFotosViaje] = useState([]);
  const [rutas, setRutas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [visorVisible, setVisorVisible] = useState(false);
  const [fotosVisor, setFotosVisor] = useState([]);
  const [indiceVisor, setIndiceVisor] = useState(0);
  const [camaraCenter, setCamaraCenter] = useState([-56.1645, -34.9011]);
  const [camaraZoom, setCamaraZoom] = useState(5);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setCargando(true);
    const todasFotos = await obtenerFotos();
    const todasRutas = await obtenerRutas();

    // Fotos del viaje con sus datos completos
    const fotoIds = viaje.fotos?.map(f => f.fotoId) || [];
    const fotosCompletas = fotoIds
      .map(id => todasFotos.find(f => f.id === id))
      .filter(Boolean);
    setFotosViaje(fotosCompletas);

    // Rutas del viaje
    const rutasViaje = todasRutas.filter(r => viaje.rutaIds?.includes(r.id));
    setRutas(rutasViaje);

    // Centrar mapa en el primer punto de la primera ruta
    if (rutasViaje.length > 0 && rutasViaje[0].puntos?.length > 0) {
      const primer = rutasViaje[0].puntos[0].coordenadas;
      setCamaraCenter(primer);
      setCamaraZoom(11);
    } else if (fotosCompletas.length > 0 && fotosCompletas[0].gps) {
      setCamaraCenter([fotosCompletas[0].gps.lon, fotosCompletas[0].gps.lat]);
      setCamaraZoom(12);
    }

    setCargando(false);
  };

  // Centra el mapa en la foto y abre el visor al tocar en el mapa
  const onPressMarcadorFoto = e => {
    try {
      const features = e?.nativeEvent?.features;
      if (!features?.length) return;
      const fotoId = features[0]?.properties?.fotoId;
      if (!fotoId) return;
      const foto = fotosViaje.find(f => f.id === fotoId);
      if (!foto) return;
      setFotosVisor([foto]);
      setIndiceVisor(0);
      setVisorVisible(true);
    } catch (e) {}
  };

  // Centrar mapa en foto al tocarla en la lista
  const centrarEnFoto = foto => {
    if (!foto.gps) return;
    setCamaraCenter([foto.gps.lon, foto.gps.lat]);
    setCamaraZoom(14);
  };

  // ── GeoJSON de rutas del viaje ──────────────────

  const featuresLineasSolidas = [];
  const featuresLineasDash = [];
  const featuresPuntos = [];

  rutas.forEach(ruta => {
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
      if (esPrimero || esUltimo) {
        featuresPuntos.push({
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

  // ── GeoJSON de fotos del viaje ──────────────────

  // Fotos con GPS — marcadores normales
  const featuresFotos = fotosViaje
    .filter(f => f.gps)
    .map(f => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [f.gps.lon, f.gps.lat] },
      properties: { fotoId: f.id },
    }));

  // Líneas punteadas desde foto GPS hasta punto de ruta anclado
  const featuresLineasFoto = [];
  viaje.fotos?.forEach(entry => {
    if (!entry.rutaId || entry.puntoIdx == null) return;
    const foto = fotosViaje.find(f => f.id === entry.fotoId);
    if (!foto?.gps) return;
    const ruta = rutas.find(r => r.id === entry.rutaId);
    if (!ruta) return;
    const punto = ruta.puntos?.[entry.puntoIdx];
    if (!punto) return;
    featuresLineasFoto.push({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [[foto.gps.lon, foto.gps.lat], punto.coordenadas],
      },
      properties: {},
    });
  });

  const geoJSONSolidas = {
    type: 'FeatureCollection',
    features: featuresLineasSolidas,
  };
  const geoJSONDash = {
    type: 'FeatureCollection',
    features: featuresLineasDash,
  };
  const geoJSONPuntos = { type: 'FeatureCollection', features: featuresPuntos };
  const geoJSONFotos = { type: 'FeatureCollection', features: featuresFotos };
  const geoJSONLineasFoto = {
    type: 'FeatureCollection',
    features: featuresLineasFoto,
  };

  // ── Render foto en lista ────────────────────────

  const renderFoto = ({ item }) => {
    const entryViaje = viaje.fotos?.find(f => f.fotoId === item.id);
    const anclada = entryViaje?.rutaId != null;

    return (
      <TouchableOpacity
        style={estilos.fotoItem}
        onPress={() => centrarEnFoto(item)}
        onLongPress={() => {
          setFotosVisor([item]);
          setIndiceVisor(0);
          setVisorVisible(true);
        }}
        activeOpacity={0.75}
      >
        <Image source={{ uri: item.uri }} style={estilos.fotoImagen} />
        <View style={estilos.fotoInfo}>
          <Text style={estilos.fotoFecha}>
            {item.fecha
              ? new Date(item.fecha).toLocaleDateString('es-UY')
              : '—'}
          </Text>
          {item.descripcion ? (
            <Text style={estilos.fotoDescripcion} numberOfLines={2}>
              {item.descripcion}
            </Text>
          ) : null}
          <View style={estilos.fotoBadges}>
            {item.gps && (
              <View style={estilos.badge}>
                <Text style={estilos.badgeTexto}>📍 GPS</Text>
              </View>
            )}
            {anclada && (
              <View style={[estilos.badge, estilos.badgeAnclada]}>
                <Text style={estilos.badgeTexto}>🔗 Anclada</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (cargando) {
    return (
      <View style={estilos.cargando}>
        <ActivityIndicator size="large" color={colors.primario} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={estilos.contenedor}>
      {/* Header */}
      <View style={estilos.header}>
        <TouchableOpacity
          style={estilos.botonVolver}
          onPress={() => navigation.goBack()}
        >
          <Text style={estilos.botonVolverTexto}>←</Text>
        </TouchableOpacity>
        <View style={estilos.headerInfo}>
          <Text style={estilos.headerTitulo} numberOfLines={1}>
            {viaje.nombre}
          </Text>
          {viaje.fecha ? (
            <Text style={estilos.headerFecha}>📅 {viaje.fecha}</Text>
          ) : null}
        </View>
      </View>

      {/* Mapa — 50% de pantalla */}
      <View style={estilos.mapaContenedor}>
        <Map
          style={estilos.mapa}
          mapStyle={ESTILO_MAPA}
          logoEnabled={false}
          attributionEnabled={false}
        >
          <Camera
            ref={cameraRef}
            zoom={camaraZoom}
            center={camaraCenter}
            animationDuration={600}
          />

          {/* Líneas sólidas */}
          {featuresLineasSolidas.length > 0 && (
            <GeoJSONSource id="vSolidas" data={geoJSONSolidas}>
              <Layer
                id="vSolidasLinea"
                type="line"
                paint={{
                  'line-color': ['get', 'color'],
                  'line-width': 4,
                  'line-opacity': 0.9,
                }}
                layout={{ 'line-join': 'round', 'line-cap': 'round' }}
              />
            </GeoJSONSource>
          )}

          {/* Líneas punteadas */}
          {featuresLineasDash.length > 0 && (
            <GeoJSONSource id="vDash" data={geoJSONDash}>
              <Layer
                id="vDashLinea"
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
          )}

          {/* Puntos de ruta */}
          {featuresPuntos.length > 0 && (
            <GeoJSONSource id="vPuntos" data={geoJSONPuntos}>
              <Layer
                id="vPuntosCirculo"
                type="circle"
                paint={{
                  'circle-radius': 11,
                  'circle-color': ['get', 'color'],
                  'circle-stroke-width': 2,
                  'circle-stroke-color': '#ffffff',
                }}
              />
              <Layer
                id="vPuntosNumero"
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
          )}

          {/* Líneas punteadas foto → punto de ruta */}
          {featuresLineasFoto.length > 0 && (
            <GeoJSONSource id="vLineasFoto" data={geoJSONLineasFoto}>
              <Layer
                id="vLineasFotoLinea"
                type="line"
                paint={{
                  'line-color': colors.textoSecundario,
                  'line-width': 1.5,
                  'line-dasharray': [3, 3],
                  'line-opacity': 0.7,
                }}
              />
            </GeoJSONSource>
          )}

          {/* Marcadores de fotos */}
          {featuresFotos.length > 0 && (
            <GeoJSONSource
              id="vFotos"
              data={geoJSONFotos}
              onPress={onPressMarcadorFoto}
            >
              <Layer
                id="vFotosCirculo"
                type="circle"
                paint={{
                  'circle-radius': 14,
                  'circle-color': colors.fondo,
                  'circle-stroke-width': 2.5,
                  'circle-stroke-color': colors.acento,
                }}
              />
              <Layer
                id="vFotosIcono"
                type="symbol"
                layout={{
                  'text-field': '📷',
                  'text-size': 12,
                  'text-allow-overlap': true,
                }}
              />
            </GeoJSONSource>
          )}
        </Map>
      </View>

      {/* Lista de fotos — 50% restante */}
      <View style={estilos.listaContenedor}>
        <View style={estilos.listaHeader}>
          <Text style={estilos.listaHeaderTexto}>
            Fotos del viaje ({fotosViaje.length})
          </Text>
        </View>

        {fotosViaje.length === 0 ? (
          <View style={estilos.sinFotos}>
            <Text style={estilos.sinFotosTexto}>
              Aún no hay fotos en este viaje.{'\n'}
              Seleccioná fotos en la galería y asignálas aquí.
            </Text>
          </View>
        ) : (
          <FlatList
            data={fotosViaje}
            keyExtractor={item => item.id}
            renderItem={renderFoto}
            contentContainerStyle={estilos.lista}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      <VisorFotos
        visible={visorVisible}
        fotos={fotosVisor}
        indiceInicial={indiceVisor}
        onCerrar={() => setVisorVisible(false)}
        onActualizar={cargarDatos}
      />
    </GestureHandlerRootView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colors.fondo },
  cargando: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fondo,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 52,
    paddingBottom: 12,
    backgroundColor: colors.fondoElevado,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
    gap: 12,
  },
  botonVolver: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.fondoInput,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonVolverTexto: {
    color: colors.texto,
    fontSize: 20,
    lineHeight: 24,
  },
  headerInfo: { flex: 1 },
  headerTitulo: {
    color: colors.texto,
    fontSize: fuentes.grande,
    fontWeight: '700',
  },
  headerFecha: {
    color: colors.acento,
    fontSize: fuentes.pequena,
    marginTop: 2,
  },

  mapaContenedor: {
    height: ALTO_MAPA - 80, // descontamos el header
  },
  mapa: { flex: 1 },

  listaContenedor: {
    flex: 1,
    backgroundColor: colors.fondo,
    borderTopWidth: 1,
    borderTopColor: colors.borde,
  },
  listaHeader: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
    backgroundColor: colors.fondoElevado,
  },
  listaHeaderTexto: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  lista: { padding: 12, gap: 8 },

  sinFotos: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  sinFotosTexto: {
    color: colors.textoDeshabilitado,
    fontSize: fuentes.normal,
    textAlign: 'center',
    lineHeight: 22,
  },

  // Item de foto en la lista
  fotoItem: {
    flexDirection: 'row',
    backgroundColor: colors.fondoTarjeta,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borde,
    overflow: 'hidden',
    gap: 0,
  },
  fotoImagen: {
    width: 80,
    height: 80,
  },
  fotoInfo: {
    flex: 1,
    padding: 10,
    justifyContent: 'center',
    gap: 4,
  },
  fotoFecha: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
  },
  fotoDescripcion: {
    color: colors.texto,
    fontSize: fuentes.pequena,
    lineHeight: 18,
  },
  fotoBadges: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  badge: {
    backgroundColor: colors.acentoSuave,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeAnclada: {
    backgroundColor: 'rgba(0,131,143,0.2)',
  },
  badgeTexto: {
    color: colors.textoSecundario,
    fontSize: 10,
    fontWeight: '600',
  },
});
