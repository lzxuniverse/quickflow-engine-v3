import type { WebpackOverrideFn } from '@remotion/bundler';
// Preserve NodeNext .js imports for emitted packages while resolving Studio's TS source.
export const foundationWebpack: WebpackOverrideFn = (config) => ({
  ...config,
  resolve: {
    ...config.resolve,
    extensionAlias: { ...config.resolve?.extensionAlias, '.js': ['.ts', '.tsx', '.js'] },
  },
});
