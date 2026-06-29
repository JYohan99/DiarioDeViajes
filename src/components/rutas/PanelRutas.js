import React, { useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { colors, fuentes } from '../../theme';
import { MODOS_TRANSPORTE } from '../../services/rutasService';

const SNAP_POINTS = ['45%', '92%'];

export default function PanelRutas({
  rutas = [],
  abierto,
  onCerrar,
  onToggleVisibilidad,
  onEditarRuta,
  onEliminarRuta,
  onNuevaRuta,
}) {
  const bottomSheetRef = useRef(null);
  const snapPoints = useMemo(() => SNAP_POINTS, []);

  // Abrir o cerrar desde afuera según prop `abierto`
  useEffect(() => {
    if (abierto) {
      bottomSheetRef.current?.snapToIndex(0);
    } else {
      bottomSheetRef.current?.close();
    }
  }, [abierto]);

  const handleSheetChange = useCallback(
    index => {
      if (index === -1) onCerrar();
    },
    [onCerrar],
  );

  const confirmarEliminar = ruta => {
    Alert.alert(
      'Eliminar ruta',
      `¿Querés eliminar "${ruta.nombre}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => onEliminarRuta(ruta.id),
        },
      ],
    );
  };

  const resumenModos = ruta => {
    const modos = new Set();
    ruta.puntos?.forEach(p => {
      if (p.transporteHaciaSiguiente) modos.add(p.transporteHaciaSiguiente);
    });
    return [...modos].map(m => MODOS_TRANSPORTE[m]?.emoji).join('  ');
  };

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={-1}
      snapPoints={snapPoints}
      onChange={handleSheetChange}
      enablePanDownToClose
      backgroundStyle={estilos.fondo}
      handleIndicatorStyle={estilos.indicador}
    >
      {/* Cabecera */}
      <View style={estilos.cabecera}>
        <View style={estilos.cabeceraIzq}>
          <Text style={estilos.cabeceraTitulo}>Rutas</Text>
          {rutas.length > 0 && (
            <View style={estilos.badge}>
              <Text style={estilos.badgeTexto}>{rutas.length}</Text>
            </View>
          )}
        </View>
        <View style={estilos.cabeceraAcciones}>
          <TouchableOpacity style={estilos.botonNueva} onPress={onNuevaRuta}>
            <Text style={estilos.botonNuevaTexto}>+ Nueva ruta</Text>
          </TouchableOpacity>
          <TouchableOpacity style={estilos.botonCerrar} onPress={onCerrar}>
            <Text style={estilos.botonCerrarTexto}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Lista */}
      <BottomSheetScrollView contentContainerStyle={estilos.lista}>
        {rutas.length === 0 ? (
          <View style={estilos.vacio}>
            <Text style={estilos.vacioEmoji}>🛤️</Text>
            <Text style={estilos.vacioTexto}>
              Todavía no tenés rutas guardadas
            </Text>
            <TouchableOpacity
              style={estilos.botonCrearPrimera}
              onPress={onNuevaRuta}
            >
              <Text style={estilos.botonCrearPrimeraTexto}>
                Crear primera ruta
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          rutas.map(ruta => (
            <View key={ruta.id} style={estilos.tarjeta}>
              {/* Franja de colores de tramos */}
              <View style={estilos.franjaColores}>
                {ruta.tramos?.map((tramo, idx) => (
                  <View
                    key={idx}
                    style={[
                      estilos.franjaSegmento,
                      { backgroundColor: tramo.color },
                    ]}
                  />
                ))}
              </View>

              <View style={estilos.tarjetaContenido}>
                <View style={estilos.tarjetaInfo}>
                  <Text style={estilos.tarjetaNombre} numberOfLines={1}>
                    {ruta.nombre}
                  </Text>
                  <Text style={estilos.tarjetaMeta}>
                    {ruta.puntos?.length || 0} puntos{'   '}
                    {resumenModos(ruta)}
                  </Text>
                </View>

                <View style={estilos.tarjetaAcciones}>
                  <Switch
                    value={ruta.visible}
                    onValueChange={() => onToggleVisibilidad(ruta.id)}
                    trackColor={{
                      false: colors.fondoInput,
                      true: colors.acentoSuave,
                    }}
                    thumbColor={
                      ruta.visible ? colors.primario : colors.textoDeshabilitado
                    }
                  />
                  <TouchableOpacity
                    style={estilos.botonAccion}
                    onPress={() => onEditarRuta(ruta)}
                  >
                    <Text style={estilos.botonAccionTexto}>✎</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={estilos.botonAccion}
                    onPress={() => confirmarEliminar(ruta)}
                  >
                    <Text
                      style={[
                        estilos.botonAccionTexto,
                        { color: colors.error },
                      ]}
                    >
                      🗑
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
        <View style={{ height: 24 }} />
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const estilos = StyleSheet.create({
  fondo: {
    backgroundColor: colors.fondoElevado,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  indicador: {
    backgroundColor: colors.borde,
    width: 40,
  },

  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
  },
  cabeceraIzq: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cabeceraTitulo: {
    color: colors.texto,
    fontSize: fuentes.grande,
    fontWeight: '700',
  },
  badge: {
    backgroundColor: colors.primario,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeTexto: {
    color: '#fff',
    fontSize: fuentes.pequena,
    fontWeight: '700',
  },
  cabeceraAcciones: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  botonNueva: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.primario,
  },
  botonNuevaTexto: {
    color: '#fff',
    fontWeight: '700',
    fontSize: fuentes.pequena,
  },
  botonCerrar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.fondoInput,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonCerrarTexto: {
    color: colors.textoSecundario,
    fontSize: 14,
  },

  lista: {
    paddingHorizontal: 14,
    paddingTop: 12,
  },

  vacio: {
    alignItems: 'center',
    paddingVertical: 36,
    gap: 10,
  },
  vacioEmoji: { fontSize: 40 },
  vacioTexto: {
    color: colors.textoSecundario,
    fontSize: fuentes.normal,
    textAlign: 'center',
  },
  botonCrearPrimera: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.primario,
  },
  botonCrearPrimeraTexto: {
    color: '#fff',
    fontWeight: '700',
    fontSize: fuentes.normal,
  },

  tarjeta: {
    backgroundColor: colors.fondoTarjeta,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borde,
    marginBottom: 10,
    overflow: 'hidden',
  },
  franjaColores: {
    flexDirection: 'row',
    height: 4,
  },
  franjaSegmento: {
    flex: 1,
    height: 4,
  },
  tarjetaContenido: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  tarjetaInfo: { flex: 1 },
  tarjetaNombre: {
    color: colors.texto,
    fontSize: fuentes.normal,
    fontWeight: '700',
  },
  tarjetaMeta: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
    marginTop: 3,
  },
  tarjetaAcciones: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  botonAccion: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.fondoInput,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonAccionTexto: {
    color: colors.textoSecundario,
    fontSize: 16,
  },
});
