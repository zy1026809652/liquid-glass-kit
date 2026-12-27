declare function liquidGlassTailwindPlugin(api: {
  addComponents(components: Record<string, Record<string, string>>): void;
  addUtilities?(utilities: Record<string, Record<string, string>>): void;
}): void;
export default liquidGlassTailwindPlugin;
