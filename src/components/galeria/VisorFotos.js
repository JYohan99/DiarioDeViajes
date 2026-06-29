import React, { useState, useEffect } from 'react';
import {
  View,
  Image,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Text,
  FlatList,
  Dimensions,
  StatusBar,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { colors, fuentes } from '../../theme';
import { actualizarFoto } from '../../services/almacenamiento';
import SelectorUbicacion from './SelectorUbicacion';

const { width, height } = Dimensions.get('window');

export default function VisorFotos({
  visible,
  fotos,
  indiceInicial,
  onCerrar,
  onActualizar,
}) {
  const [indiceActual, setIndiceActual] = useState(0);
  const [editando, setEditando] = useState(false);
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [fecha, setFecha] = useState('');
  const [selectorVisible, setSelectorVisible] = useState(false);

  useEffect(() => {
    if (visible) setIndiceActual(indiceInicial || 0);
  }, [visible, indiceInicial]);

  const fotoActual = fotos[indiceActual];

  const onScrollEnd = e => {
    const indice = Math.round(e.nativeEvent.contentOffset.x / width);
    setIndiceActual(indice);
    setEditando(false);
  };

  const abrirEditor = () => {
    setLat(fotoActual?.gps?.lat?.toString() || '');
    setLon(fotoActual?.gps?.lon?.toString() || '');
    setDescripcion(fotoActual?.descripcion || '');
    setFecha(
      fotoActual?.fecha
        ? new Date(fotoActual.fecha).toISOString().split('T')[0]
        : '',
    );
    setEditando(true);
  };

  const guardarCambios = async () => {
    const gps =
      lat && lon ? { lat: parseFloat(lat), lon: parseFloat(lon) } : null;
    const fechaISO = fecha ? new Date(fecha).toISOString() : fotoActual.fecha;
    await actualizarFoto(fotoActual.id, { gps, descripcion, fecha: fechaISO });
    setEditando(false);
    if (onActualizar) onActualizar();
  };

  const onConfirmarUbicacion = ({ lat: la, lon: lo }) => {
    setLat(la.toFixed(6));
    setLon(lo.toFixed(6));
    setSelectorVisible(false);
  };

  return (
    <>
      <Modal
        visible={visible}
        transparent={false}
        animationType="fade"
        onRequestClose={onCerrar}
        statusBarTranslucent
      >
        <StatusBar hidden />
        <View style={estilos.contenedor}>
          <FlatList
            data={fotos}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={indiceInicial || 0}
            getItemLayout={(_, index) => ({
              length: width,
              offset: width * index,
              index,
            })}
            onMomentumScrollEnd={onScrollEnd}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <View style={estilos.paginaFoto}>
                <Image
                  source={{ uri: item.uri }}
                  style={estilos.imagen}
                  resizeMode="contain"
                />
              </View>
            )}
          />

          <View style={estilos.header}>
            <TouchableOpacity style={estilos.botonIcono} onPress={onCerrar}>
              <Text style={estilos.iconoTexto}>✕</Text>
            </TouchableOpacity>
            <Text style={estilos.contador}>
              {indiceActual + 1} / {fotos.length}
            </Text>
            <TouchableOpacity style={estilos.botonIcono} onPress={abrirEditor}>
              <Text style={estilos.iconoTexto}>✎</Text>
            </TouchableOpacity>
          </View>

          {!editando && (
            <View style={estilos.infoFoto}>
              <Text style={estilos.nombreFoto} numberOfLines={1}>
                {fotoActual?.nombre}
              </Text>
              <Text style={estilos.fechaFoto}>
                {fotoActual
                  ? new Date(fotoActual.fecha).toLocaleDateString('es-ES', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })
                  : ''}
              </Text>
              {fotoActual?.gps && (
                <Text style={estilos.gpsTexto}>
                  📍 {fotoActual.gps.lat.toFixed(5)},{' '}
                  {fotoActual.gps.lon.toFixed(5)}
                </Text>
              )}
              {fotoActual?.descripcion ? (
                <Text style={estilos.descripcionTexto}>
                  {fotoActual.descripcion}
                </Text>
              ) : null}
            </View>
          )}

          {editando && (
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={estilos.panelEdicion}
            >
              <ScrollView>
                <Text style={estilos.panelTitulo}>Editar metadatos</Text>

                <Text style={estilos.label}>Fecha (AAAA-MM-DD)</Text>
                <TextInput
                  style={estilos.input}
                  value={fecha}
                  onChangeText={setFecha}
                  placeholder="2024-06-15"
                  placeholderTextColor={colors.textoDeshabilitado}
                />

                <Text style={estilos.label}>Ubicación</Text>
                <TouchableOpacity
                  style={estilos.botonMapa}
                  onPress={() => setSelectorVisible(true)}
                >
                  <Text style={estilos.botonMapaTexto}>
                    🗺️ Seleccionar en el mapa
                  </Text>
                </TouchableOpacity>

                <View style={estilos.filaCoordenadas}>
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.label}>Latitud</Text>
                    <TextInput
                      style={estilos.input}
                      value={lat}
                      onChangeText={setLat}
                      placeholder="-34.9011"
                      placeholderTextColor={colors.textoDeshabilitado}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ width: 10 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.label}>Longitud</Text>
                    <TextInput
                      style={estilos.input}
                      value={lon}
                      onChangeText={setLon}
                      placeholder="-56.1645"
                      placeholderTextColor={colors.textoDeshabilitado}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <Text style={estilos.label}>Descripción</Text>
                <TextInput
                  style={[estilos.input, estilos.inputMultilinea]}
                  value={descripcion}
                  onChangeText={setDescripcion}
                  placeholder="Agrega una descripción..."
                  placeholderTextColor={colors.textoDeshabilitado}
                  multiline
                  numberOfLines={3}
                />

                <View style={estilos.botonesEdicion}>
                  <TouchableOpacity
                    style={estilos.botonCancelarEdicion}
                    onPress={() => setEditando(false)}
                  >
                    <Text style={estilos.botonCancelarEdicionTexto}>
                      Cancelar
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={estilos.botonGuardar}
                    onPress={guardarCambios}
                  >
                    <Text style={estilos.botonGuardarTexto}>Guardar</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          )}
        </View>
      </Modal>

      <SelectorUbicacion
        visible={selectorVisible}
        onConfirmar={onConfirmarUbicacion}
        onCerrar={() => setSelectorVisible(false)}
      />
    </>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: '#000' },
  paginaFoto: { width, height, alignItems: 'center', justifyContent: 'center' },
  imagen: { width, height },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  botonIcono: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconoTexto: { color: '#fff', fontSize: 18 },
  contador: { color: 'rgba(255,255,255,0.8)', fontSize: fuentes.normal },
  infoFoto: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: 32,
  },
  nombreFoto: {
    color: '#fff',
    fontSize: fuentes.normal,
    fontWeight: '600',
    marginBottom: 4,
  },
  fechaFoto: { color: 'rgba(255,255,255,0.6)', fontSize: fuentes.pequena },
  gpsTexto: { color: colors.acento, fontSize: fuentes.pequena, marginTop: 4 },
  descripcionTexto: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: fuentes.pequena,
    marginTop: 4,
  },
  panelEdicion: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.fondoElevado,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderTopColor: colors.borde,
    maxHeight: height * 0.75,
  },
  panelTitulo: {
    color: colors.texto,
    fontSize: fuentes.grande,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  label: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: colors.fondoInput,
    color: colors.texto,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: fuentes.normal,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  inputMultilinea: { height: 80, textAlignVertical: 'top' },
  filaCoordenadas: { flexDirection: 'row' },
  botonMapa: {
    backgroundColor: colors.acentoSuave,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primario,
    marginTop: 8,
  },
  botonMapaTexto: {
    color: colors.primario,
    fontWeight: '600',
    fontSize: fuentes.normal,
  },
  botonesEdicion: { flexDirection: 'row', gap: 10, marginTop: 20 },
  botonCancelarEdicion: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: colors.fondoInput,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borde,
  },
  botonCancelarEdicionTexto: {
    color: colors.textoSecundario,
    fontWeight: '600',
  },
  botonGuardar: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: colors.primario,
    alignItems: 'center',
  },
  botonGuardarTexto: { color: '#fff', fontWeight: '600' },
});
