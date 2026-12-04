<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { withBase } from 'vitepress';
import Shot from './Shot.vue';

const apps = ['WhatsApp', 'Telegram', 'Discord', 'Slack', 'Teams', 'LinkedIn', 'X', 'Any website'];
const features = [
  {
    icon: 'M3 5h18v14H3zM3 9h18M9 5v4',
    title: 'Tabs or separate apps',
    text: 'Keep everything in one window, or give each app its own window and launcher entry. Switch whenever you like and stay signed in.',
  },
  {
    icon: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    title: 'Links find the right app',
    text: 'tg://, discord://, whatsapp:// and web links open in the app you already have. Add link types of your own for any site.',
  },
  {
    icon: 'M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z',
    title: 'The real icons',
    text: 'Each app wears its own icon, fetched from the service on your computer. Nothing from other companies is bundled.',
  },
  {
    icon: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0',
    title: 'Notifications with names',
    text: 'Your own notification daemon shows each message under the app it came from. Click it to jump to the chat.',
  },
  {
    icon: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 7m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M10 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    title: 'Tray and startup, your call',
    text: 'Show a tray icon or not. Keep running when closed or quit. Start quietly at login. Each is a switch.',
  },
  {
    icon: 'M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18',
    title: 'Any desktop',
    text: 'No code for a particular desktop or window manager. GNOME, KDE, Hyprland, sway, i3: if it runs Linux apps, it runs this.',
  },
];
const distro = ref('arch');
const commands: Record<string, string> = {
  arch: 'curl -LO https://github.com/muizzyranking/chinwag/releases/latest/download/chinwag-linux-x64.pacman && sudo pacman -U ./chinwag-linux-x64.pacman',
  fedora:
    'curl -LO https://github.com/muizzyranking/chinwag/releases/latest/download/chinwag-linux-x64.rpm && sudo dnf install ./chinwag-linux-x64.rpm',
  ubuntu:
    'curl -LO https://github.com/muizzyranking/chinwag/releases/latest/download/chinwag-linux-x64.deb && sudo apt install ./chinwag-linux-x64.deb',
};
const copied = ref(false);
async function copy() {
  try {
    await navigator.clipboard.writeText(commands[distro.value]);
    copied.value = true;
    setTimeout(() => (copied.value = false), 1600);
  } catch {
    /* ignore */
  }
}
onMounted(() => {
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) {
          e.target.classList.add('in');
          seen.unobserve(e.target);
        }
    },
    { threshold: 0.12 },
  );
  document.querySelectorAll('.landing .reveal').forEach((n) => seen.observe(n));
});
</script>

<template>
  <div class="landing">
    <section class="hero">
      <img
        class="mark"
        :src="withBase('/logo.png')"
        alt=""
        width="64"
        height="64"
      />
      <p class="eyebrow">Free and open source · for Linux</p>
      <h1>Your web apps, as <span>real desktop apps</span>.</h1>
      <p class="lede">
        WhatsApp, Telegram, Discord, Slack and more. Each with its own sign-in,
        its own icon and its own notifications, as separate apps or tabs in one
        window.
      </p>
      <div class="cta">
        <a class="btn primary" :href="withBase('/install')">Install Chinwag</a>
        <a class="btn" :href="withBase('/getting-started')">Take the tour</a>
      </div>
      <div class="chips">
        <span v-for="a in apps" :key="a">{{ a }}</span>
      </div>
      <div class="hero-shot reveal">
        <Shot
          name="hero"
          themed
          alt="Chinwag with WhatsApp open and the tab bar on the left"
          hint="The tab layout: tab bar on the left with 4 or 5 app icons, one app open. Capture one in light and one in dark: hero-light and hero-dark, about 1600 by 1000."
        />
      </div>
    </section>

    <section class="grid">
      <article v-for="f in features" :key="f.title" class="card reveal">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="f.icon" /></svg>
        <h3>{{ f.title }}</h3>
        <p>{{ f.text }}</p>
      </article>
    </section>

    <section class="split reveal">
      <div>
        <p class="eyebrow">Links</p>
        <h2>Click a link. It opens in the right app.</h2>
        <p>
          Chinwag hands links like <code>tg://resolve?domain=durov</code> or
          <code>https://discord.gg/abc</code> to the app you already have open,
          without reloading it. Teach it your own: pick a scheme, say where it
          should go, done.
        </p>
        <p><a :href="withBase('/links')">How links work →</a></p>
      </div>
      <Shot
        name="links-page"
        alt="The Links page"
        hint="Settings, Links page: the Links Chinwag opens list with a few switches on, and the Open a link now box above it."
      />
    </section>

    <section class="split flip reveal">
      <div>
        <p class="eyebrow">Apps</p>
        <h2>Add an app in two clicks.</h2>
        <p>
          Pick a service and its real icon is already there, or add any website
          with its own name, address and link types. Reorder with a drag, switch
          things off, remove what you no longer use.
        </p>
        <p><a :href="withBase('/apps')">Adding and managing apps →</a></p>
      </div>
      <Shot
        name="add-app"
        alt="The Add app dialog"
        hint="The Add an app dialog with all seven tiles showing their real icons, and the Any website tile."
      />
    </section>

    <section class="split reveal">
      <div>
        <p class="eyebrow">Look and feel</p>
        <h2>Quiet, neutral, light or dark.</h2>
        <p>
          Chinwag follows your system's light or dark setting, or stays where
          you put it. It keeps to a neutral palette so it sits well beside any
          desktop theme.
        </p>
        <p><a :href="withBase('/settings')">Every setting explained →</a></p>
      </div>
      <Shot
        name="preferences"
        themed
        alt="Preferences in light and dark"
        hint="The Preferences page. Capture preferences-light and preferences-dark."
      />
    </section>

    <section class="install reveal">
      <h2>Install</h2>
      <p>
        One command downloads the newest release and installs it. See
        <a href="https://github.com/muizzyranking/chinwag/releases"
          >all releases</a
        >.
      </p>
      <div class="tabs" role="tablist">
        <button
          v-for="(_, name) in commands"
          :key="name"
          role="tab"
          :aria-selected="distro === name"
          :class="{ on: distro === name }"
          @click="distro = name"
        >
          {{
            name === "arch" ? "Arch" : name === "fedora" ? "Fedora" : "Ubuntu"
          }}
        </button>
      </div>
      <button class="command" @click="copy">
        <code>{{ commands[distro] }}</code
        ><span>{{ copied ? "Copied" : "Copy" }}</span>
      </button>
      <p class="small">
        Or <a :href="withBase('/install')">build it yourself</a>. About 270 MB
        installed, however many apps you add.
      </p>
    </section>

    <p class="legal">
      Chinwag is not made or endorsed by any of the services it opens.
    </p>
  </div>
</template>

<style scoped>
.landing {
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 24px 64px;
}
.hero {
  display: grid;
  justify-items: center;
  text-align: center;
  padding: 72px 0 24px;
}
.mark {
  border-radius: 16px;
  margin-bottom: 18px;
  animation: rise 0.6s var(--ease) both;
}
.eyebrow {
  margin: 0 0 10px;
  font-size: 12.5px;
  font-weight: 650;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--vp-c-text-2);
}
h1 {
  margin: 0;
  max-width: 820px;
  font-size: clamp(34px, 6vw, 62px);
  line-height: 1.04;
  letter-spacing: -0.035em;
  font-weight: 720;
  border: 0;
  padding: 0;
  animation: rise 0.6s 0.05s var(--ease) both;
}
h1 span {
  background: linear-gradient(100deg, var(--vp-c-text-1), var(--vp-c-brand-1));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.lede {
  max-width: 640px;
  margin: 18px 0 0;
  font-size: 18px;
  line-height: 1.55;
  color: var(--vp-c-text-2);
  animation: rise 0.6s 0.1s var(--ease) both;
}
.cta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
  margin-top: 28px;
  animation: rise 0.6s 0.15s var(--ease) both;
}
.btn {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 22px;
  border-radius: 12px;
  border: 1px solid var(--vp-c-divider);
  font-weight: 600;
  color: var(--vp-c-text-1) !important;
  text-decoration: none !important;
  background: var(--vp-c-bg);
  transition:
    transform 0.15s var(--ease),
    background 0.15s,
    box-shadow 0.15s;
}
.btn:hover {
  transform: translateY(-1px);
  background: var(--vp-c-bg-soft);
}
.btn.primary {
  background: var(--vp-c-text-1);
  border-color: var(--vp-c-text-1);
  color: var(--vp-c-bg) !important;
}
.btn.primary:hover {
  background: var(--vp-c-text-1);
  opacity: 0.88;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
  margin-top: 30px;
  animation: rise 0.6s 0.2s var(--ease) both;
}
.chips span {
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-2);
  font-size: 13.5px;
  background: var(--vp-c-bg-soft);
}
.hero-shot {
  width: 100%;
  max-width: 980px;
  margin-top: 40px;
  text-align: left;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 14px;
  margin: 56px 0;
}
.card {
  padding: 22px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg-soft);
  transition:
    transform 0.2s var(--ease),
    border-color 0.2s;
}
.card:hover {
  transform: translateY(-2px);
  border-color: var(--vp-c-text-3);
}
.card svg {
  width: 26px;
  height: 26px;
  fill: none;
  stroke: var(--vp-c-text-1);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.card h3 {
  margin: 14px 0 6px;
  font-size: 17px;
  letter-spacing: -0.01em;
  border: 0;
  padding: 0;
}
.card p {
  margin: 0;
  color: var(--vp-c-text-2);
  line-height: 1.55;
  font-size: 15px;
}
.split {
  display: grid;
  grid-template-columns: 1fr 1.25fr;
  gap: 44px;
  align-items: center;
  margin: 84px 0;
}
.split.flip {
  grid-template-columns: 1.25fr 1fr;
}
.split.flip > div {
  order: 2;
}
.split h2 {
  margin: 0 0 12px;
  font-size: clamp(26px, 3.6vw, 36px);
  line-height: 1.1;
  letter-spacing: -0.03em;
  border: 0;
  padding: 0;
}
.split p {
  color: var(--vp-c-text-2);
  line-height: 1.6;
  font-size: 16px;
}
.install {
  max-width: 760px;
  margin: 84px auto 0;
  text-align: center;
}
.install h2 {
  font-size: 32px;
  letter-spacing: -0.03em;
  border: 0;
  padding: 0;
  margin: 0 0 10px;
}
.tabs {
  display: inline-flex;
  padding: 3px;
  margin: 14px 0 12px;
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
}
.tabs button {
  padding: 6px 16px;
  border: 0;
  border-radius: 7px;
  background: none;
  color: var(--vp-c-text-2);
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.2s,
    color 0.2s;
}
.tabs button.on {
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
}
.command {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  padding: 14px 18px;
  border-radius: 12px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  cursor: pointer;
  text-align: left;
  color: var(--vp-c-text-1);
}
.command code {
  background: none;
  font-size: 13px;
  min-width: 0;
  white-space: normal;
  overflow-wrap: anywhere;
}
.command span {
  flex: none;
}
.command span {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--vp-c-text-2);
}
.small {
  margin-top: 14px;
  font-size: 14px;
  color: var(--vp-c-text-2);
}
.legal {
  margin-top: 64px;
  text-align: center;
  color: var(--vp-c-text-3);
  font-size: 13px;
}
.reveal {
  opacity: 0;
  transform: translateY(14px);
  transition:
    opacity 0.6s var(--ease),
    transform 0.6s var(--ease);
}
.reveal.in {
  opacity: 1;
  transform: none;
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
}
@media (max-width: 800px) {
  .split,
  .split.flip {
    grid-template-columns: 1fr;
    gap: 24px;
    margin: 56px 0;
  }
  .split.flip > div {
    order: 0;
  }
  .hero {
    padding-top: 40px;
  }
}
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
  .reveal {
    opacity: 1;
    transform: none;
  }
}
</style>
