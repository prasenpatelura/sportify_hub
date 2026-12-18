import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SUPPORT_EMAIL } from '../../config/appInfo';
import { colors } from '../../theme/colors';

// Keep this in step with what the app really does, and have it reviewed before launch.
const SECTIONS = [
  ['What we store', 'Your name, username, optional photo link, a scrambled (hashed) password, your bookings, and the matches you host or join.'],
  ['Your location', 'If you allow it, your position is used to find nearby venues, gaming zones and matches. It is sent to our server and to a map search service: Photon (run by Komoot, using OpenStreetMap data) or Google Places. We do not save it to your profile. You can refuse and choose an area by name instead.'],
  ['What others can see', 'Other players can see your name and photo, and that you are in a match. They cannot see your bookings or location.'],
  ['Services we use', 'Our server runs on Vercel and data is stored in Google Firebase. Photos may load from other websites, and opening directions takes you to Google Maps.'],
  ['Venues found on the map', 'We do not pass your booking requests on to venues that are not registered with us. You need to contact them yourself.'],
  ['Deleting your data', 'Go to Profile, Privacy & Security, Delete Account. This permanently removes your account, your bookings and the matches you host.'],
];

export default function PrivacyPolicyScreen({ navigation }: any) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Privacy Policy</Text>
        <View style={{ width: 36 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {SECTIONS.map(([heading, body]) => (
          <View key={heading} style={styles.section}>
            <Text style={styles.heading}>{heading}</Text>
            <Text style={styles.body}>{body}</Text>
          </View>
        ))}
        {SUPPORT_EMAIL !== '' && <Text style={styles.body}>Questions? Email {SUPPORT_EMAIL}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  backBtn: { padding: 6 },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  content: { padding: 20, paddingBottom: 60 },
  section: { marginBottom: 22 },
  heading: { color: colors.text, fontSize: 16, fontWeight: '800', marginBottom: 6 },
  body: { color: colors.textMuted, fontSize: 14, lineHeight: 21 },
});
