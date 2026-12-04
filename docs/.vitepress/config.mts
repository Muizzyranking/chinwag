import { defineConfig } from 'vitepress';

const repository = 'https://github.com/muizzyranking/chinwag';

export default defineConfig({
  title: 'Chinwag',
  description: 'Turn web apps like WhatsApp, Telegram, Discord and Slack into Linux desktop apps.',
  base: '/chinwag/',
  cleanUrls: true,
  lastUpdated: true,
  srcExclude: [],
  head: [
    ['link', { rel: 'icon', href: '/chinwag/logo.png' }],
    ['meta', { name: 'theme-color', content: '#18181b' }],
    ['meta', { property: 'og:title', content: 'Chinwag' }],
    [
      'meta',
      {
        property: 'og:description',
        content: 'Your web apps, as real Linux desktop apps.',
      },
    ],
  ],
  themeConfig: {
    logo: '/logo.png',
    nav: [
      {
        text: 'Guide',
        link: '/getting-started',
        activeMatch: '/(getting-started|apps|links|settings|startup|shortcuts|tips)',
      },
      { text: 'Install', link: '/install' },
      {
        text: 'Help',
        link: '/troubleshooting',
        activeMatch: '/(troubleshooting|desktop)',
      },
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
    footer: {
      message: 'MIT licensed. Not affiliated with the services it opens.',
    },
  },
});
