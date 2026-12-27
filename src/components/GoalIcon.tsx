import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Car,
  Home,
  Laptop,
  PiggyBank,
  Plane,
  Rocket,
  Shield,
  Sparkles,
} from 'lucide-react-native';
import { GoalIconName } from '../types/goal';
import { COLORS, RADIUS } from '../theme/tokens';

interface GoalIconProps {
  name?: GoalIconName;
  color?: string;
  size?: number;
  boxSize?: number;
}

export const GOAL_ICONS: { key: GoalIconName; label: string }[] = [
  { key: 'piggy', label: 'Cofre' },
  { key: 'shield', label: 'Reserva' },
  { key: 'rocket', label: 'Meta' },
  { key: 'car', label: 'Carro' },
  { key: 'home', label: 'Casa' },
  { key: 'plane', label: 'Viagem' },
  { key: 'laptop', label: 'Tech' },
  { key: 'sparkles', label: 'Sonho' },
];

export function GoalIcon({
  name = 'piggy',
  color = COLORS.accent,
  size = 20,
  boxSize = 42,
}: GoalIconProps) {
  const renderIcon = () => {
    switch (name) {
      case 'rocket':
        return <Rocket size={size} color={color} />;
      case 'shield':
        return <Shield size={size} color={color} />;
      case 'car':
        return <Car size={size} color={color} />;
      case 'home':
        return <Home size={size} color={color} />;
      case 'plane':
        return <Plane size={size} color={color} />;
      case 'laptop':
        return <Laptop size={size} color={color} />;
      case 'sparkles':
        return <Sparkles size={size} color={color} />;
      default:
        return <PiggyBank size={size} color={color} />;
    }
  };

  return (
    <View
      style={[
        styles.box,
        {
          width: boxSize,
          height: boxSize,
          backgroundColor: `${color}1A`,
          borderColor: `${color}40`,
        },
      ]}
    >
      {renderIcon()}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
