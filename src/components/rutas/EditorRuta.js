import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Text,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { colors, fuentes } from '../../theme';
import { MODOS_TRANSPORTE, calcularTramos } from '../../services/rutasService';
import SelectorPunto from './SelectorPunto';

const LISTA_MODOS = Object.entries(MODOS_TRANSPORTE).map(([key, val]) => ({
  key,
  ...val,
}));

export default function EditorRuta({
  visible,
  rutaInicial = null,
  onGuardar,
  onCerrar,
}) {
  const [nombre, setNombre] = useState('');
  const [puntos, setPuntos] = useState([]);
  const [calculando, setCalculando] = useState(false);
  const [selectorVisible, setSelectorVisible] = useState(false);
  const [editandoTransporteIdx, setEditandoTransporteIdx] = useState(-1);

  useEffect(() => {
    if (visible) {
      if (rutaInicial) {
        setNombre(rutaInicial.nombre || '');
        setPuntos(rutaInicial.puntos || []);
      } else {
        setNombre('');
        setPuntos([]);
      }
      setEditandoTransporteIdx(-1);
    }
  }, [visible, rutaInicial]);

  // Agregar multiples puntos desde el selector
  const onConfirmarPunto = listaCoordenadas => {
    if (!listaCoordenadas || listaCoordenadas.length === 0) return;
    setPuntos(prev => {
      let actualizados = [...prev];
      listaCoordenadas.forEach((coordenadas, i) => {
        const esElUltimoDeLaLista = i === listaCoordenadas.length - 1;
        if (actualizados.length > 0) {
          const idxUltimo = actualizados.length - 1;
          if (actualizados[idxUltimo].transporteHaciaSiguiente === null) {
            actualizados[idxUltimo] = {
              ...actualizados[idxUltimo],
              transporteHaciaSiguiente: 'auto',
            };
          }
        }
        actualizados.push({
          id: Date.now().toString() + i + Math.random().toString(36).slice(2),
          coordenadas,
          transporteHaciaSiguiente: esElUltimoDeLaLista ? null : 'auto',
        });
      });
      return actualizados;
    });
    setSelectorVisible(false);
  };

  const onCerrarSelector = () => setSelectorVisible(false);

  // Eliminar punto
  const eliminarPunto = idx => {
    Alert.alert('Eliminar punto', '¿Querés eliminar este punto?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          setPuntos(prev => {
            const nuevos = prev.filter((_, i) => i !== idx);
            if (nuevos.length > 0) {
              nuevos[nuevos.length - 1] = {
                ...nuevos[nuevos.length - 1],
                transporteHaciaSiguiente: null,
              };
            }
            return nuevos;
          });
          setEditandoTransporteIdx(-1);
        },
      },
    ]);
  };

  // Reordenar con botones arriba/abajo
  // direccion: -1 sube, +1 baja
  const moverPunto = (idx, direccion) => {
    const nuevoIdx = idx + direccion;
    if (nuevoIdx < 0 || nuevoIdx >= puntos.length) return;
    setPuntos(prev => {
      const nuevos = [...prev];
      const temp = nuevos[idx];
      nuevos[idx] = nuevos[nuevoIdx];
      nuevos[nuevoIdx] = temp;
      // El ultimo siempre tiene null, el resto mantiene su modo
      return nuevos.map((p, i) => ({
        ...p,
        transporteHaciaSiguiente:
          i === nuevos.length - 1 ? null : p.transporteHaciaSiguiente || 'auto',
      }));
    });
    setEditandoTransporteIdx(-1);
  };

  // Cambiar modo de transporte de un tramo
  const cambiarTransporte = (idx, nuevoModo) => {
    setPuntos(prev =>
      prev.map((p, i) =>
        i === idx ? { ...p, transporteHaciaSiguiente: nuevoModo } : p,
      ),
    );
    setEditandoTransporteIdx(-1);
  };

  // Guardar
  const guardar = async () => {
    if (puntos.length < 2) {
      Alert.alert('Faltan puntos', 'Una ruta necesita al menos 2 puntos.');
      return;
    }
    setCalculando(true);
    try {
      const tramos = await calcularTramos(puntos);
      onGuardar({ nombre, puntos, tramos });
    } catch (e) {
      Alert.alert('Error', 'No se pudieron calcular los tramos.');
    } finally {
      setCalculando(false);
    }
  };

  const cerrar = () => {
    setNombre('');
    setPuntos([]);
    setEditandoTransporteIdx(-1);
    onCerrar();
  };

  // Render de un punto con sus botones
  const renderPunto = (punto, idx) => {
    const esPrimero = idx === 0;
    const esUltimo = idx === puntos.length - 1;
    const modoActual = punto.transporteHaciaSiguiente
      ? MODOS_TRANSPORTE[punto.transporteHaciaSiguiente]
      : null;
    const editandoEste = editandoTransporteIdx === idx;

    return (
      <View key={punto.id}>
        <View style={estilos.tarjetaPunto}>
          {/* Botones de reorden */}
          <View style={estilos.botonesReorden}>
            <TouchableOpacity
              style={[
                estilos.botonFlecha,
                esPrimero && estilos.botonFlechaDeshabilitado,
              ]}
              onPress={() => moverPunto(idx, -1)}
              disabled={esPrimero}
            >
              <Text
                style={[
                  estilos.botonFlechaTexto,
                  esPrimero && estilos.botonFlechaTextoDeshabilitado,
                ]}
              >
                ▲
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                estilos.botonFlecha,
                esUltimo && estilos.botonFlechaDeshabilitado,
              ]}
              onPress={() => moverPunto(idx, 1)}
              disabled={esUltimo}
            >
              <Text
                style={[
                  estilos.botonFlechaTexto,
                  esUltimo && estilos.botonFlechaTextoDeshabilitado,
                ]}
              >
                ▼
              </Text>
            </TouchableOpacity>
          </View>

          {/* Número */}
          <View style={estilos.puntoNumero}>
            <Text style={estilos.puntoNumeroTexto}>{idx + 1}</Text>
          </View>

          {/* Datos */}
          <View style={estilos.puntoDatos}>
            <Text style={estilos.puntoLabel}>Punto {idx + 1}</Text>
            <Text style={estilos.puntoCoordenadas}>
              {punto.coordenadas[1].toFixed(5)},{' '}
              {punto.coordenadas[0].toFixed(5)}
            </Text>
          </View>

          {/* Eliminar */}
          <TouchableOpacity
            style={estilos.botonEliminarPunto}
            onPress={() => eliminarPunto(idx)}
          >
            <Text style={estilos.botonEliminarPuntoTexto}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Tramo hacia el siguiente */}
        {!esUltimo && modoActual && (
          <View style={estilos.tramoContenedor}>
            <View
              style={[
                estilos.tramoLinea,
                { backgroundColor: modoActual.color },
              ]}
            />
            <TouchableOpacity
              style={[
                estilos.tramoBoton,
                editandoEste && { borderColor: modoActual.color },
              ]}
              onPress={() => setEditandoTransporteIdx(editandoEste ? -1 : idx)}
            >
              <Text style={estilos.tramoEmoji}>{modoActual.emoji}</Text>
              <Text style={[estilos.tramoLabel, { color: modoActual.color }]}>
                {modoActual.label}
              </Text>
              <Text style={estilos.tramoCambiar}>
                {editandoEste ? '▴' : '▾'}
              </Text>
            </TouchableOpacity>
            <View
              style={[
                estilos.tramoLinea,
                { backgroundColor: modoActual.color },
              ]}
            />
          </View>
        )}

        {/* Panel desplegable de modos */}
        {editandoEste && (
          <View style={estilos.panelModos}>
            {LISTA_MODOS.map(modo => {
              const activo = punto.transporteHaciaSiguiente === modo.key;
              return (
                <TouchableOpacity
                  key={modo.key}
                  style={[estilos.botonModo, activo && estilos.botonModoActivo]}
                  onPress={() => cambiarTransporte(idx, modo.key)}
                >
                  <Text style={estilos.botonModoEmoji}>{modo.emoji}</Text>
                  <Text
                    style={[
                      estilos.botonModoLabel,
                      activo && { color: modo.color },
                    ]}
                  >
                    {modo.label}
                  </Text>
                  {activo && (
                    <View
                      style={[
                        estilos.botonModoIndicador,
                        { backgroundColor: modo.color },
                      ]}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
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
              {rutaInicial ? 'Editar ruta' : 'Nueva ruta'}
            </Text>
            <TouchableOpacity
              onPress={guardar}
              style={[
                estilos.botonGuardar,
                (puntos.length < 2 || calculando) && estilos.botonDeshabilitado,
              ]}
              disabled={puntos.length < 2 || calculando}
            >
              {calculando ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={estilos.botonGuardarTexto}>Guardar</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Nombre */}
          <View style={estilos.campoNombre}>
            <TextInput
              style={estilos.input}
              value={nombre}
              onChangeText={setNombre}
              placeholder="Nombre de la ruta (opcional)"
              placeholderTextColor={colors.textoDeshabilitado}
              maxLength={60}
            />
          </View>

          {/* Encabezado sección */}
          <View style={estilos.seccionHeader}>
            <Text style={estilos.seccionLabel}>
              Puntos{puntos.length > 0 ? ` (${puntos.length})` : ''}
            </Text>
            {puntos.length > 1 && (
              <Text style={estilos.seccionHint}>Usá ▲▼ para reordenar</Text>
            )}
          </View>

          {puntos.length === 0 && (
            <View style={estilos.sinPuntos}>
              <Text style={estilos.sinPuntosTexto}>
                Agregá al menos 2 puntos para crear una ruta
              </Text>
            </View>
          )}

          {/* Lista con ScrollView normal */}
          <ScrollView
            style={estilos.lista}
            contentContainerStyle={estilos.listaContenido}
            keyboardShouldPersistTaps="handled"
          >
            {puntos.map((p, idx) => renderPunto(p, idx))}
            <View style={{ height: 8 }} />
          </ScrollView>

          {/* Botón agregar */}
          <TouchableOpacity
            style={estilos.botonAgregarPunto}
            onPress={() => setSelectorVisible(true)}
          >
            <Text style={estilos.botonAgregarPuntoTexto}>
              + Agregar puntos en el mapa
            </Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <SelectorPunto
        visible={selectorVisible}
        puntosExistentes={puntos}
        onConfirmar={onConfirmarPunto}
        onCerrar={onCerrarSelector}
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
  titulo: {
    color: colors.texto,
    fontSize: fuentes.grande,
    fontWeight: '700',
  },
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
  botonDeshabilitado: { opacity: 0.4 },

  campoNombre: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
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

  seccionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  seccionLabel: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  seccionHint: {
    color: colors.textoDeshabilitado,
    fontSize: fuentes.pequena,
  },

  sinPuntos: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  sinPuntosTexto: {
    color: colors.textoDeshabilitado,
    fontSize: fuentes.normal,
    textAlign: 'center',
  },

  lista: { flex: 1 },
  listaContenido: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },

  // Tarjeta de punto
  tarjetaPunto: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.fondoTarjeta,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 10,
    gap: 10,
    marginTop: 6,
  },

  // Botones arriba/abajo
  botonesReorden: {
    flexDirection: 'column',
    gap: 2,
  },
  botonFlecha: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: colors.fondoInput,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borde,
  },
  botonFlechaDeshabilitado: {
    opacity: 0.25,
  },
  botonFlechaTexto: {
    color: colors.primario,
    fontSize: 11,
    fontWeight: '700',
  },
  botonFlechaTextoDeshabilitado: {
    color: colors.textoDeshabilitado,
  },

  puntoNumero: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.acentoSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  puntoNumeroTexto: {
    color: colors.primario,
    fontWeight: '700',
    fontSize: fuentes.normal,
  },
  puntoDatos: { flex: 1 },
  puntoLabel: {
    color: colors.texto,
    fontWeight: '600',
    fontSize: fuentes.normal,
  },
  puntoCoordenadas: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
    marginTop: 2,
  },
  botonEliminarPunto: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.fondoInput,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonEliminarPuntoTexto: {
    color: colors.error,
    fontSize: 13,
    fontWeight: '700',
  },

  // Tramo
  tramoContenedor: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
    paddingHorizontal: 10,
  },
  tramoLinea: {
    flex: 1,
    height: 2,
    opacity: 0.4,
  },
  tramoBoton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.fondoInput,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borde,
    marginHorizontal: 8,
  },
  tramoEmoji: { fontSize: 14 },
  tramoLabel: {
    fontSize: fuentes.pequena,
    fontWeight: '600',
  },
  tramoCambiar: {
    color: colors.textoSecundario,
    fontSize: 11,
  },

  // Panel de modos
  panelModos: {
    marginHorizontal: 16,
    marginTop: 4,
    backgroundColor: colors.fondoElevado,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borde,
    overflow: 'hidden',
  },
  botonModo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
  },
  botonModoActivo: { backgroundColor: colors.acentoSuave },
  botonModoEmoji: { fontSize: 17 },
  botonModoLabel: {
    flex: 1,
    color: colors.texto,
    fontSize: fuentes.normal,
    fontWeight: '500',
  },
  botonModoIndicador: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // Boton agregar
  botonAgregarPunto: {
    marginHorizontal: 16,
    marginBottom: 32,
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.primario,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  botonAgregarPuntoTexto: {
    color: colors.primario,
    fontWeight: '700',
    fontSize: fuentes.normal,
  },
});
