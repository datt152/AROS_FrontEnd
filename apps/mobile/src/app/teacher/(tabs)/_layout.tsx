import { Tabs } from 'expo-router'

import { ArosHeaderBrand, ArosHeaderGreeting } from '@/components/ArosHeaderBrand'
import { tabIcon } from '@/components/TabIcon'
import { colors } from '@/theme/colors'

export default function TeacherTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        headerLeft: () => <ArosHeaderBrand />,
        headerRight: () => <ArosHeaderGreeting />,
        headerTitle: () => null,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ tabBarLabel: 'Chấm OMR', tabBarIcon: tabIcon('scan-outline') }}
      />
      <Tabs.Screen
        name="account"
        options={{ tabBarLabel: 'Tài khoản', tabBarIcon: tabIcon('person-circle-outline') }}
      />
    </Tabs>
  )
}
