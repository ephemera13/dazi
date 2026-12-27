import { Platform, type TextStyle, type ViewStyle } from "react-native";

export type ColorTokens = {
  brand: string;
  brandStrong: string;
  onBrand: string;
  brandSoft: string;
  lime: string;
  limeInk: string;
  peach: string;
  sky: string;
  background: string;
  surface: string;
  surfaceSoft: string;
  border: string;
  nav: string;
  text: string;
  textMuted: string;
  textMuted2: string;
  recovery: string;
  moderate: string;
  high: string;
  success: string;
  privacy: string;
  warning: string;
  danger: string;
  disabledBackground: string;
  disabledText: string;
};

const sharedColors = {
  brand: "#239F83",
  brandStrong: "#177D69",
  onBrand: "#FFFFFF",
  brandSoft: "#DFF3EB",
  lime: "#DFF264",
  limeInk: "#294217",
  peach: "#F3A075",
  sky: "#71B8D8",
  recovery: "#5F958A",
  moderate: "#B88F52",
  high: "#C57A70",
  success: "#5A927B",
  privacy: "#6F879B",
  warning: "#B78042",
  danger: "#B65F5F",
} as const;

export const lightColors: ColorTokens = {
  ...sharedColors,
  background: "#EAF5F0",
  surface: "#F9FCFA",
  surfaceSoft: "#DFF0E9",
  border: "#C9DDD6",
  nav: "#F9FCFA",
  text: "#153C34",
  textMuted: "#607B73",
  textMuted2: "#7C958D",
  disabledBackground: "#D8E5E0",
  disabledText: "#8DA39C",
};

export const darkColors: ColorTokens = {
  ...sharedColors,
  background: "#0C1C17",
  surface: "#163027",
  surfaceSoft: "#1D3A30",
  border: "#2A4B3F",
  nav: "#13271F",
  text: "#ECF8F3",
  textMuted: "#A3BDB4",
  textMuted2: "#7F9A91",
  disabledBackground: "#294139",
  disabledText: "#6F8980",
};

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
  page: 24,
  section: 24,
  card: 24,
  bottomSafeArea: 34,
} as const;

export const radii = {
  card: 32,
  cardInner: 24,
  pill: 999,
  input: 20,
  sheet: 32,
  icon: 18,
} as const;

export const iconSizes = {
  small: 16,
  list: 20,
  primary: 24,
  empty: 32,
} as const;

export const fontFamilies = {
  primary: Platform.select({
    ios: "MiSans",
    android: "MiSans",
    default: "Noto Sans SC",
  }),
  fallback: ["Noto Sans SC", "Microsoft YaHei", "Inter"],
} as const;

export const typography = {
  display: {
    fontFamily: fontFamilies.primary,
    fontSize: 31,
    lineHeight: 36,
    fontWeight: "700",
    fontVariationSettings: { wght: 760 },
  },
  title: {
    fontFamily: fontFamilies.primary,
    fontSize: 18,
    lineHeight: 25,
    fontWeight: "700",
    fontVariationSettings: { wght: 760 },
  },
  section: {
    fontFamily: fontFamilies.primary,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
    fontVariationSettings: { wght: 760 },
  },
  body: {
    fontFamily: fontFamilies.primary,
    fontSize: 12.5,
    lineHeight: 21,
    fontWeight: "400",
  },
  bodySmall: {
    fontFamily: fontFamilies.primary,
    fontSize: 11.5,
    lineHeight: 18,
    fontWeight: "400",
  },
  caption: {
    fontFamily: fontFamilies.primary,
    fontSize: 10.5,
    lineHeight: 15.5,
    fontWeight: "400",
  },
  label: {
    fontFamily: fontFamilies.primary,
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: "600",
    fontVariationSettings: { wght: 650 },
  },
  button: {
    fontFamily: fontFamilies.primary,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
    fontVariationSettings: { wght: 740 },
  },
  nav: {
    fontFamily: fontFamilies.primary,
    fontSize: 9.5,
    lineHeight: 12,
    fontWeight: "600",
    fontVariationSettings: { wght: 650 },
  },
} satisfies Record<string, TextStyle>;

export type ShadowTokens = Record<
  "button" | "card" | "stateCard" | "sheet",
  ViewStyle
>;

export const shadows: ShadowTokens = {
  button: {
    shadowColor: "#239F83",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  card: {
    shadowColor: "#143C32",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  stateCard: {
    shadowColor: "#143C32",
    shadowOpacity: 0.1,
    shadowRadius: 17,
    shadowOffset: { width: 0, height: 14 },
    elevation: 5,
  },
  sheet: {
    shadowColor: "#143C32",
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 20 },
    elevation: 12,
  },
};

export const darkShadows: ShadowTokens = {
  button: {
    ...shadows.button,
    shadowColor: "#000000",
  },
  card: {
    ...shadows.card,
    shadowColor: "#000000",
  },
  stateCard: {
    ...shadows.stateCard,
    shadowColor: "#000000",
  },
  sheet: {
    ...shadows.sheet,
    shadowColor: "#000000",
  },
};

export const motion = {
  pressInMs: 80,
  pressOutMs: 160,
  toastShortMs: 2800,
  toastReadableMs: 4000,
  toastMaxReadableMs: 4000,
  loadingExplainAfterMs: 2000,
} as const;
