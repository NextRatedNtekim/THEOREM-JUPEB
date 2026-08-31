/**
 * THEOREM — Central Asset Registry
 * -----------------------------------------------------------------
 * Every image/icon/font the app uses is registered here, in one
 * place, so components never hardcode a require() path.
 *
 * WORKFLOW:
 * 1. Drop the real file into the matching assets/ subfolder
 *    (see assets/README.md for exact filenames + folder map).
 * 2. Uncomment the matching line below.
 * 3. Import from here in components, e.g.:
 *      import { Logo } from '@/constants/assets';
 *      <Image source={Logo.mark} />
 *
 * Until a file exists, keep its line commented — an uncommented
 * require() pointing at a missing file will crash Metro on bundle.
 * -----------------------------------------------------------------
 */

export const Logo = {
  // mark: require('../assets/logo/logo-mark.svg'),
  // full: require('../assets/logo/logo-full.svg'),
  // markWhite: require('../assets/logo/logo-mark-white.svg'),
};

export const SplashAssets = {
  // background: require('../assets/images/splash/splash-background.png'),
  // logo: require('../assets/images/splash/splash-logo.png'),
};

export const OnboardingAssets = {
  // slide1: require('../assets/images/onboarding/onboarding-1.png'),
  // slide2: require('../assets/images/onboarding/onboarding-2.png'),
  // slide3: require('../assets/images/onboarding/onboarding-3.png'),
};

export const AuthAssets = {
  // landing: require('../assets/images/auth/auth-landing-art.png'),
  // login: require('../assets/images/auth/login-art.png'),
  // signup: require('../assets/images/auth/signup-art.png'),
  // forgotPassword: require('../assets/images/auth/forgot-password-art.png'),
  // verifyOtp: require('../assets/images/auth/verify-otp-art.png'),
};

export const Illustrations = {
  // emptyBookmarks: require('../assets/illustrations/empty-bookmarks.png'),
  // emptyDownloads: require('../assets/illustrations/empty-downloads.png'),
  // cbtSubmitConfirm: require('../assets/illustrations/cbt-submit-confirm.png'),
  // resultsPass: require('../assets/illustrations/results-pass.png'),
  // resultsReview: require('../assets/illustrations/results-review.png'),
  // premiumLocked: require('../assets/illustrations/premium-locked.png'),
  // noConnection: require('../assets/illustrations/no-connection.png'),
};

export const Icons = {
  // premiumCrown: require('../assets/icons/premium-crown.svg'),
  // cbtFlag: require('../assets/icons/cbt-flag.svg'),
};

export const Lottie = {
  // splashLoader: require('../assets/lottie/splash-loader.json'),
  // successTick: require('../assets/lottie/success-tick.json'),
};

/**
 * Fonts — register the family name -> file, then load in app/_layout.tsx:
 *
 *   import { useFonts } from 'expo-font';
 *   import { Fonts } from '@/constants/assets';
 *   const [loaded] = useFonts(Fonts);
 */
export const Fonts = {
  // 'Satoshi-Regular': require('../assets/fonts/Satoshi-Regular.otf'),
  // 'Satoshi-Medium': require('../assets/fonts/Satoshi-Medium.otf'),
  // 'Satoshi-Bold': require('../assets/fonts/Satoshi-Bold.otf'),
};
