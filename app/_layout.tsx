// import {
//   Manrope_400Regular,
//   Manrope_500Medium,
//   Manrope_600SemiBold,
//   Manrope_700Bold,
//   Manrope_800ExtraBold,
//   useFonts,
// } from '@expo-google-fonts/manrope';
// import { Stack } from 'expo-router';
// import * as SplashScreen from 'expo-splash-screen';
// import { StatusBar } from 'expo-status-bar';
// import React from 'react';
// import { StyleSheet, View } from 'react-native';
// import { SafeAreaProvider } from 'react-native-safe-area-context';
// import { AppProviders } from '../store/AppProviders';
// SplashScreen.preventAutoHideAsync();
// export default function RootLayout() {
//   const [fontsLoaded] = useFonts({
//     Manrope_400Regular,
//     Manrope_500Medium,
//     Manrope_600SemiBold,
//     Manrope_700Bold,
//     Manrope_800ExtraBold,
//   });

//   // if (!fontsLoaded) {
//   //   return (
//   //     <View style={styles.loading}>
//   //       <TheoremSplashScreen />
//   //     </View>
//   //   );
//   // }
// const onLayoutReady = React.useCallback(async () => {
//     if (fontsLoaded) {
//       await SplashScreen.hideAsync(); // reveal JS content only once fonts are ready
//     }
//   }, [fontsLoaded]);

//   if (!fontsLoaded) {
//     return <View style={styles.loading} />; // keep this empty — native splash is still covering it
//   }
//   return (
//     <SafeAreaProvider onLayout={onLayoutReady}>
//       <AppProviders>
//         <StatusBar style="dark" />
//         <Stack screenOptions={{ headerShown: false }}>
//           {/* <Stack.Screen name="index" /> */}
//           <Stack.Screen name="index" />
//           <Stack.Screen name="onboarding" />
//           <Stack.Screen name="(auth)" />
//           <Stack.Screen name="combination" />
//           <Stack.Screen name="(tabs)" />
//         </Stack>
//       </AppProviders>
//     </SafeAreaProvider>
//   );
// }

// const styles = StyleSheet.create({
//   loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAFAFA' },
// });


import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/manrope';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen'; // NEW
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TheoremSplashScreen } from '../components/ui/TheoremSplashScreen';
import { AppProviders } from '../store/AppProviders';

SplashScreen.preventAutoHideAsync(); // NEW — module scope, runs once on import, before the component

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  // NEW — hides native splash the instant fonts are ready
  const onLayoutReady = React.useCallback(async () => {
    if (fontsLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <TheoremSplashScreen />
      </View>
    );
  }

  return (
    <SafeAreaProvider onLayout={onLayoutReady}> {/* NEW prop */}
      <AppProviders>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="combination" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </AppProviders>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAFAFA' },
});