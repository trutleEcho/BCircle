import React from 'react';
import { Text, TextStyle } from 'react-native';
// Lightweight wrapper. We'll swap to @expo/vector-icons Feather at runtime, but fall back to emoji if unavailable.

type Props = {
  name: 'home' | 'users' | 'activity' | 'settings' | 'plus' | 'edit' | 'trash' | 'calendar' | 'trophy' | 'money' | 'chevron-left' | 'bar-chart-2';
  color?: string;
  size?: number;
  style?: TextStyle;
};

// Minimal emoji fallback map
const fallback: Record<Props['name'], string> = {
  home: '🏠',
  users: '👥',
  activity: '📊',
  settings: '⚙️',
  plus: '➕',
  edit: '✏️',
  trash: '🗑️',
  calendar: '📅',
  trophy: '🏆',
  money: '💵',
  'chevron-left': '←',
  'bar-chart-2': '📈',
};

export default function Icon({ name, color = '#111', size = 18, style }: Props) {
  return <Text style={[{ color, fontSize: size }, style]}>{fallback[name]}</Text>;
}


