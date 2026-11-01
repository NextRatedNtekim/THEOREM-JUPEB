import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text } from 'react-native';

/**
 * Full-screen view of a question diagram.
 *
 * Deliberately NOT a React Native <Modal>: on Android a Modal is a separate
 * window, and the app-wide screenshot block (FLAG_SECURE) protects only the
 * main window — a diagram opened in a Modal could be captured. This overlay
 * is drawn inside the main window, so it is protected like everything else.
 */
type ImageZoomValue = { show: (uri: string) => void; hide: () => void };
const ImageZoomContext = createContext<ImageZoomValue | null>(null);

export function ImageZoomProvider({ children }: { children: React.ReactNode }) {
  const [uri, setUri] = useState<string | null>(null);
  const show = useCallback((u: string) => setUri(u), []);
  const hide = useCallback(() => setUri(null), []);
  const value = useMemo(() => ({ show, hide }), [show, hide]);

  return (
    <ImageZoomContext.Provider value={value}>
      {children}
      {uri && (
        <Pressable style={styles.overlay} onPress={hide} accessibilityLabel="Close enlarged image">
          <Image source={{ uri }} style={styles.image} resizeMode="contain" />
          <Text style={styles.hint}>Tap anywhere to close</Text>
        </Pressable>
      )}
    </ImageZoomContext.Provider>
  );
}

export function useImageZoom() {
  const ctx = useContext(ImageZoomContext);
  if (!ctx) throw new Error('useImageZoom must be used within ImageZoomProvider');
  return ctx;
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 1000, elevation: 1000, backgroundColor: 'rgba(0,0,0,0.94)', alignItems: 'center', justifyContent: 'center', padding: 12 },
  image: { width: '100%', height: '85%' },
  hint: { color: '#fff', opacity: 0.7, fontSize: 12, marginTop: 10 },
});
