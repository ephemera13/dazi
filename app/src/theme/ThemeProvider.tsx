import {
  createContext,
  type PropsWithChildren,
  useContext,
  useMemo,
} from "react";
import { useColorScheme } from "react-native";

import {
  darkColors,
  darkShadows,
  lightColors,
  shadows,
  type ColorTokens,
  type ShadowTokens,
} from "@/theme/tokens";

type ThemeContextValue = {
  colors: ColorTokens;
  shadows: ShadowTokens;
  isDark: boolean;
};

const ThemeContext = createContext<ThemeContextValue>({
  colors: lightColors,
  shadows,
  isDark: false,
});

export function ThemeProvider({ children }: PropsWithChildren) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  const value = useMemo(
    () => ({
      colors: isDark ? darkColors : lightColors,
      shadows: isDark ? darkShadows : shadows,
      isDark,
    }),
    [isDark],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
