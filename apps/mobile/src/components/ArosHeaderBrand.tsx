import { StyleSheet, Text, View } from 'react-native'

import { ArosBrand } from '@/components/ArosBrand'
import { useMe } from '@/features/auth/hooks/useMe'
import { colors } from '@/theme/colors'

/** Logo AROS góc trái header. */
export function ArosHeaderBrand() {
  return (
    <View style={styles.brandWrap}>
      <ArosBrand size="sm" />
    </View>
  )
}

/** "Xin chào, Tên" cùng hàng header — tên màu logo (#2FAAF0). */
export function ArosHeaderGreeting() {
  const meQuery = useMe()
  const name = meQuery.data?.fullName?.trim() || meQuery.data?.email || '…'

  return (
    <View style={styles.greetingWrap}>
      <Text style={styles.greeting} numberOfLines={1}>
        Xin chào,{' '}
        <Text style={styles.userName}>{name}</Text>
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  brandWrap: {
    marginLeft: 12,
    marginRight: 8,
  },
  greetingWrap: {
    marginRight: 16,
    maxWidth: 220,
  },
  greeting: {
    fontSize: 14,
    color: colors.textMuted,
  },
  userName: {
    fontWeight: '700',
    color: colors.brand,
  },
})
