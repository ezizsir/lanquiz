/**
 * Background style for the decorative quiz theme image. The image sits behind
 * a paper-colored scrim, so text on top stays readable in both themes.
 * @param {{ theme: { storageId: string } | null | undefined }} props
 */
export function themeStyle({ theme }) {
  return theme
    ? {
        backgroundImage: `url(/storage/${encodeURIComponent(theme.storageId)})`
      }
    : undefined;
}
