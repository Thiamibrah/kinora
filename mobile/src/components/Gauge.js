// Jauge en arc à segments (inspirée de « Daily Performance » de la planche).
//   <Gauge value={72} label="Régularité" />   value : 0 à 100, ou null (« — »)
import Svg, { Path } from 'react-native-svg';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme/tokens';

const SEGMENTS = 22;
const START = Math.PI; // arc de 180° (gauche → droite, par le haut)

export default function Gauge({ value, size = 132 }) {
  const r = size / 2 - 8;
  const cx = size / 2;
  const cy = size / 2 + 4;
  const lit = value == null ? 0 : Math.round((value / 100) * SEGMENTS);
  const segs = Array.from({ length: SEGMENTS }, (_, i) => {
    const a = START + (i + 0.5) * (Math.PI / SEGMENTS);
    const inner = r - 14;
    return {
      d: `M ${cx + inner * Math.cos(a)} ${cy + inner * Math.sin(a)} L ${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`,
      on: i < lit,
    };
  });
  return (
    <View style={{ width: size, height: size / 2 + 26, alignItems: 'center' }}>
      <Svg width={size} height={size / 2 + 10}>
        {segs.map((s, i) => (
          <Path key={i} d={s.d} stroke={s.on ? colors.accent : colors.line} strokeWidth={5} strokeLinecap="round" />
        ))}
      </Svg>
      <Text style={styles.value}>{value == null ? '—' : value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  value: { position: 'absolute', bottom: 0, fontFamily: fonts.bodyBold, fontSize: 30, color: colors.accent },
});
