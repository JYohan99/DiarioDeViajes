import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Modal,
  Pressable,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import {
  guardarFoto,
  obtenerFotos,
  eliminarFotos,
  asignarGPSEnLote,
  obtenerViajes,
  agregarFotosAViaje,
} from '../services/almacenamiento';
import { colors, fuentes } from '../theme';
import VisorFotos from '../components/galeria/VisorFotos';
import SelectorUbicacion from '../components/galeria/SelectorUbicacion';

function Alerta({ visible, titulo, mensaje, botones, onCerrar }) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onCerrar}
    >
      <View style={alerta.fondo}>
        <View style={alerta.caja}>
          <Text style={alerta.titulo}>{titulo}</Text>
          <Text style={alerta.mensaje}>{mensaje}</Text>
          <View style={alerta.botones}>
            {botones.map((b, i) => (
              <TouchableOpacity
                key={i}
                style={[alerta.boton, b.destructivo && alerta.botonDestructivo]}
                onPress={b.onPress}
              >
                <Text
                  style={[
                    alerta.botonTexto,
                    b.destructivo && alerta.botonTextoDestructivo,
                  ]}
                >
                  {b.texto}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Modal para seleccionar a qué viaje agregar las fotos
function SelectorViaje({ visible, viajes, onSeleccionar, onCerrar }) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onCerrar}
    >
      <View style={selectorViaje.fondo}>
        <View style={selectorViaje.caja}>
          <Text style={selectorViaje.titulo}>Agregar a viaje</Text>
          {viajes.length === 0 ? (
            <Text style={selectorViaje.sinViajes}>
              No tenés viajes creados todavía.{'\n'}
              Creá uno desde la pantalla del mapa.
            </Text>
          ) : (
            viajes.map(v => (
              <TouchableOpacity
                key={v.id}
                style={selectorViaje.opcion}
                onPress={() => onSeleccionar(v)}
              >
                <Text style={selectorViaje.opcionEmoji}>🧳</Text>
                <View style={selectorViaje.opcionInfo}>
                  <Text style={selectorViaje.opcionNombre}>{v.nombre}</Text>
                  {v.fecha ? (
                    <Text style={selectorViaje.opcionFecha}>{v.fecha}</Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            ))
          )}
          <TouchableOpacity
            style={selectorViaje.botonCancelar}
            onPress={onCerrar}
          >
            <Text style={selectorViaje.botonCancelarTexto}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const alerta = StyleSheet.create({
  fondo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  caja: {
    backgroundColor: colors.fondoElevado,
    borderRadius: 16,
    padding: 24,
    width: '80%',
    borderWidth: 1,
    borderColor: colors.borde,
  },
  titulo: {
    color: colors.texto,
    fontSize: fuentes.grande,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  mensaje: {
    color: colors.textoSecundario,
    fontSize: fuentes.normal,
    lineHeight: 22,
    textAlign: 'center',
  },
  botones: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
    gap: 8,
  },
  boton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.acentoSuave,
  },
  botonDestructivo: { backgroundColor: 'rgba(255,82,82,0.15)' },
  botonTexto: {
    color: colors.primario,
    fontWeight: '600',
    fontSize: fuentes.normal,
  },
  botonTextoDestructivo: { color: colors.error },
});

const selectorViaje = StyleSheet.create({
  fondo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  caja: {
    backgroundColor: colors.fondoElevado,
    borderRadius: 16,
    padding: 20,
    width: '85%',
    borderWidth: 1,
    borderColor: colors.borde,
    maxHeight: '70%',
  },
  titulo: {
    color: colors.texto,
    fontSize: fuentes.grande,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
  },
  sinViajes: {
    color: colors.textoSecundario,
    fontSize: fuentes.normal,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 16,
  },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.fondoTarjeta,
    borderWidth: 1,
    borderColor: colors.borde,
    marginBottom: 8,
    gap: 10,
  },
  opcionEmoji: { fontSize: 22 },
  opcionInfo: { flex: 1 },
  opcionNombre: {
    color: colors.texto,
    fontSize: fuentes.normal,
    fontWeight: '600',
  },
  opcionFecha: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
    marginTop: 2,
  },
  botonCancelar: {
    marginTop: 8,
    paddingVertical: 12,
    borderRadius: 10,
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
});

export default function GaleriaScreen() {
  const [fotos, setFotos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [seleccionadas, setSeleccionadas] = useState([]);
  const [alertaConfig, setAlertaConfig] = useState(null);
  const [visorVisible, setVisorVisible] = useState(false);
  const [indiceVisor, setIndiceVisor] = useState(0);
  const [selectorGPSVisible, setSelectorGPSVisible] = useState(false);
  const [selectorViajeVisible, setSelectorViajeVisible] = useState(false);
  const [viajes, setViajes] = useState([]);
  const [fotosEnViaje, setFotosEnViaje] = useState(new Set());
  const modoSeleccion = seleccionadas.length > 0;

  const mostrarAlerta = (titulo, mensaje, botones) => {
    setAlertaConfig({ titulo, mensaje, botones });
  };

  const cerrarAlerta = () => setAlertaConfig(null);

  useFocusEffect(
    useCallback(() => {
      cargarFotos();
      cargarViajes();
    }, []),
  );

  const cargarFotos = async () => {
    setCargando(true);
    const resultado = await obtenerFotos();
    const ordenadas = resultado.sort(
      (a, b) => new Date(b.fecha) - new Date(a.fecha),
    );
    setFotos(ordenadas);
    setCargando(false);
  };

  const cargarViajes = async () => {
    const datos = await obtenerViajes();
    setViajes(datos);
    // Calcular qué fotos están en algún viaje
    const ocupadas = new Set();
    datos.forEach(v => v.fotos?.forEach(f => ocupadas.add(f.fotoId)));
    setFotosEnViaje(ocupadas);
  };

  const importarFotos = async () => {
    const resultado = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 0,
      includeExtra: true,
    });
    if (resultado.didCancel || !resultado.assets) return;
    let agregadas = 0;
    let duplicadas = 0;
    for (const asset of resultado.assets) {
      const res = await guardarFoto(asset);
      if (res.exito) agregadas++;
      else duplicadas++;
    }
    await cargarFotos();
    if (duplicadas > 0 && agregadas === 0) {
      mostrarAlerta(
        'Ya existían',
        'Todas las fotos seleccionadas ya están en tu galería.',
        [{ texto: 'OK', onPress: cerrarAlerta }],
      );
    } else if (duplicadas > 0) {
      mostrarAlerta(
        'Importación completada',
        `${agregadas} foto(s) agregadas.\n${duplicadas} ya existían en tu galería.`,
        [{ texto: 'OK', onPress: cerrarAlerta }],
      );
    }
  };

  const toggleSeleccion = id => {
    setSeleccionadas(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id],
    );
  };

  const eliminarSeleccionadas = () => {
    mostrarAlerta(
      'Eliminar fotos',
      `¿Querés eliminar ${seleccionadas.length} foto(s) de la galería? Los archivos originales no se borrarán.`,
      [
        { texto: 'Cancelar', onPress: cerrarAlerta },
        {
          texto: 'Eliminar',
          destructivo: true,
          onPress: async () => {
            cerrarAlerta();
            await eliminarFotos(seleccionadas);
            setSeleccionadas([]);
            await cargarFotos();
          },
        },
      ],
    );
  };

  const asignarGPSSeleccionadas = async ({ lat, lon }) => {
    setSelectorGPSVisible(false);
    const cantidad = seleccionadas.length;
    await asignarGPSEnLote(seleccionadas, { lat, lon });
    setSeleccionadas([]);
    await cargarFotos();
    mostrarAlerta(
      'GPS asignado',
      `Coordenadas asignadas a ${cantidad} foto(s) correctamente.`,
      [{ texto: 'OK', onPress: cerrarAlerta }],
    );
  };

  const abrirSelectorViaje = async () => {
    await cargarViajes();
    setSelectorViajeVisible(true);
  };

  const onSeleccionarViaje = async viaje => {
    setSelectorViajeVisible(false);
    const cantidad = seleccionadas.length;
    const nuevasFotos = seleccionadas.map(fotoId => ({
      fotoId,
      rutaId: null,
      puntoIdx: null,
    }));
    await agregarFotosAViaje(viaje.id, nuevasFotos);
    setSeleccionadas([]);
    mostrarAlerta(
      'Fotos agregadas',
      `${cantidad} foto(s) agregadas al viaje "${viaje.nombre}".`,
      [{ texto: 'OK', onPress: cerrarAlerta }],
    );
  };

  const renderFoto = ({ item, index }) => {
    const estaSeleccionada = seleccionadas.includes(item.id);
    return (
      <TouchableOpacity
        style={[estilos.foto, estaSeleccionada && estilos.fotoSeleccionada]}
        onPress={() => {
          if (modoSeleccion) toggleSeleccion(item.id);
          else {
            setIndiceVisor(index);
            setVisorVisible(true);
          }
        }}
        onLongPress={() => toggleSeleccion(item.id)}
        activeOpacity={0.8}
      >
        <Image source={{ uri: item.uri }} style={estilos.imagen} />
        {!estaSeleccionada && (item.gps || fotosEnViaje.has(item.id)) && (
          <View style={estilos.badgeGPS}>
            <Text style={estilos.badgeGPSTexto}>
              {fotosEnViaje.has(item.id) ? '🧳' : '📍'}
            </Text>
          </View>
        )}
        {estaSeleccionada && (
          <View style={estilos.checkOverlay}>
            <View style={estilos.checkCirculo}>
              <Text style={estilos.checkTexto}>✓</Text>
            </View>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={estilos.contenedor}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={colors.fondoElevado}
      />

      <View style={estilos.header}>
        {modoSeleccion ? (
          <>
            <TouchableOpacity onPress={() => setSeleccionadas([])}>
              <Text style={estilos.headerBotonCancelar}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={estilos.headerTitulo}>
              {seleccionadas.length} seleccionadas
            </Text>
            <View style={estilos.headerAcciones}>
              <TouchableOpacity
                style={estilos.botonAccion}
                onPress={abrirSelectorViaje}
              >
                <Text style={estilos.botonAccionTexto}>🧳</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={estilos.botonGPS}
                onPress={() => setSelectorGPSVisible(true)}
              >
                <Text style={estilos.botonGPSTexto}>📍 GPS</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={eliminarSeleccionadas}
                style={estilos.botonEliminar}
              >
                <Text style={estilos.botonEliminarTexto}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <Text style={estilos.headerTitulo}>Galería</Text>
        )}
      </View>

      {cargando ? (
        <View style={estilos.centro}>
          <ActivityIndicator size="large" color={colors.primario} />
        </View>
      ) : fotos.length === 0 ? (
        <View style={estilos.centro}>
          <Text style={estilos.textoVacioIcono}>📷</Text>
          <Text style={estilos.textoVacioTitulo}>Sin fotos aún</Text>
          <Text style={estilos.textoVacioSub}>
            Tocá el botón + para agregar fotos
          </Text>
        </View>
      ) : (
        <FlatList
          data={fotos}
          renderItem={renderFoto}
          keyExtractor={item => item.id}
          numColumns={3}
          contentContainerStyle={estilos.grid}
        />
      )}

      {!modoSeleccion && (
        <TouchableOpacity
          style={estilos.fab}
          onPress={importarFotos}
          activeOpacity={0.85}
        >
          <Text style={estilos.fabTexto}>+</Text>
        </TouchableOpacity>
      )}

      {alertaConfig && (
        <Alerta
          visible={true}
          titulo={alertaConfig.titulo}
          mensaje={alertaConfig.mensaje}
          botones={alertaConfig.botones}
          onCerrar={cerrarAlerta}
        />
      )}

      <VisorFotos
        visible={visorVisible}
        fotos={fotos}
        indiceInicial={indiceVisor}
        onCerrar={() => setVisorVisible(false)}
        onActualizar={cargarFotos}
      />

      <SelectorUbicacion
        visible={selectorGPSVisible}
        onConfirmar={asignarGPSSeleccionadas}
        onCerrar={() => setSelectorGPSVisible(false)}
      />

      <SelectorViaje
        visible={selectorViajeVisible}
        viajes={viajes}
        onSeleccionar={onSeleccionarViaje}
        onCerrar={() => setSelectorViajeVisible(false)}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colors.fondo },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.fondoElevado,
    borderBottomColor: colors.borde,
    borderBottomWidth: 1,
  },
  headerTitulo: {
    color: colors.texto,
    fontSize: fuentes.titulo,
    fontWeight: 'bold',
  },
  headerBotonCancelar: { color: colors.primario, fontSize: fuentes.grande },
  headerAcciones: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  botonAccion: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(76,195,247,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.acento,
  },
  botonAccionTexto: { fontSize: 18 },
  botonEliminar: {
    backgroundColor: 'rgba(255,82,82,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  botonEliminarTexto: {
    color: colors.error,
    fontWeight: '600',
    fontSize: fuentes.normal,
  },
  botonGPS: {
    backgroundColor: 'rgba(30,144,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primario,
  },
  botonGPSTexto: {
    color: colors.primario,
    fontWeight: '600',
    fontSize: fuentes.normal,
  },
  grid: { padding: 1 },
  foto: { width: '33.33%', aspectRatio: 1, padding: 1 },
  fotoSeleccionada: { opacity: 0.6 },
  imagen: { flex: 1, backgroundColor: colors.fondoTarjeta },
  badgeGPS: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 10,
    padding: 2,
  },
  badgeGPSTexto: { fontSize: 10 },
  checkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(30,144,255,0.3)',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    padding: 6,
  },
  checkCirculo: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkTexto: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  textoVacioIcono: { fontSize: 52, marginBottom: 16 },
  textoVacioTitulo: {
    color: colors.texto,
    fontSize: fuentes.grande,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  textoVacioSub: { color: colors.textoSecundario, fontSize: fuentes.normal },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primario,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.primario,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  fabTexto: {
    color: '#fff',
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '300',
  },
});
