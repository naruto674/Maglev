import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Animated, BackHandler, StyleSheet, View } from 'react-native';
import { DebugPressable as Pressable } from '../../components/ui/DebugPressable';
import { Tabs, useFocusEffect } from 'expo-router';
import type { BottomTabBarButtonProps } from 'expo-router/build/layouts/Tabs';
import { TAB_BAR_HEIGHT, useTabBarStyle } from '../../components/tabBarStyle';
import { FloatingPillTabBar } from '../../components/FloatingPillTabBar';
import { haptic } from '../../constants/haptics';
import { PixelIcon, PixelIconName } from '../../components/PixelIcon';
import { TabGlyph, useTabMove } from '../../components/tabs/TabGlyph';
import { TAB_GLYPHS, type TabGlyphName } from '../../components/tabs/tabGlyphs';
import { visibleTabs, type TabId } from '../../components/tabs/tabPrefs';
import { useTabPrefs } from '../../components/tabs/tabPrefsStore';
import { PRESS_SINK, animateTo, useReduceMotion } from '../../components/motion';
import { useTheme } from '../../context/ThemeContext';
import { useAssistantPrefs } from '../../utils/prefs/assistantApp';
import { ThemeColors, fontFamily, motion, spacing, type, withAlpha } from '../../constants/theme';
import { badgeLabel, useFeedsNewCount } from '../../utils/feeds';
import { startFeedsBadge } from '../../utils/feedsBadgeStart';
import { useUnseenReply } from '../../utils/assistantApp/unseenReply';

const PILL_W = 56;
const PILL_H = 28;
const ICON = 20;

type TabIcon = PixelIconName | TabGlyphName;
type TabButtonProps = BottomTabBarButtonProps & { icon: TabIcon; title: string; badge?: number; dot?: boolean };

function TabButton({
  icon,
  title,
  badge,
  dot,
  children: _children,
  href: _href,
  android_ripple: _ripple,
  pressColor: _pressColor,
  pressOpacity: _pressOpacity,
  hoverEffect: _hoverEffect,
  ref: _ref,
  style,
  onPressIn,
  onPressOut,
  ...rest
}: TabButtonProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const reduce = useReduceMotion();
  const focused = rest['aria-selected'] === true;
  const hasGlyph = icon in TAB_GLYPHS;
  const badgeText = badgeLabel(badge ?? 0);
  const a11yLabel = badgeText ? `${rest['aria-label'] ?? title}, ${badge} new` : dot ? `${rest['aria-label'] ?? title}, new reply` : rest['aria-label'];

  const focus = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const sink = useRef(new Animated.Value(0)).current;
  const move = useTabMove(focused, reduce);

  const anim = useRef({
    off: focus.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    pillScaleX: focus.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }),
    sinkY: sink.interpolate({ inputRange: [0, 1], outputRange: [0, PRESS_SINK] }),
  }).current;

  useEffect(() => {
    animateTo(focus, focused ? 1 : 0, motion.duration.focus, reduce);
  }, [focused, reduce, focus]);

  return (
    <Pressable
      {...rest}
      aria-label={a11yLabel}
      style={[style, styles.button]}
      onPressIn={(e) => {
        animateTo(sink, 1, motion.duration.press, reduce);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        animateTo(sink, 0, motion.duration.release, reduce);
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[styles.iconWrap, { transform: [{ translateY: anim.sinkY }] }]}>
        <Animated.View style={[styles.pill, { opacity: focus, transform: [{ scaleX: anim.pillScaleX }] }]} />
        <View style={styles.glyph}>
          <Animated.View style={{ opacity: anim.off }}>
            {hasGlyph ? (
              <TabGlyph name={icon as TabGlyphName} color={colors.textMuted} progress={move} />
            ) : (
              <PixelIcon name={icon as PixelIconName} size={ICON} color={colors.textMuted} />
            )}
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: focus }]}>
            {hasGlyph ? (
              <TabGlyph name={icon as TabGlyphName} color={colors.accentText} progress={move} />
            ) : (
              <PixelIcon name={icon as PixelIconName} size={ICON} color={colors.accentText} />
            )}
          </Animated.View>
        </View>
        {badgeText ? (
          <View style={styles.badge} pointerEvents="none" importantForAccessibility="no-hide-descendants">
            <Animated.Text numberOfLines={1} style={styles.badgeText}>
              {badgeText}
            </Animated.Text>
          </View>
        ) : dot && !focused ? (
          <View style={styles.dot} pointerEvents="none" importantForAccessibility="no-hide-descendants" />
        ) : null}
      </Animated.View>
      <View style={styles.labelWrap}>
        <Animated.Text numberOfLines={1} style={[styles.label, styles.labelOn, { opacity: focus }]}>
          {title}
        </Animated.Text>
        <Animated.Text numberOfLines={1} style={[styles.label, styles.labelOff, { opacity: anim.off }]}>
          {title}
        </Animated.Text>
      </View>
    </Pressable>
  );
}

export default function TabLayout() {
  const { dark } = useTheme();
  const tabBarStyle = useTabBarStyle();

  const assistant = useAssistantPrefs();
  const prefs = useTabPrefs();
  const feedsNew = useFeedsNewCount();
  const unseenReply = useUnseenReply();
  useEffect(() => startFeedsBadge(), []);

  const tab = (name: string, title: string, icon: TabIcon, hidden = false, freeze = false, badge = 0, dot = false) => (
    <Tabs.Screen
      name={name}
      activityEnabled={freeze}
      options={
        hidden
          ? { href: null, title }
          : {
              title,
              tabBarAccessibilityLabel: title,
              tabBarButton: (props) => <TabButton {...props} icon={icon} title={title} badge={badge} dot={dot} />,
            }
      }
    />
  );

  // Browser -> Home (1st), Transfers -> Download (2nd)
  const shown = visibleTabs(prefs, { assistantEnabled: assistant.enabled });
  const screens: Record<TabId, React.ReactElement> = {
    browse: tab('browse', 'Home', 'tab-browse', !shown.includes('browse')),
    index: tab('index', 'Download', 'tab-transfers', !shown.includes('index')),
    search: tab('search', 'Search', 'tab-search', !shown.includes('search')),
    feeds: tab('feeds', 'Feeds', 'tab-feeds', !shown.includes('feeds'), true, feedsNew),
    settings: tab('settings', 'Settings', 'tab-settings', !shown.includes('settings'), true),
    assistant: tab('assistant', 'Assistant', 'tab-assistant', !shown.includes('assistant'), false, 0, unseenReply),
  };

  // Fixed order: Home (browse) 1st, Download (index) 2nd, then remaining tabs
  const orderedIds: TabId[] = [
    'browse',
    'index',
    ...prefs.order.filter((id) => id !== 'browse' && id !== 'index'),
  ];

  const current = useRef<{ name: string; go: (name: string) => void } | null>(null);
  const was = useRef<TabId[]>(shown);
  useEffect(() => {
    const open = current.current;
    if (open && was.current.includes(open.name as TabId) && !shown.includes(open.name as TabId)) open.go('browse');
    was.current = shown;
  }, [shown.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        const open = current.current;
        if (!open || open.name === 'browse') return false;
        open.go('browse');
        return true;
      });
      return () => sub.remove();
    }, []),
  );

  return (
    <Tabs
      tabBar={(props) => <FloatingPillTabBar {...props} isDark={dark} />}
      screenListeners={({ route, navigation }) => ({
        tabPress: () => haptic('select'),
        focus: () => {
          current.current = { name: route.name, go: (name) => navigation.navigate(name as never) };
        },
      })}
      screenOptions={{
        lazy: true,
        headerShown: false,
        tabBarStyle,
        tabBarItemStyle: { height: TAB_BAR_HEIGHT, justifyContent: 'center' },
      }}
    >
      {orderedIds.map((id) => screens[id])}
    </Tabs>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    button: { justifyContent: 'center', alignItems: 'center', padding: 0 },
    iconWrap: { alignItems: 'center', justifyContent: 'center', width: PILL_W, height: PILL_H },
    pill: {
      position: 'absolute',
      width: PILL_W,
      height: PILL_H,
      borderRadius: 8,
      backgroundColor: withAlpha(c.accent, 0.16),
    },
    badge: {
      position: 'absolute',
      top: -4,
      right: 2,
      minWidth: 16,
      height: 16,
      paddingHorizontal: spacing.xs,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.text,
    },
    dot: { position: 'absolute', top: -2, right: 6, width: 8, height: 8, backgroundColor: c.accent },
    badgeText: { fontSize: 10, lineHeight: 12, fontFamily: fontFamily.bodyStrong, color: c.bg, fontVariant: ['tabular-nums'] },
    glyph: { width: ICON, height: ICON },
    labelWrap: { marginTop: 2, alignItems: 'center' },
    label: { fontSize: type.size.xs, textAlign: 'center' },
    labelOn: { fontFamily: fontFamily.bodyStrong, color: c.text },
    labelOff: { position: 'absolute', left: 0, right: 0, top: 0, fontFamily: fontFamily.body, color: c.textMuted },
  });

export { ErrorBoundary } from '../../components/ErrorScreen';
