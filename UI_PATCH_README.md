# THEOREM UI patch — phase 1

17 files (14 changed, 3 new), relative to the project root. Copy them over your project, keeping the same paths.
Built against my last delivered zip (stage 9). If you changed any of these files locally, MERGE instead of overwriting:
- components/ui/SocialButton.tsx  — you fixed the button height; this version sets height 52 explicitly and replaces the "G" with the official logo.
- anything else in the list you have edited.

No new npm packages (react-native-svg and expo-linear-gradient were already installed). Needs no CMS change.
After copying: run `npx tsc --noEmit`, restart Metro with `npx expo start -c`. No native rebuild is needed for these changes.
