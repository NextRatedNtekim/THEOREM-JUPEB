# THEOREM — Asset Drop Guide

Drop your exported UI assets into the matching folder below. Filenames matter —
`constants/assets.ts` imports these exact paths, so once a file exists at the
expected path the app will pick it up automatically (no code changes needed).

```
assets/
├── logo/          → brand mark, wordmark, favicon-style icon
├── images/
│   ├── splash/    → splash screen art (from 01_Splash Screen, 02_Splash Screen)
│   ├── onboarding/→ onboarding slide art (from 02_Onboarding, -2, -3)
│   └── auth/      → login / signup / forgot password / OTP art
├── illustrations/ → empty states, success states, error states, CBT results art
├── icons/         → custom SVG/PNG icons not covered by an icon library
├── fonts/         → .ttf / .otf font files
└── lottie/        → .json Lottie animation files (loaders, success ticks, etc.)
```

## Naming convention
Use lowercase, hyphenated names, e.g. `tree-mark.svg`, `onboarding-1.png`,
`forgot-password-art.png`. Match the placeholder names already sitting in each
folder where possible — that's what `constants/assets.ts` expects.

## Formats
- Logo / icons → prefer `.svg` (via `react-native-svg`) or `@2x`/`@3x` PNG set
- Photos / illustrations → `.png` (transparent) or `.webp`
- Fonts → `.ttf` or `.otf`, loaded via `expo-font`
