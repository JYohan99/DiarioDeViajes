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

const SNAP_POINTS = ['45%', '92%'];

export default function PanelViajes({
  viajes = [],
  abierto,
  onCerrar,
  onToggleVisibilidad,
  onVerViaje,
  onEditarViaje,
  onEliminarViaje,
  onNuevoViaje,
}) {
  const bottomSheetRef = useRef(null);
  const snapPoints = useMemo(() => SNAP_POINTS, []);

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

  const confirmarEliminar = viaje => {
    Alert.alert(
      'Eliminar viaje',
      `¿Querés eliminar "${viaje.nombre}"? Las rutas y fotos no se borrarán.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => onEliminarViaje(viaje.id),
        },
      ],
    );
  };

  const formatearFecha = fecha => {
    if (!fecha) return '';
    const [anio, mes, dia] = fecha.split('-');
    return `${dia}/${mes}/${anio}`;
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
          <Text style={estilos.cabeceraTitulo}>Viajes</Text>
          {viajes.length > 0 && (
            <View style={estilos.badge}>
              <Text style={estilos.badgeTexto}>{viajes.length}</Text>
            </View>
          )}
        </View>
        <View style={estilos.cabeceraAcciones}>
          <TouchableOpacity style={estilos.botonNuevo} onPress={onNuevoViaje}>
            <Text style={estilos.botonNuevoTexto}>+ Nuevo viaje</Text>
          </TouchableOpacity>
          <TouchableOpacity style={estilos.botonCerrar} onPress={onCerrar}>
            <Text style={estilos.botonCerrarTexto}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Lista */}
      <BottomSheetScrollView contentContainerStyle={estilos.lista}>
        {viajes.length === 0 ? (
          <View style={estilos.vacio}>
            <Text style={estilos.vacioEmoji}>🧳</Text>
            <Text style={estilos.vacioTexto}>
              Todavía no tenés viajes guardados
            </Text>
            <TouchableOpacity
              style={estilos.botonCrearPrimero}
              onPress={onNuevoViaje}
            >
              <Text style={estilos.botonCrearPrimeroTexto}>
                Crear primer viaje
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          viajes.map(viaje => (
            <View key={viaje.id} style={estilos.tarjeta}>
              <View style={estilos.tarjetaContenido}>
                <View style={estilos.tarjetaInfo}>
                  <Text style={estilos.tarjetaNombre} numberOfLines={1}>
                    {viaje.nombre}
                  </Text>
                  <View style={estilos.tarjetaMeta}>
                    {viaje.fecha ? (
                      <Text style={estilos.tarjetaFecha}>
                        📅 {formatearFecha(viaje.fecha)}
                      </Text>
                    ) : null}
                    <Text style={estilos.tarjetaDetalle}>
                      {viaje.rutaIds?.length || 0} ruta
                      {viaje.rutaIds?.length !== 1 ? 's' : ''}
                      {'  '}
                      {viaje.fotos?.length || 0} foto
                      {viaje.fotos?.length !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  {viaje.descripcion ? (
                    <Text style={estilos.tarjetaDescripcion} numberOfLines={2}>
                      {viaje.descripcion}
                    </Text>
                  ) : null}
                </View>

                <View style={estilos.tarjetaAcciones}>
                  <Switch
                    value={viaje.visible}
                    onValueChange={() => onToggleVisibilidad(viaje.id)}
                    trackColor={{
                      false: colors.fondoInput,
                      true: colors.acentoSuave,
                    }}
                    thumbColor={
                      viaje.visible
                        ? colors.primario
                        : colors.textoDeshabilitado
                    }
                  />
                  <TouchableOpacity
                    style={estilos.botonAccion}
                    onPress={() => onVerViaje(viaje)}
                  >
                    <Text style={estilos.botonAccionTexto}>👁</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={estilos.botonAccion}
                    onPress={() => onEditarViaje(viaje)}
                  >
                    <Text style={estilos.botonAccionTexto}>✎</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={estilos.botonAccion}
                    onPress={() => confirmarEliminar(viaje)}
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
    backgroundColor: colors.acento,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeTexto: {
    color: colors.fondo,
    fontSize: fuentes.pequena,
    fontWeight: '700',
  },
  cabeceraAcciones: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  botonNuevo: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.acento,
  },
  botonNuevoTexto: {
    color: colors.fondo,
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
  botonCrearPrimero: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.acento,
  },
  botonCrearPrimeroTexto: {
    color: colors.fondo,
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
    marginBottom: 4,
  },
  tarjetaMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  tarjetaFecha: {
    color: colors.acento,
    fontSize: fuentes.pequena,
    fontWeight: '600',
  },
  tarjetaDetalle: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
  },
  tarjetaDescripcion: {
    color: colors.textoSecundario,
    fontSize: fuentes.pequena,
    marginTop: 4,
    lineHeight: 18,
    fontStyle: 'italic',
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
