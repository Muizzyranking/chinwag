/** The apps Chinwag knows about. To add one, add an entry here. */
export interface CatalogApp {
  type: string;
  name: string;
  url: string;
  /** Pages on these hosts stay inside the app. "*.example.com" matches subdomains. */
  hosts: readonly string[];
  /** Link schemes the app can open, such as "tg" for tg:// links. */
  schemes: readonly string[];
  /** Where to look for the service's own icon: pages or image files, best first. */
  icons: readonly string[];
  /** Background colour of the letter icon shown until the site's icon arrives. */
  colour: string;
}

export const CATALOG: readonly CatalogApp[] = [
  {
    type: 'whatsapp',
    name: 'WhatsApp',
    url: 'https://web.whatsapp.com/',
    hosts: ['web.whatsapp.com'],
    colour: '#52525b',
    schemes: ['whatsapp'],
    icons: ['https://web.whatsapp.com/', 'https://www.whatsapp.com/'],
  },
  {
    type: 'telegram',
    name: 'Telegram',
    url: 'https://web.telegram.org/a/',
    hosts: ['web.telegram.org'],
    colour: '#52525b',
    schemes: ['tg'],
    icons: ['https://web.telegram.org/a/', 'https://telegram.org/'],
  },
  {
    type: 'discord',
    name: 'Discord',
    url: 'https://discord.com/app',
    hosts: ['discord.com'],
    colour: '#52525b',
    schemes: ['discord'],
    icons: ['https://discord.com/', 'https://discord.com/app'],
  },
  {
    type: 'slack',
    name: 'Slack',
    url: 'https://app.slack.com/client',
    hosts: ['slack.com', '*.slack.com'],
    colour: '#52525b',
    schemes: ['slack'],
    icons: ['https://slack.com/'],
  },
  {
    type: 'teams',
    name: 'Microsoft Teams',
    url: 'https://teams.microsoft.com/',
    colour: '#52525b',
    schemes: ['msteams'],
    icons: ['https://teams.microsoft.com/favicon.ico', 'https://teams.live.com/favicon.ico', 'https://teams.microsoft.com/'],
    hosts: [
      'teams.microsoft.com',
      '*.teams.microsoft.com',
      'teams.cloud.microsoft',
      'teams.live.com',
      'login.microsoftonline.com',
      'login.microsoft.com',
      'login.live.com',
    ],
  },
  {
    type: 'linkedin',
    name: 'LinkedIn',
    url: 'https://www.linkedin.com/',
    hosts: ['linkedin.com', 'www.linkedin.com'],
    colour: '#52525b',
    schemes: [],
    icons: ['https://www.linkedin.com/', 'https://www.linkedin.com/favicon.ico'],
  },
  {
    type: 'x',
    name: 'X',
    url: 'https://x.com/',
    hosts: ['x.com', 'twitter.com'],
    colour: '#52525b',
    schemes: ['twitter'],
    icons: ['https://x.com/', 'https://x.com/favicon.ico'],
  },
];

/** Sign-in providers: pages may visit them, but they get no permissions. */
export const SIGN_IN_HOSTS: readonly string[] = ['accounts.google.com', 'appleid.apple.com'];

/** The type of apps people add themselves. */
export const CUSTOM = 'custom';

export const catalogApp = (type: string): CatalogApp | undefined => CATALOG.find((a) => a.type === type);
