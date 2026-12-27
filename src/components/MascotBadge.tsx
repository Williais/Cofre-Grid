import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Rect, Path, Line } from 'react-native-svg';
import { COLORS } from '../theme/tokens';

interface MascotBadgeProps {
  mood?: 'idle' | 'happy' | 'fire';
  size?: number;
  accentColor?: string;
}

export function MascotBadge({
  mood = 'idle',
  size = 54,
  accentColor = COLORS.accent,
}: MascotBadgeProps) {
  return (
    <View style={[styles.wrap, { width: size, height: size, borderRadius: size * 0.34 }]}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Rect x="4" y="4" width="56" height="56" rx="18" fill="#181820" stroke={COLORS.border} strokeWidth="2" />
        <Line x1="32" y1="10" x2="32" y2="17" stroke={accentColor} strokeWidth="3" strokeLinecap="round" />
        <Circle cx="32" cy="9" r="3" fill={accentColor} />
        <Rect x="14" y="18" width="36" height="30" rx="11" fill="#23232E" stroke={accentColor} strokeWidth="2" />
        <Rect x="24" y="21" width="16" height="2.5" rx="1.2" fill="#09090B" />

        {mood === 'fire' ? (
          <>
            <Path d="M21 31 L24 28 L27 31" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <Path d="M37 31 L40 28 L43 31" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <Path d="M25 38 Q32 45 39 38" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </>
        ) : mood === 'happy' ? (
          <>
            <Circle cx="24" cy="31" r="2.8" fill={accentColor} />
            <Circle cx="40" cy="31" r="2.8" fill={accentColor} />
            <Path d="M26 39 Q32 43 38 39" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </>
        ) : (
          <>
            <Circle cx="24" cy="32" r="2.6" fill={COLORS.textPrimary} />
            <Circle cx="40" cy="32" r="2.6" fill={COLORS.textPrimary} />
            <Line x1="27" y1="40" x2="37" y2="40" stroke={COLORS.textSecondary} strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}

        <Circle cx="12" cy="33" r="3" fill="#2C2C38" />
        <Circle cx="52" cy="33" r="3" fill="#2C2C38" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
