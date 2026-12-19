// Barve in mere, prenesene iz web vmesnika (web/tailwind.config.js).
export const colors = {
  ink: "#102A43",
  mist: "#DCEBFA",
  accent: "#2563EB",
  accent700: "#1D4ED8",
  white: "#FFFFFF",
  alpine: {
    50: "#f2f6f7",
    100: "#dce7ea",
    200: "#b9cfd6",
    300: "#8fb0bb",
    400: "#5f8a98",
    500: "#426b7a",
    600: "#335563",
    700: "#2a4551",
    800: "#243a43",
    900: "#1b2b32",
  },
  red50: "#FEF2F2",
  red100: "#FEE2E2",
  red200: "#FECACA",
  red400: "#F87171",
  red500: "#EF4444",
  red600: "#DC2626",
  red700: "#B91C1C",
  red800: "#991B1B",
  amber50: "#FFFBEB",
  amber700: "#B45309",
  green50: "#F0FDF4",
  green700: "#15803D",
  slate500: "#64748B",
  inkAlpha: (a: number) => `rgba(16, 42, 67, ${a})`,
  whiteAlpha: (a: number) => `rgba(255, 255, 255, ${a})`,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
};

export const shadow = {
  glass: {
    shadowColor: "#102A43",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 6,
  },
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
};
