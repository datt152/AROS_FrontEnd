import { Tabs } from 'expo-router'

import { ArosHeaderBrand, ArosHeaderGreeting } from '@/components/ArosHeaderBrand'
import { tabIcon } from '@/components/TabIcon'
import { colors } from '@/theme/colors'

export default function StudentTabsLayout() {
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
        options={{ tabBarLabel: 'Tổng quan', tabBarIcon: tabIcon('home-outline') }}
      />
      <Tabs.Screen
        name="practice"
        options={{ tabBarLabel: 'Luyện tập', tabBarIcon: tabIcon('book-outline') }}
      />
      <Tabs.Screen
        name="exams"
        options={{ tabBarLabel: 'Bài thi', tabBarIcon: tabIcon('document-text-outline') }}
      />
      <Tabs.Screen
        name="account"
        options={{ tabBarLabel: 'Tài khoản', tabBarIcon: tabIcon('person-circle-outline') }}
      />
    </Tabs>
  )
}
