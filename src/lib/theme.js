export const defaultThemeGradient =
  "bg-radial-[at_50%_75%] from-blue-200 via-violet-300 to-fuchsia-500 to-90%";

/** @param {{ theme: { storageId: string } | null | undefined }} props */
export function themeStyle({ theme }) {
  return theme
    ? {
        backgroundImage: `url(/storage/${encodeURIComponent(theme.storageId)})`
      }
    : undefined;
}
