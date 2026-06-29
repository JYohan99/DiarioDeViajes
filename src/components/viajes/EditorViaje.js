import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Text,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  FlatList,
} from 'react-native';
import { colors, fuentes } from '../../theme';
import {
  obtenerRutas,
  guardarRuta,
  obtenerFotos,
  obtenerViajes,
} from '../../services/almacenamiento';
import EditorRuta from '../rutas/EditorRuta';

export default function EditorViaje({
  visible,
  viajeInicial = null,
  onGuardar,
  onCerrar,
}) {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [fecha, setFecha] = useState('');
  const [rutas, setRutas] = useState([]);
  const [rutasSeleccionadas, setRutasSeleccionadas] = useState([]);
  const [fotos, setFotos] = useState([]);
  // [{ fotoId, rutaId, puntoIdx }]
  const [fotosSeleccionadas, setFotosSeleccionadas] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [editorRutaVisible, setEditorRutaVisible] = useState(false);
  // 'rutas' | 'fotos'
  const [seccionActiva, setSeccionActiva] = useState('rutas');

  useEffect(() => {
    if (visible) {
      cargarDatos();
      if (viajeInicial) {
        setNombre(viajeInicial.nombre || '');
        setDescripcion(viajeInicial.descripcion || '');
        setFecha(viajeInicial.fecha || fechaHoy());
        setRutasSeleccionadas(viajeInicial.rutaIds || []);
        setFotosSeleccionadas(viajeInicial.fotos || []);
      } else {
        setNombre('');
        setDescripcion('');
        setFecha(fechaHoy());
        setRutasSeleccionadas([]);
        setFotosSeleccionadas([]);
      }
    }
  }, [visible, viajeInicial]);

  const fechaHoy = () => new Date().toISOString().split('T')[0];

  const cargarDatos = async () => {
    setCargando(true);
    const [datosRutas, datosFotos, datosViajes] = await Promise.all([
      obtenerRutas(),
      obtenerFotos(),
      obtenerViajes(),
    ]);
    setRutas(datosRutas);

    // Solo fotos con GPS que no están en otro viaje
    // (excepto las que ya pertenecen a este viaje)
    const idViajeActual = viajeInicial?.id;
    const fotosOcupadas = new Set();
    datosViajes.forEach(v => {
      if (v.id === idViajeActual) return;
      v.fotos?.forEach(f => fotosOcupadas.add(f.fotoId));
    });

    const fotosDisponibles = datosFotos.filter(
      f => f.gps && !fotosOcupadas.has(f.id),
    );
    setFotos(fotosDisponibles);
    setCargando(false);
  };

  const toggleRuta = id => {
    setRutasSeleccionadas(prev =>
      prev.includes(id) ? prev.filter(r => r !== id) : [...prev, id],
    );
  };

  const toggleFoto = foto => {
    const yaEsta = fotosSeleccionadas.find(f => f.fotoId === foto.id);
    if (yaEsta) {
      setFotosSeleccionadas(prev => prev.filter(f => f.fotoId !== foto.id));
    } else {
      setFotosSeleccionadas(prev => [
        ...prev,
        { fotoId: foto.id, rutaId: null, puntoIdx: null },
      ]);
    }
  };

  const onGuardarRutaNueva = async rutaDatos => {
    try {
      const { guardarRuta: gr } = await import('../../services/almacenamiento');
      const resultado = await gr(rutaDatos);
      if (resultado.exito) {
        await cargarDatos();
        setRutasSeleccionadas(prev => [...prev, resultado.ruta.id]);
      }
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar la ruta.');
    }
    setEditorRutaVisible(false);
  };

  const guardar = () => {
    if (!nombre.trim()) {
      Alert.alert('Falta el nombre', 'El viaje necesita un nombre.');
      return;
    }
    onGuardar({
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      fecha,
      rutaIds: rutasSeleccionadas,
      fotos: fotosSeleccionadas,
    });
  };

  const cerrar = () => {
    setNombre('');
    setDescripcion('');
    setFecha('');
    setRutasSeleccionadas([]);
    setFotosSeleccionadas([]);
    setSeccionActiva('rutas');
    onCerrar();
  };

  const renderRuta = ruta => {
    const seleccionada = rutasSeleccionadas.includes(ruta.id);
    return (
      <TouchableOpacity
        key={ruta.id}
        style={[estilos.tarjeta, seleccionada && estilos.tarjetaSeleccionada]}
        onPress={() => toggleRuta(ruta.id)}
        activeOpacity={0.7}
      >
        <View style={estilos.franjaColores}>
          {ruta.tramos?.map((t, i) => (
            <View
              key={i}
              style={[estilos.franjaSegmento, { backgroundColor: t.color }]}
            />
          ))}
        </View>
        <View style={estilos.tarjetaContenido}>
          <View style={estilos.tarjetaInfo}>
            <Text style={estilos.tarjetaNombre}>{ruta.nombre}</Text>
            <Text style={estilos.tarjetaMeta}>
              {ruta.puntos?.length || 0} puntos
            </Text>
          </View>
          <View
            style={[estilos.checkbox, seleccionada && estilos.checkboxActivo]}
          >
            {seleccionada && <Text style={estilos.checkboxTexto}>✓</Text>}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderFoto = ({ item }) => {
    const seleccionada = fotosSeleccionadas.find(f => f.fotoId === item.id);
    return (
      <TouchableOpacity
        style={[estilos.fotoItem, seleccionada && estilos.fotoItemSeleccionada]}
        onPress={() => toggleFoto(item)}
        activeOpacity={0.75}
      >
        <Image source={{ uri: item.uri }} style={estilos.fotoImagen} />
        {seleccionada && (
          <View style={estilos.fotoCheck}>
            <Text style={estilos.fotoCheckTexto}>✓</Text>
          </View>
        )}
        <View style={estilos.fotoGPS}>
          <Text style={estilos.fotoGPSTexto}>📍</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        onRequestClose={cerrar}
        statusBarTranslucent
      >
        <View style={estilos.contenedor}>
          {/* Header */}
          <View style={estilos.header}>
            <TouchableOpacity onPress={cerrar} style={estilos.botonCerrar}>
              <Text style={estilos.botonCerrarTexto}>✕</Text>
            </TouchableOpacity>
            <Text style={estilos.titulo}>
              {viajeInicial ? 'Editar viaje' : 'Nuevo viaje'}
            </Text>
            <TouchableOpacity onPress={guardar} style={estilos.botonGuardar}>
              <Text style={estilos.botonGuardarTexto}>Guardar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={estilos.scroll}
            contentContainerStyle={estilos.scrollContenido}
            keyboardShouldPersistTaps="handled"
          >
            {/* Nombre */}
            <Text style={estilos.campoLabel}>Nombre del viaje *</Text>
            <TextInput
              style={estilos.input}
              value={nombre}
              onChangeText={setNombre}
              placeholder="Ej: Viaje a Punta del Este..."
              placeholderTextColor={colors.textoDeshabilitado}
              maxLength={60}
            />

            {/* Fecha */}
            <Text style={estilos.campoLabel}>Fecha</Text>
            <TextInput
              style={estilos.input}
              value={fecha}
              onChangeText={setFecha}
              placeholder="AAAA-MM-DD"
              placeholderTextColor={colors.textoDeshabilitado}
              keyboardType="numeric"
              maxLength={10}
            />

            {/* Descripción */}
            <Text style={estilos.campoLabel}>
              Descripción <Text style={estilos.opcional}>(opcional)</Text>
            </Text>
            <TextInput
              style={[estilos.input, estilos.inputMulti]}
              value={descripcion}
              onChangeText={setDescripcion}
              placeholder="Notas sobre el viaje..."
              placeholderTextColor={colors.textoDeshabilitado}
              multiline
              numberOfLines={3}
              maxLength={300}
            />

            {/* Pestañas Rutas / Fotos */}
            <View style={estilos.tabs}>
              <TouchableOpacity
                style={[
                  estilos.tab,
                  seccionActiva === 'rutas' && estilos.tabActivo,
                ]}
                onPress={() => setSeccionActiva('rutas')}
              >
                <Text
                  style={[
                    estilos.tabTexto,
                    seccionActiva === 'rutas' && estilos.tabTextoActivo,
                  ]}
                >
                  🛤️ Rutas ({rutasSeleccionadas.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  estilos.tab,
                  seccionActiva === 'fotos' && estilos.tabActivo,
                ]}
                onPress={() => setSeccionActiva('fotos')}
              >
                <Text
                  style={[
                    estilos.tabTexto,
                    seccionActiva === 'fotos' && estilos.tabTextoActivo,
                  ]}
                >
                  📷 Fotos ({fotosSeleccionadas.length})
                </Text>
              </TouchableOpacity>
            </View>

            {cargando ? (
              <ActivityIndicator
                color={colors.primario}
                style={{ marginVertical: 24 }}
              />
            ) : seccionActiva === 'rutas' ? (
              <>
                <View style={estilos.seccionHeader}>
                  <Text style={estilos.seccionLabel}>Seleccioná las rutas</Text>
                  <TouchableOpacity
                    style={estilos.botonCrear}
                    onPress={() => setEditorRutaVisible(true)}
                  >
                    <Text style={estilos.botonCrearTexto}>+ Crear ruta</Text>
                  </TouchableOpacity>
                </View>
                {rutas.length === 0 ? (
                  <View style={estilos.vacio}>
                    <Text style={estilos.vacioTexto}>
                      No tenés rutas guardadas.{'\n'}Tocá "Crear ruta" para
                      agregar una.
                    </Text>
                  </View>
                ) : (
                  rutas.map(renderRuta)
                )}
              </>
            ) : (
              <>
                <Text style={estilos.seccionLabel}>
                  Fotos con GPS disponibles
                </Text>
                {fotos.length === 0 ? (
                  <View style={estilos.vacio}>
                    <Text style={estilos.vacioTexto}>
                      No hay fotos con GPS disponibles.{'\n'}
                      Asigná GPS a tus fotos desde la galería.
                    </Text>
                  </View>
                ) : (
                  <FlatList
                    data={fotos}
                    keyExtractor={item => item.id}
                    renderItem={renderFoto}
                    numColumns={3}
                    scrollEnabled={false}
                    contentContainerStyle={estilos.gridFotos}
                  />
                )}
              </>
            )}

            <View style={{ height: 32 }} />
          </ScrollView>
        </View>
      </Modal>

      <EditorRuta
        visible={editorRutaVisible}
        rutaInicial={null}
        onGuardar={onGuardarRutaNueva}
        onCerrar={() => setEditorRutaVisible(false)}
      />
    </>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colors.fondo },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 14,
    backgroundColor: colors.fondoElevado,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
  },
  botonCerrar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.fondoInput,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonCerrarTexto: { color: colors.textoSecundario, fontSize: 16 },
  titulo: { color: colors.texto, fontSize: fuentes.grande, fontWeight: '700' },
  botonGuardar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.primario,
    minWidth: 80,
    alignItems: 'center',
  },
  botonGuardarTexto: {
    color: '#fff',
    fontWeight: '700',
    fontSize: fuentes.normal,
  },

  scroll: { flex: 1 },
  scrollContenido: { padding: 16 },

  campoLabel: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 16,
  },
  opcional: {
    color: colors.textoDeshabilitado,
    fontWeight: '400',
    textTransform: 'none',
    letterSpacing: 0,
  },
  input: {
    backgroundColor: colors.fondoInput,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borde,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: colors.texto,
    fontSize: fuentes.normal,
  },
  inputMulti: {
    minHeight: 80,
    textAlignVertical: 'top',
  },

  // Pestañas
  tabs: {
    flexDirection: 'row',
    marginTop: 24,
    marginBottom: 4,
    backgroundColor: colors.fondoTarjeta,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borde,
    overflow: 'hidden',
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabActivo: {
    backgroundColor: colors.acentoSuave,
    borderBottomWidth: 2,
    borderBottomColor: colors.primario,
  },
  tabTexto: {
    color: colors.textoSecundario,
    fontSize: fuentes.normal,
    fontWeight: '600',
  },
  tabTextoActivo: { color: colors.primario },

  seccionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 10,
  },
  seccionLabel: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 16,
    marginBottom: 10,
  },
  botonCrear: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.acentoSuave,
    borderWidth: 1,
    borderColor: colors.primario,
  },
  botonCrearTexto: {
    color: colors.primario,
    fontWeight: '700',
    fontSize: fuentes.pequena,
  },

  vacio: {
    alignItems: 'center',
    paddingVertical: 24,
    borderWidth: 1,
    borderColor: colors.borde,
    borderRadius: 12,
    borderStyle: 'dashed',
  },
  vacioTexto: {
    color: colors.textoDeshabilitado,
    fontSize: fuentes.normal,
    textAlign: 'center',
    lineHeight: 22,
  },

  // Tarjeta de ruta
  tarjeta: {
    backgroundColor: colors.fondoTarjeta,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borde,
    marginBottom: 8,
    overflow: 'hidden',
  },
  tarjetaSeleccionada: {
    borderColor: colors.primario,
    backgroundColor: colors.acentoSuave,
  },
  franjaColores: { flexDirection: 'row', height: 3 },
  franjaSegmento: { flex: 1, height: 3 },
  tarjetaContenido: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  tarjetaInfo: { flex: 1 },
  tarjetaNombre: {
    color: colors.texto,
    fontSize: fuentes.normal,
    fontWeight: '600',
  },
  tarjetaMeta: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActivo: {
    backgroundColor: colors.primario,
    borderColor: colors.primario,
  },
  checkboxTexto: { color: '#fff', fontSize: 13, fontWeight: '700' },

  // Grid de fotos
  gridFotos: { gap: 3 },
  fotoItem: {
    width: '32%',
    aspectRatio: 1,
    margin: '0.66%',
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  fotoItemSeleccionada: { borderColor: colors.primario },
  fotoImagen: { flex: 1 },
  fotoCheck: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fotoCheckTexto: { color: '#fff', fontSize: 12, fontWeight: '700' },
  fotoGPS: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 8,
    padding: 2,
  },
  fotoGPSTexto: { fontSize: 10 },
});
