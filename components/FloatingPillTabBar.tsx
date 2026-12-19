import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

interface FloatingPillTabBarProps {
  state: any;
  descriptors: any;
  navigation: any;
}

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_CONFIG: Record<
  string,
  { label: string; order: number; icon: IoniconName; iconActive: IoniconName }
> = {
  browse: {
    label: 'Home',
    order: 1,
    icon: 'globe-outline',
    iconActive: 'globe',
  },
  index: {
    label: 'Download',
    order: 2,
    icon: 'arrow-down-circle-outline',
    iconActive: 'arrow-down-circle',
  },
  search: {
    label: 'Search',
    order: 3,
    icon: 'search-outline',
    iconActive: 'search',
  },
  settings: {
    label: 'Settings',
    order: 4,
    icon: 'settings-outline',
    iconActive: 'settings',
  },
};

const ROW_PADDING = 6;
export const FLOATING_TAB_BAR_HEIGHT = 64;

export function FloatingPillTabBar({
  state,
  descriptors,
  navigation,
}: FloatingPillTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 12);
  const [barWidth, setBarWidth] = useState(0);

  const visibleTabs = useMemo(() => {
    const routes = Array.isArray(state?.routes) ? state.routes : [];
    return routes
      .map((route: any, index: number) => {
        const key = String(route?.name ?? '').toLowerCase();
        const cfg = TAB_CONFIG[key];
        if (!cfg) return null;
        return {
          route,
          index,
          label: cfg.label,
          order: cfg.order,
          icon: cfg.icon,
          iconActive: cfg.iconActive,
        };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => a.order - b.order) as Array<{
      route: any;
      index: number;
      label: string;
      order: number;
      icon: IoniconName;
      iconActive: IoniconName;
    }>;
  }, [state?.routes]);

  const activePosition = Math.max(
    0,
    visibleTabs.findIndex((t) => t.index === state?.index),
  );

  const tabCount = Math.max(visibleTabs.length, 1);
  const innerWidth = Math.max(barWidth - ROW_PADDING * 2, 0);
  const tabWidth = innerWidth / tabCount;

  const slideX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (tabWidth <= 0) return;
    Animated.spring(slideX, {
      toValue: activePosition * tabWidth,
      useNativeDriver: true,
      damping: 22,
      stiffness: 240,
      mass: 0.85,
    }).start();
  }, [activePosition, tabWidth, slideX]);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - barWidth) > 1) {
      setBarWidth(w);
    }
  };

  if (visibleTabs.length === 0) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: bottomOffset }]}
    >
      <View style={styles.pillShell} onLayout={onLayout}>
        {tabWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activeCapsule,
              {
                width: tabWidth,
                transform: [{ translateX: slideX }],
              },
            ]}
          />
        )}

        {visibleTabs.map((tab) => {
          const { route, index, label, icon, iconActive } = tab;
          const options = descriptors?.[route.key]?.options ?? {};
          const isFocused = state?.index === index;

          const onPress = () => {
            try {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event?.defaultPrevented) {
                navigation.navigate(route.name);
              }
            } catch (err) {
              console.warn('Tab navigation error:', err);
            }
          };

          const onLongPress = () => {
            try {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            } catch {}
          };

          const tint = isFocused ? '#007AFF' : '#6B7280';

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [
                styles.tabButton,
                pressed && { opacity: 0.72, transform: [{ scale: 0.94 }] },
              ]}
            >
              <Ionicons
                name={isFocused ? iconActive : icon}
                size={22}
                color={tint}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  {
                    color: tint,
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 50,
  },
  pillShell: {
    width: '100%',
    maxWidth: 420,
    height: FLOATING_TAB_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    padding: ROW_PADDING,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Platform.select({
      android: {
        elevation: 10,
      },
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.14,
        shadowRadius: 18,
      },
    }),
  },
  activeCapsule: {
    position: 'absolute',
    top: ROW_PADDING,
    bottom: ROW_PADDING,
    left: ROW_PADDING,
    borderRadius: 999,
    backgroundColor: '#EEF6FF',
    borderWidth: 1,
    borderColor: '#D0E6FF',
  },
  tabButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    zIndex: 2,
    borderRadius: 999,
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.1,
  },
});
