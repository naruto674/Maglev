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
import { LiquidGlassCard } from './LiquidGlassCard';
import { PixelIcon, type PixelIconName } from './PixelIcon';

interface FloatingPillTabBarProps {
  state: any;
  descriptors: any;
  navigation: any;
  isDark?: boolean;
}

// Sirf 4 options: Home, Download, Search, Settings
const TAB_CONFIG: Record<
  string,
  { label: string; order: number; icon: PixelIconName }
> = {
  browse: { label: 'Home', order: 1, icon: 'tab-browse' },
  index: { label: 'Download', order: 2, icon: 'tab-transfers' },
  search: { label: 'Search', order: 3, icon: 'tab-search' },
  settings: { label: 'Settings', order: 4, icon: 'tab-settings' },
};

const ROW_PADDING = 6;

export function FloatingPillTabBar({
  state,
  descriptors,
  navigation,
}: FloatingPillTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 14);
  const [barWidth, setBarWidth] = useState(0);

  // Sirf Home, Download, Search, Settings dikhayenge
  const visibleTabs = useMemo(() => {
    return [...state.routes]
      .map((route: any, index: number) => {
        const key = route.name.toLowerCase();
        const cfg = TAB_CONFIG[key];
        if (!cfg) return null;
        return {
          route,
          index,
          label: cfg.label,
          order: cfg.order,
          icon: cfg.icon,
        };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => a.order - b.order) as Array<{
      route: any;
      index: number;
      label: string;
      order: number;
      icon: PixelIconName;
    }>;
  }, [state.routes]);

  const activePosition = Math.max(
    0,
    visibleTabs.findIndex((t) => t.index === state.index),
  );

  const tabCount = Math.max(visibleTabs.length, 1);
  const innerWidth = Math.max(barWidth - ROW_PADDING * 2, 0);
  const tabWidth = innerWidth / tabCount;

  // Smooth spring sliding pill indicator
  const slideX = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(
    visibleTabs.map(() => new Animated.Value(1)),
  ).current;

  useEffect(() => {
    if (tabWidth <= 0) return;
    Animated.spring(slideX, {
      toValue: activePosition * tabWidth,
      useNativeDriver: true,
      damping: 20,
      stiffness: 220,
      mass: 0.9,
    }).start();
  }, [activePosition, tabWidth, slideX]);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - barWidth) > 1) {
      setBarWidth(w);
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: bottomOffset }]}
    >
      <View style={styles.shadowShell}>
        <LiquidGlassCard
          isDark={false}
          intensity={72}
          borderRadius={999}
          style={styles.glassPill}
        >
          <View style={styles.row} onLayout={onLayout}>
            {/* Sliding active glass capsule */}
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

            {visibleTabs.map((tab, i) => {
              const { route, index, label, icon } = tab;
              const { options } = descriptors[route.key];
              const isFocused = state.index === index;
              const scaleAnim = pressScale[i] ?? new Animated.Value(1);

              const handlePressIn = () => {
                Animated.spring(scaleAnim, {
                  toValue: 0.92,
                  useNativeDriver: true,
                  speed: 40,
                  bounciness: 6,
                }).start();
              };

              const handlePressOut = () => {
                Animated.spring(scaleAnim, {
                  toValue: 1,
                  useNativeDriver: true,
                  speed: 24,
                  bounciness: 10,
                }).start();
              };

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

              const tint = isFocused ? '#007AFF' : '#3C3C43';

              return (
                <Pressable
                  key={route.key}
                  accessibilityRole="button"
                  accessibilityState={isFocused ? { selected: true } : {}}
                  accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                  onPress={onPress}
                  onLongPress={onLongPress}
                  onPressIn={handlePressIn}
                  onPressOut={handlePressOut}
                  style={styles.tabButton}
                >
                  <Animated.View
                    style={[
                      styles.tabInner,
                      { transform: [{ scale: scaleAnim }] },
                    ]}
                  >
                    <PixelIcon name={icon} size={20} color={tint} />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.label,
                        {
                          color: tint,
                          fontWeight: isFocused ? '700' : '500',
                          opacity: isFocused ? 1 : 0.78,
                        },
                      ]}
                    >
                      {label}
                    </Text>
                  </Animated.View>
                </Pressable>
              );
            })}
          </View>
        </LiquidGlassCard>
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
    zIndex: 100,
  },
  shadowShell: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 999,
    ...Platform.select({
      android: {
        elevation: 14,
        shadowColor: '#000',
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.14,
        shadowRadius: 20,
      },
    }),
  },
  glassPill: {
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ROW_PADDING,
    position: 'relative',
  },
  activeCapsule: {
    position: 'absolute',
    top: ROW_PADDING,
    bottom: ROW_PADDING,
    left: ROW_PADDING,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.16)',
    ...Platform.select({
      android: { elevation: 3 },
      ios: {
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
      },
    }),
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    zIndex: 2,
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.15,
  },
});
