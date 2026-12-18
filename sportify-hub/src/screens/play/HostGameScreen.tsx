import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { createGameInDB, getVenuesFromDB } from '../../services/firebaseService';
import { colors } from '../../theme/colors';
import { friendlyDate, isPast, nextSevenDays } from '../../utils/dates';

const DEFAULT_PLAYERS: Record<string, number> = { Football: 10, Cricket: 12, Badminton: 4, Basketball: 10, Tennis: 4 };
const SPORTS = Object.keys(DEFAULT_PLAYERS);
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const TIMES = ['06:00', '07:00', '08:00', '09:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];

export default function HostGameScreen({ navigation }: any) {
  const { user } = useAuth();
  const [dates] = useState(nextSevenDays);
  const [venues, setVenues] = useState<any[]>([]);
  const [loadingVenues, setLoadingVenues] = useState(true);
  const [sport, setSport] = useState(SPORTS[0]);
  const [level, setLevel] = useState(LEVELS[0]);
  const [venueId, setVenueId] = useState('');
  const [date, setDate] = useState(dates[0].iso);
  const [time, setTime] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(DEFAULT_PLAYERS[SPORTS[0]]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getVenuesFromDB()
      .then(setVenues)
      .catch(() => setError('Could not load venues. Check your internet connection and reopen this page.'))
      .finally(() => setLoadingVenues(false));
  }, []);

  const matchingVenues = venues.filter(v => v.sports.includes(sport));

  const chooseSport = (next: string) => {
    setSport(next);
    setMaxPlayers(DEFAULT_PLAYERS[next]);
    setVenueId('');
  };

  const handleCreate = async () => {
    if (!venueId) return setError('Please choose a venue.');
    if (!time || isPast(date, time)) return setError('Please choose a start time.');
    setError('');
    setSaving(true);
    try {
      await createGameInDB({ hostId: user!.uid, sport, skillLevel: level, venueId, date, time, maxPlayers });
      navigation.goBack();
    } catch (e: any) {
      setError(e.message || 'Could not create the match. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const chip = (key: string, label: string, active: boolean, onPress: () => void, disabled = false) => (
    <TouchableOpacity
      key={key}
      onPress={onPress}
      disabled={disabled}
      style={[styles.chip, active && styles.chipActive, disabled && styles.chipDisabled]}
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Host a Match</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.label}>Sport</Text>
        <View style={styles.row}>{SPORTS.map(s => chip(s, s, sport === s, () => chooseSport(s)))}</View>

        <Text style={styles.label}>Level</Text>
        <View style={styles.row}>{LEVELS.map(l => chip(l, l, level === l, () => setLevel(l)))}</View>

        <Text style={styles.label}>Venue</Text>
        {loadingVenues ? (
          <ActivityIndicator color={colors.secondary} />
        ) : matchingVenues.length ? (
          <View style={styles.row}>
            {matchingVenues.map(v => chip(v.id, v.name, venueId === v.id, () => setVenueId(v.id)))}
          </View>
        ) : (
          <Text style={styles.hint}>No {sport} venues yet. Try another sport.</Text>
        )}

        <Text style={styles.label}>Date</Text>
        <View style={styles.row}>
          {dates.map(d => chip(d.iso, friendlyDate(d.iso), date === d.iso, () => { setDate(d.iso); setTime(''); }))}
        </View>

        <Text style={styles.label}>Start time</Text>
        <View style={styles.row}>
          {TIMES.map(t => chip(t, t, time === t, () => setTime(t), isPast(date, t)))}
        </View>

        <Text style={styles.label}>Total players, including you</Text>
        <View style={styles.stepper}>
          <TouchableOpacity style={styles.stepBtn} onPress={() => setMaxPlayers(n => Math.max(2, n - 1))} accessibilityLabel="Fewer players">
            <Ionicons name="remove" size={20} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.stepValue}>{maxPlayers}</Text>
          <TouchableOpacity style={styles.stepBtn} onPress={() => setMaxPlayers(n => Math.min(30, n + 1))} accessibilityLabel="More players">
            <Ionicons name="add" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        <Text style={styles.hint}>Hosting a match does not book the venue. Book the slot separately from Explore.</Text>
        {error !== '' && <Text style={styles.error}>{error}</Text>}
        <TouchableOpacity style={styles.createBtn} onPress={handleCreate} disabled={saving} accessibilityRole="button">
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.createText}>Create Match</Text>}
        </TouchableOpacity>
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
  label: { color: colors.text, fontSize: 15, fontWeight: '700', marginBottom: 10, marginTop: 18 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipDisabled: { opacity: 0.35 },
  chipText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  chipTextActive: { color: '#fff', fontWeight: '800' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  stepBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  stepValue: { color: colors.text, fontSize: 22, fontWeight: '800', minWidth: 32, textAlign: 'center' },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 18 },
  error: { color: colors.warning, fontSize: 14, marginTop: 14 },
  createBtn: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 20 },
  createText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
