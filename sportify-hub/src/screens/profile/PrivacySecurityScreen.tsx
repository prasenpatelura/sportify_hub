import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Linking, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { Alert } from '../../utils/alert';
import GlassCard from '../../components/ui/GlassCard';
import { useAuth } from '../../context/AuthContext';
import { apiChangePassword } from '../../services/backendApi';

export default function PrivacySecurityScreen({ navigation }: any) {
  const { user, deleteAccount } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleDelete = () => {
    if (!deletePassword) {
      Alert.alert('Password needed', 'Enter your password to delete your account.');
      return;
    }
    Alert.alert('Delete your account?', 'This permanently removes your account, bookings and hosted matches. It cannot be undone.', [
      { text: 'Keep Account', style: 'cancel' },
      {
        text: 'Delete Forever',
        style: 'destructive',
        onPress: async () => {
          setDeleting(true);
          try {
            await deleteAccount(deletePassword);
          } catch (e: any) {
            Alert.alert('Could Not Delete Account', e.message || 'Please try again.');
            setDeleting(false);
          }
        },
      },
    ]);
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Missing fields', 'Enter your current and new password.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Password too short', 'New password must be at least 6 characters.');
      return;
    }
    setSaving(true);
    try {
      await apiChangePassword(user?.uid || '', currentPassword, newPassword);
      Alert.alert('Password Updated', 'Your password has been changed.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (e: any) {
      Alert.alert('Could Not Change Password', e.message || 'Please check your current password and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Privacy & Security</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>CHANGE PASSWORD</Text>
        <GlassCard style={styles.card}>
          <TextInput
            style={styles.input}
            value={currentPassword}
            onChangeText={setCurrentPassword}
            placeholder="Current password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
          />
          <TextInput
            style={[styles.input, { marginTop: 12 }]}
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="New password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
          />
          <TouchableOpacity style={styles.saveBtn} onPress={handleChangePassword} disabled={saving} activeOpacity={0.85}>
            <Text style={styles.saveBtnText}>{saving ? 'Updating...' : 'Update Password'}</Text>
          </TouchableOpacity>
        </GlassCard>

        <Text style={styles.sectionTitle}>PRIVACY</Text>
        <GlassCard style={styles.card}>
          <TouchableOpacity style={styles.row} onPress={() => navigation.navigate('PrivacyPolicy')}>
            <Text style={[styles.rowLabel, { flex: 1 }]}>Privacy Policy</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </TouchableOpacity>
          {Platform.OS !== 'web' && (
            <TouchableOpacity style={[styles.row, { marginTop: 18 }]} onPress={() => Linking.openSettings()}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>Location Access</Text>
                <Text style={styles.rowDesc}>Change it in your phone settings</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </GlassCard>

        <Text style={styles.sectionTitle}>DELETE ACCOUNT</Text>
        <GlassCard style={styles.card}>
          <Text style={[styles.rowDesc, { marginBottom: 12 }]}>
            Permanently removes your account, bookings and the matches you host.
          </Text>
          <TextInput
            style={styles.input}
            value={deletePassword}
            onChangeText={setDeletePassword}
            placeholder="Enter your password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
          />
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.error }]} onPress={handleDelete} disabled={deleting} activeOpacity={0.85}>
            <Text style={[styles.saveBtnText, { color: '#fff' }]}>{deleting ? 'Deleting...' : 'Delete Account'}</Text>
          </TouchableOpacity>
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  scroll: { paddingHorizontal: 20, paddingBottom: 60 },
  sectionTitle: { fontSize: 11, fontWeight: '900', color: colors.textMuted, letterSpacing: 1.2, marginBottom: 10, marginTop: 4 },
  card: { padding: 18, marginBottom: 28 },
  input: { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 14, paddingVertical: 12, color: colors.text, fontSize: 15 },
  saveBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 16 },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLabel: { color: colors.text, fontSize: 14, fontWeight: '700' },
  rowDesc: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
});
