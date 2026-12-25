import type { StorySource } from "@/data/preset-stories";

export const camopedia = (page: string, label = page.replaceAll("_", " ")): StorySource => ({
  label: `Camopedia: ${label}`,
  url: `https://camopedia.org/index.php/${page}`,
});
export const wikipedia = (page: string): StorySource => ({
  label: `Wikipedia: ${page.replaceAll("_", " ")}`,
  url: `https://en.wikipedia.org/wiki/${page}`,
});
