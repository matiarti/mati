try {
  const theme = localStorage.getItem('theme');
  if (theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');

  const locale = localStorage.getItem('locale') || 'en';
  document.documentElement.setAttribute('data-lang', locale);
  document.documentElement.lang = locale === 'pt' ? 'pt-BR' : 'en';
} catch (e) { /* storage unavailable */ }