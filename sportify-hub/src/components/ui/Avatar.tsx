import React from 'react';
import { Image, ImageStyle, StyleProp, Text, View, ViewStyle } from 'react-native';
import { colors } from '../../theme/colors';

// Earlier versions saved this stock photo for everyone who hadn't set a picture.
const OLD_DEFAULT = 'photo-1535713875002-d1d0cf377fde';

export default function Avatar({ uri, name, style }: { uri?: string; name?: string; style: StyleProp<ImageStyle> }) {
  if (uri && !uri.includes(OLD_DEFAULT)) return <Image source={{ uri }} style={style} />;
  return (
    <View style={[style as StyleProp<ViewStyle>, { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ color: colors.secondary, fontSize: 40, fontWeight: '900' }}>
        {(name?.trim()[0] || 'P').toUpperCase()}
      </Text>
    </View>
  );
}
