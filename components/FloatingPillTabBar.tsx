import React from 'react';
import { StyleSheet, View, Text, Pressable, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LiquidGlassCard } from './LiquidGlassCard';

export interface FloatingTabItem {
  key: string;
  routeName: string;
  label: string;
  isFocused: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}

interface FloatingPillTabBarProps {
  state: any;
  descriptors: any;
  navigation: any;
  isDark?: boolean;
}

// Custom tab order and display labels
const TAB_CONFIG: Record<string, { label: string; order: number }> = {
  browser: { label: 'Home', order: 1 },
  transfers: { label: 'Download', order: 2 },
  index: { label: 'Download', order: 2 },
  search: { label: 'Search', order: 3 },
  feeds: { label: 'Feeds', order: 4 },
  settings: { label: 'Settings', order: 5 },
};

export function FloatingPillTabBar({
  state,
  descriptors,
  navigation,
  isDark = true,
}: FloatingPillTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 12);

  // Build sorted list with Browser -> Home (1st) and Transfers -> Download (2nd)
  const sortedRoutes = [...state.routes]
    .map((route: any, index: number) => {
      const config = TAB_CONFIG[route.name.toLowerCase()];
      return {
        route,
        index,
        order: config ? config.order : 99,
        label: config
          ? config.label
          : descriptors[route.key]?.options?.title ?? route.name,
      };
    })
    .sort((a, b) => a.order - b.order);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: bottomOffset }]}
    >
      <LiquidGlassCard
        isDark={isDark}
        intensity={55}
        borderRadius={999}
        style={styles.pillContainer}
      >
        <View style={styles.row}>
          {sortedRoutes.map(({ route, index, label }) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name, route.params);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                onPress={onPress}
                onLongPress={onLongPress}
                style={[
                  styles.tabButton,
                  isFocused && (isDark ? styles.activePillDark : styles.activePillLight),
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: isFocused
                        ? isDark
                          ? '#FFFFFF'
                          : '#0A0A0A'
                        : isDark
                          ? 'rgba(255,255,255,0.62)'
                          : 'rgba(0,0,0,0.55)',
                      fontWeight: isFocused ? '700' : '500',
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </LiquidGlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 100,
  },
  pillContainer: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 999,
    ...Platform.select({
      android: { elevation: 12 },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
      },
    }),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 999,
  },
  activePillDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  activePillLight: {
    backgroundColor: 'rgba(0, 0, 0, 0.08)',
  },
  label: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
});
