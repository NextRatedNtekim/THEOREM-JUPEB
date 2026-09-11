import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, ActivityIndicator, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'lucide-react-native';
import { GlassColors } from '../../constants/glass-colors';
import { supabase, AVATAR_BUCKET } from '../../lib/supabase';
import { useAuth } from '../../store/AuthContext';

type Props = {
  avatarUrl: string | null;
  initials: string;
  size?: number;
  onUploaded: (path: string) => Promise<void>;
};

/**
 * Private-bucket avatars need a signed URL to actually load — a bare
 * public URL would 403 since the bucket isn't public (see
 * supabase/migrations/0001_init.sql). This resolves whatever's stored
 * in `avatar_url` (a storage path) into a short-lived signed URL.
 */
function useSignedAvatarUrl(path: string | null) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    if (!path) {
      setSignedUrl(null);
      return;
    }
    supabase.storage
      .from(AVATAR_BUCKET)
      .createSignedUrl(path, 60 * 60) // 1 hour — plenty for a single screen visit
      .then(({ data }) => {
        if (!cancelled) setSignedUrl(data?.signedUrl ?? null);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  return signedUrl;
}

export function Avatar({ avatarUrl, initials, size = 50, onUploaded }: Props) {
  const { user } = useAuth();
  const signedUrl = useSignedAvatarUrl(avatarUrl);
  const [uploading, setUploading] = useState(false);

  const handlePick = async () => {
    if (uploading || !user) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo library access to change your profile picture.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;

    setUploading(true);
    try {
      const asset = result.assets[0];
      const extension = asset.uri.split('.').pop()?.toLowerCase() ?? 'jpg';
      const contentType = extension === 'png' ? 'image/png' : 'image/jpeg';
      // Convention from the storage RLS policy: "<user_id>/<filename>"
      // proves ownership from the path alone.
      const path = `${user.id}/avatar-${Date.now()}.${extension}`;

      const response = await fetch(asset.uri);
      const arrayBuffer = await response.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(path, arrayBuffer, { contentType, upsert: true });
      if (uploadError) throw uploadError;

      await onUploaded(path);
    } catch (err) {
      Alert.alert('Upload failed', 'Could not update your profile picture. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Pressable onPress={handlePick} style={[styles.wrap, { width: size, height: size, borderRadius: size * 0.32 }]}>
      {signedUrl ? (
        <Image source={{ uri: signedUrl }} style={[styles.image, { borderRadius: size * 0.32 }]} />
      ) : (
        <Text style={[styles.label, { fontSize: size * 0.38 }]}>{initials}</Text>
      )}
      <View style={styles.cameraBadge}>
        {uploading ? <ActivityIndicator size="small" color="#fff" /> : <Camera size={11} color="#fff" strokeWidth={2.5} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: GlassColors.lime, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  image: { width: '100%', height: '100%' },
  label: { fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  cameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: GlassColors.forest1,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
