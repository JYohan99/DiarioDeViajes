import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Text,
  StatusBar,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { PermissionsAndroid } from 'react-native';
import {
  Map,
  Camera,
  GeoJSONSource,
  Layer,
} from '@maplibre/maplibre-react-native';
import { colors, fuentes } from '../../theme';

const ESTILO_MAPA = 'https://tiles.openfreemap.org/styles/liberty';

// El mapa queda abierto — el usuario va tocando para agregar puntos
// uno tras otro. Toca "Listo" para cerrar y confirmar todos.
export default function SelectorPunto({
  visible,
  puntosExistentes = [], // puntos ya en la ruta [{ coordenadas: [lng, lat] }]
  onConfirmar, // (nuevosPuntos: [[lng,lat], ...]) => void
  onCerrar,
}) {
  const [camaraCenter, setCamaraCenter] = useState([-56.1645, -34.9011]);
  const [camaraZoom, setCamaraZoom] = useState(12);
  const [cargandoUbicacion, setCargandoUbicacion] = useState(true);
  // Puntos agregados en esta sesión (antes de confirmar)
  const [puntosNuevos, setPuntosNuevos] = useState([]);
  const mapRef = useRef(null);

  useEffect(() => {
    if (visible) {
      setPuntosNuevos([]);
      if (puntosExistentes.length > 0) {
        const ultimo = puntosExistentes[puntosExistentes.length - 1];
        setCamaraCenter(ultimo.coordenadas);
        setCamaraZoom(13);
        setCargandoUbicacion(false);
      } else {
        obtenerUbicacion();
      }
    }
  }, [visible]);

  const obtenerUbicacion = async () => {
    setCargandoUbicacion(true);
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          setCargandoUbicacion(false);
          return;
        }
      }
      navigator.geolocation.getCurrentPosition(
        pos => {
          const { latitude, longitude } = pos.coords;
          setCamaraCenter([longitude, latitude]);
          setCamaraZoom(14);
          setCargandoUbicacion(false);
        },
        () => setCargandoUbicacion(false),
        { timeout: 10000, enableHighAccuracy: false },
      );
    } catch (e) {
      setCargandoUbicacion(false);
    }
  };

  // Cada toque en el mapa agrega un punto nuevo a la sesión
  const onPressMapa = e => {
    try {
      const lngLat = e?.nativeEvent?.lngLat;
      if (lngLat && lngLat.length >= 2) {
        const nuevoCoordenada = [lngLat[0], lngLat[1]];
        setPuntosNuevos(prev => [...prev, nuevoCoordenada]);
      }
    } catch (err) {}
  };

  const deshacerUltimo = () => {
    setPuntosNuevos(prev => prev.slice(0, -1));
  };

  const confirmar = () => {
    if (puntosNuevos.length === 0) {
      onCerrar();
      return;
    }
    onConfirmar(puntosNuevos);
    setPuntosNuevos([]);
  };

  const cerrar = () => {
    setPuntosNuevos([]);
    onCerrar();
  };

  // Todos los puntos visibles: existentes + nuevos de esta sesión
  const todosLosPuntos = [
    ...puntosExistentes.map(p => ({
      coordenadas: p.coordenadas,
      nuevo: false,
    })),
    ...puntosNuevos.map(c => ({ coordenadas: c, nuevo: true })),
  ];

  const geoJSONTodos = {
    type: 'FeatureCollection',
    features: todosLosPuntos.map((p, idx) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: p.coordenadas },
      properties: {
        indice: idx + 1,
        nuevo: p.nuevo ? 1 : 0,
      },
    })),
  };

  // Línea que conecta todos los puntos en orden
  const todasLasCoordenadas = todosLosPuntos.map(p => p.coordenadas);
  const geoJSONLinea =
    todasLasCoordenadas.length >= 2
      ? {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: todasLasCoordenadas },
          properties: {},
        }
      : null;

  const totalPuntos = puntosExistentes.length + puntosNuevos.length;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={cerrar}
      statusBarTranslucent
    >
      <StatusBar hidden />
      <View style={estilos.contenedor}>
        <Map
          ref={mapRef}
          style={estilos.mapa}
          mapStyle={ESTILO_MAPA}
          logoEnabled={false}
          attributionEnabled={false}
          onPress={onPressMapa}
        >
          <Camera
            zoom={camaraZoom}
            center={camaraCenter}
            animationDuration={600}
          />

          {/* Línea de conexión entre todos los puntos */}
          {geoJSONLinea && (
            <GeoJSONSource id="lineaRuta" data={geoJSONLinea}>
              <Layer
                id="lineaRutaLinea"
                type="line"
                paint={{
                  'line-color': colors.textoDeshabilitado,
                  'line-width': 2,
                  'line-dasharray': [4, 4],
                }}
              />
            </GeoJSONSource>
          )}

          {/* Todos los puntos */}
          {todosLosPuntos.length > 0 && (
            <GeoJSONSource id="puntosMapa" data={geoJSONTodos}>
              {/* Círculo exterior */}
              <Layer
                id="puntosCirculo"
                type="circle"
                paint={{
                  'circle-radius': 12,
                  'circle-color': [
                    'case',
                    ['==', ['get', 'nuevo'], 1],
                    colors.primario,
                    colors.fondoElevado,
                  ],
                  'circle-stroke-width': 2,
                  'circle-stroke-color': [
                    'case',
                    ['==', ['get', 'nuevo'], 1],
                    '#ffffff',
                    colors.primario,
                  ],
                }}
              />
              {/* Número del punto */}
              <Layer
                id="puntosNumero"
                type="symbol"
                layout={{
                  'text-field': ['to-string', ['get', 'indice']],
                  'text-size': 11,
                  'text-font': ['Noto Sans Bold'],
                  'text-allow-overlap': true,
                }}
                paint={{
                  'text-color': [
                    'case',
                    ['==', ['get', 'nuevo'], 1],
                    '#ffffff',
                    colors.primario,
                  ],
                }}
              />
            </GeoJSONSource>
          )}
        </Map>

        {/* Spinner */}
        {cargandoUbicacion && (
          <View style={estilos.cargandoOverlay} pointerEvents="none">
            <ActivityIndicator size="small" color={colors.primario} />
            <Text style={estilos.cargandoTexto}>Obteniendo ubicación...</Text>
          </View>
        )}

        {/* Contador y instrucción */}
        <View style={estilos.instruccion} pointerEvents="none">
          <Text style={estilos.instruccionTexto}>
            Tocá el mapa para agregar puntos
          </Text>
          {totalPuntos > 0 && (
            <Text style={estilos.contadorTexto}>
              {totalPuntos} punto{totalPuntos !== 1 ? 's' : ''} en la ruta
              {puntosNuevos.length > 0
                ? `  ·  +${puntosNuevos.length} nuevo${
                    puntosNuevos.length !== 1 ? 's' : ''
                  }`
                : ''}
            </Text>
          )}
        </View>

        {/* Botones */}
        <View style={estilos.botones}>
          <TouchableOpacity style={estilos.botonCancelar} onPress={cerrar}>
            <Text style={estilos.botonCancelarTexto}>Listo</Text>
          </TouchableOpacity>

          {puntosNuevos.length > 0 && (
            <TouchableOpacity
              style={estilos.botonDeshacer}
              onPress={deshacerUltimo}
            >
              <Text style={estilos.botonDeshacerTexto}>↩ Deshacer</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              estilos.botonListo,
              puntosNuevos.length === 0 && estilos.botonDeshabilitado,
            ]}
            onPress={confirmar}
            disabled={puntosNuevos.length === 0}
          >
            <Text style={estilos.botonListoTexto}>
              Aceptar ({puntosNuevos.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colors.fondo },
  mapa: { flex: 1 },
  cargandoOverlay: {
    position: 'absolute',
    top: 20,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(10,14,26,0.7)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  cargandoTexto: { color: colors.texto, fontSize: fuentes.pequena },
  instruccion: {
    position: 'absolute',
    bottom: 108,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(10,14,26,0.88)',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borde,
  },
  instruccionTexto: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
    textAlign: 'center',
  },
  contadorTexto: {
    color: colors.primario,
    fontSize: fuentes.normal,
    fontWeight: '700',
    marginTop: 6,
  },
  botones: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
    backgroundColor: colors.fondoElevado,
    borderTopWidth: 1,
    borderTopColor: colors.borde,
  },
  botonCancelar: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.fondoInput,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borde,
  },
  botonCancelarTexto: {
    color: colors.textoSecundario,
    fontWeight: '600',
    fontSize: fuentes.normal,
  },
  botonDeshacer: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.fondoInput,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.advertencia,
  },
  botonDeshacerTexto: {
    color: colors.advertencia,
    fontWeight: '600',
    fontSize: fuentes.normal,
  },
  botonListo: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.primario,
    alignItems: 'center',
  },
  botonDeshabilitado: { opacity: 0.4 },
  botonListoTexto: {
    color: '#fff',
    fontWeight: '700',
    fontSize: fuentes.normal,
  },
});
