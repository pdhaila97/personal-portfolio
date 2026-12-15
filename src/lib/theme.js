const KEY = 'psd-theme';

export const getPreferredTheme = () => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch (e) {
    /* private mode */
  }
  return 'dark';
};

export const applyTheme = theme => {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#f6f5fb' : '#06070d');
};

export const saveTheme = theme => {
  try {
    localStorage.setItem(KEY, theme);
  } catch (e) {
    /* ignore */
  }
};
