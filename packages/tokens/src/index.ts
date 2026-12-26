export interface BrandTheme {
  background: string;
  panel: string;
  panelTop: string;
  text: string;
  muted: string;
  accent: string;
  request: string;
  success: string;
  border: string;
  fontFamily: string;
}
export const neutralTheme: Readonly<BrandTheme> = Object.freeze({
  background: '#091322', panel: '#142237', panelTop: '#23344c',
  text: '#f3f6ff', muted: '#a7b9d2', accent: '#a78bfa',
  request: '#39d9f3', success: '#6df1b7', border: '#476180',
  fontFamily: 'Arial, Helvetica, sans-serif',
});
export const uiMetrics = Object.freeze({
  width: 1000, height: 650, chromeHeight: 100,
  bodyFont: 64, titleFont: 48, rowFont: 64,
  captionFont: 70, headlineFont: 74,
});
