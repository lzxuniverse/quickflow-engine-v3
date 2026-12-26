export type PreviewMode = 'master' | 'phone390';
export function resolvePreviewMode(requested: PreviewMode, environment: { isStudio: boolean; isRendering: boolean }): PreviewMode {
  return environment.isStudio && !environment.isRendering ? requested : 'master';
}
