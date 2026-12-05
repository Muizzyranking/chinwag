import { defineConfig } from 'vitepress';

const repository = 'https://github.com/muizzyranking/chinwag';
const site = 'https://muizzyranking.github.io/chinwag';
const summary =
  'Chinwag turns web apps like WhatsApp, Telegram, Discord, Slack, Teams and Zoom into Linux desktop apps, as separate windows or tabs in one window. Open source, works on Wayland and X11, packages for Arch, Fedora and Ubuntu.';

export default defineConfig({
  title: 'Chinwag',
  description: summary,
  sitemap: { hostname: `${site}/` },
  lang: 'en-GB',
  base: '/chinwag/',
  cleanUrls: true,
  lastUpdated: true,
  srcExclude: [],
  head: [
    ['link', { rel: 'icon', href: '/chinwag/logo.png' }],
    ['meta', { name: 'theme-color', content: '#18181b' }],
    [
      'meta',
      {
        name: 'keywords',
        content:
          'linux, desktop app, whatsapp linux, telegram, discord, slack, teams, zoom, electron, wayland, hyprland, web apps, arch, fedora, ubuntu',
      },
    ],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'Chinwag' }],
    ['meta', { property: 'og:image', content: `${site}/og.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { property: 'og:image:alt', content: 'Chinwag: your web apps, as real Linux desktop apps' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: `${site}/og.png` }],
    [
      'script',
      { type: 'application/ld+json' },
      JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Chinwag',
        description: summary,
        applicationCategory: 'CommunicationApplication',
        operatingSystem: 'Linux',
        license: 'https://opensource.org/licenses/MIT',
        url: `${site}/`,
        downloadUrl: `${repository}/releases/latest`,
        codeRepository: repository,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      }),
    ],
  ],
  transformPageData(page) {
    const path = page.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '');
    const url = `${site}/${path}`;
    const title = page.frontmatter.title ?? page.title ?? 'Chinwag';
    const description = page.frontmatter.description ?? summary;
    page.frontmatter.head ??= [];
    page.frontmatter.head.push(
      ['link', { rel: 'canonical', href: url }],
      ['meta', { property: 'og:url', content: url }],
      ['meta', { property: 'og:title', content: path ? `${title} | Chinwag` : 'Chinwag: web apps as Linux desktop apps' }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { name: 'twitter:title', content: path ? `${title} | Chinwag` : 'Chinwag' }],
      ['meta', { name: 'twitter:description', content: description }],
    );
  },
  themeConfig: {
    logo: '/logo.png',
    nav: [
      { text: 'Guide', link: '/getting-started', activeMatch: '/(getting-started|apps|links|settings|startup|shortcuts|tips)' },
      { text: 'Install', link: '/install' },
      { text: 'Help', link: '/troubleshooting', activeMatch: '/(troubleshooting|desktop)' },
    ],
    sidebar: [
      {
        text: 'Start',
        items: [
          { text: 'Why Chinwag', link: '/why' },
          { text: 'Install', link: '/install' },
          { text: 'Getting started', link: '/getting-started' },
        ],
      },
      {
        text: 'Using Chinwag',
        items: [
          { text: 'Apps', link: '/apps' },
          { text: 'Links and schemes', link: '/links' },
          { text: 'Settings', link: '/settings' },
          { text: 'Tray and startup', link: '/startup' },
          { text: 'Shortcuts', link: '/shortcuts' },
          { text: 'Tips', link: '/tips' },
        ],
      },
      {
        text: 'Help',
        items: [
          { text: 'Desktop notes', link: '/desktop' },
          { text: 'Troubleshooting', link: '/troubleshooting' },
        ],
      },
      {
        text: 'Development',
        items: [
          { text: 'Contributing', link: '/contributing' },
          { text: 'How it works', link: '/architecture' },
        ],
      },
    ],
    outline: { level: [2, 3], label: 'On this page' },
    socialLinks: [{ icon: 'github', link: repository }],
    editLink: { pattern: `${repository}/edit/main/docs/:path` },
    search: { provider: 'local' },
    footer: { message: 'MIT licensed. Not affiliated with the services it opens.' },
  },
});
