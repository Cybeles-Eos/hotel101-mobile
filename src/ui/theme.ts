export const C = {
  primary: '#0F6A58',
  teal: '#36B39C',
  forest: '#0C5C3B',
  nav: '#0F1F2D',
  bg: '#F5F7FA',
  dashboard: '#F4F3F3',
  white: '#FFFFFF',
  mint: '#E7F4F0',
  border: '#E5E9F0',
  ink: '#1E2A32',
  body: '#3A4A55',
  muted: '#6B7A85',
  blue: '#2E89FF',
  warning: '#E9B200',
  danger: '#E6534B',
};
export const shadow = { boxShadow: '0 3px 15px rgba(15, 31, 45, 0.045)' };
export const Fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};
export const SIDEBAR_WIDTH = 228;
export const contentWidth = (width: number) =>
  width - (width >= 1024 ? SIDEBAR_WIDTH : 0);
