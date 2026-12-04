import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fonts, radius, space, type } from '../theme/tokens';

/**
 * Champ de saisie avec libellé et message d'erreur.
 *   <TextField label="Pages lues" value={pages} onChangeText={setPages}
 *              keyboardType="number-pad" error={errors.pages} />
 * Les autres props (secureTextEntry, autoComplete…) sont transmises au TextInput.
 */
export default function TextField({ label, error, ...inputProps }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        style={[styles.input, error && styles.inputError]}
        accessibilityLabel={label}
        {...inputProps}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2 },
  label: { ...type.small, color: colors.muted },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.field,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
  },
  inputError: { borderColor: colors.danger },
  error: { ...type.small, color: colors.danger },
});
