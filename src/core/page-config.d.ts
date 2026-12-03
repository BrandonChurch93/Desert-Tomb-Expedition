// The module the build makes (vite.config.ts, pageConfig): the picked copy of config/showcase.json.
declare module 'virtual:dte-page-config' {
  const picked: Record<string, any>;
  export default picked;
}
