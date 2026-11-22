import { Image, StyleSheet, View } from 'react-native'

type ArosBrandProps = {
  size?: 'sm' | 'md'
}

export function ArosBrand({ size = 'md' }: ArosBrandProps) {
  const logoSize = size === 'sm' ? 32 : 48
  const wordHeight = size === 'sm' ? 16 : 22

  return (
    <View style={styles.row}>
      <Image
        source={require('../../assets/logo.png')}
        style={{ width: logoSize, height: logoSize }}
        resizeMode="contain"
        accessibilityLabel="Logo AROS"
      />
      <Image
        source={require('../../assets/aros.png')}
        style={{ height: wordHeight, width: wordHeight * 4.4 }}
        resizeMode="contain"
        accessibilityLabel="AROS"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
})
