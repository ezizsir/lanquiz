export const defaultThemeGradient =
  "bg-radial-[at_50%_75%] from-blue-200 via-violet-300 to-fuchsia-500 to-90%";

/** @param {{ Content: { base64: string, imageId: string }[], theme: { id: string } | null | undefined }} props */
export function themeStyle({ Content, theme }) {
  const content = Content.find(({ imageId }) => imageId == theme?.id);
  return content
    ? {
        backgroundImage: `url(data:image/png;base64,${content.base64})`
      }
    : undefined;
}
