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
  Alert,
} from 'react-native';
import { PermissionsAndroid } from 'react-native';
import {
  Map,
  Camera,
  GeoJSONSource,
  Layer,
  MarkerView,
} from '@maplibre/maplibre-react-native';
import { colors, fuentes } from '../../theme';

const ESTILO_MAPA = 'https://tiles.openfreemap.org/styles/liberty';

export default function SelectorUbicacion({ visible, onConfirmar, onCerrar }) {
  const [camaraCenter, setCamaraCenter] = useState([-56.1645, -34.9011]);
  const [camaraZoom, setCamaraZoom] = useState(12);
  const [coordenadas, setCoordenadas] = useState(null);
  const [cargandoUbicacion, setCargandoUbicacion] = useState(true);
  const mapRef = useRef(null);

  useEffect(() => {
    if (visible) obtenerUbicacion();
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

  const onPressMapa = e => {
    try {
      const lngLat = e?.nativeEvent?.lngLat;
      if (lngLat && lngLat.length >= 2) {
        setCoordenadas({ lat: lngLat[1], lon: lngLat[0] });
        setCamaraCenter([lngLat[0], lngLat[1]]);
      }
    } catch (err) {}
  };

  const confirmar = () => {
    if (!coordenadas) return;
    onConfirmar(coordenadas);
    resetear();
  };

  const resetear = () => {
    setCamaraCenter([-56.1645, -34.9011]);
    setCamaraZoom(12);
    setCoordenadas(null);
    setCargandoUbicacion(true);
  };

  const cerrar = () => {
    resetear();
    onCerrar();
  };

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
            animationDuration={800}
          />

          {coordenadas && (
            <GeoJSONSource
              id="pin"
              data={{
                type: 'Feature',
                geometry: {
                  type: 'Point',
                  coordinates: [coordenadas.lon, coordenadas.lat],
                },
                properties: {},
              }}
            >
              <Layer
                id="pinCirculo"
                type="circle"
                paint={{
                  'circle-radius': 14,
                  'circle-color': colors.primario,
                  'circle-stroke-width': 2,
                  'circle-stroke-color': '#ffffff',
                  'circle-opacity': 0.95,
                }}
              />
              <Layer
                id="pinInterior"
                type="circle"
                paint={{
                  'circle-radius': 7,
                  'circle-color': 'rgba(0,0,0,0.25)',
                }}
              />
            </GeoJSONSource>
          )}
        </Map>

        {/* Spinner mientras carga ubicación */}
        {cargandoUbicacion && (
          <View style={estilos.cargandoOverlay} pointerEvents="none">
            <ActivityIndicator size="small" color={colors.primario} />
            <Text style={estilos.cargandoTexto}>Obteniendo ubicación...</Text>
          </View>
        )}

        {/* Instrucción y coordenadas */}
        <View style={estilos.instruccion} pointerEvents="none">
          <Text style={estilos.instruccionTexto}>
            {coordenadas
              ? 'Tocá otro punto para mover el pin'
              : 'Tocá el mapa para colocar un pin'}
          </Text>
          {coordenadas && (
            <Text style={estilos.coordenadasTexto}>
              📍 {coordenadas.lat.toFixed(5)}, {coordenadas.lon.toFixed(5)}
            </Text>
          )}
        </View>

        {/* Botones */}
        <View style={estilos.botones}>
          <TouchableOpacity style={estilos.botonCancelar} onPress={cerrar}>
            <Text style={estilos.botonCancelarTexto}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              estilos.botonConfirmar,
              !coordenadas && estilos.botonDeshabilitado,
            ]}
            onPress={confirmar}
            disabled={!coordenadas}
          >
            <Text style={estilos.botonConfirmarTexto}>Confirmar ubicación</Text>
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
    left: 0,
    right: 0,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(10,14,26,0.7)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignSelf: 'center',
    borderRadius: 20,
    marginHorizontal: 60,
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
    elevation: 6,
  },
  instruccionTexto: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  coordenadasTexto: {
    color: colors.primario,
    fontSize: fuentes.normal,
    fontWeight: '700',
    marginTop: 6,
    letterSpacing: 0.5,
  },
  botones: {
    flexDirection: 'row',
    gap: 10,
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
  botonConfirmar: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.primario,
    alignItems: 'center',
    elevation: 4,
    shadowColor: colors.primario,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
  },
  botonDeshabilitado: { opacity: 0.4 },
  botonConfirmarTexto: {
    color: '#fff',
    fontWeight: '700',
    fontSize: fuentes.normal,
    letterSpacing: 0.3,
  },
});
