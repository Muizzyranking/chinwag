/** The tray icon appears only if the desktop's bar provides a tray. */
import { Menu, type NativeImage, nativeImage, Tray } from 'electron';

const SIZE = 32;

/** Puts a red dot in the top right corner. */
function marked(image: NativeImage): NativeImage {
  const pixels = Buffer.from(image.toBitmap());
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const distance = Math.hypot(x - (SIZE - 8), y - 8);
      if (distance > 8) continue;
      const ring = distance > 6;
      // Pixels are stored as blue, green, red, alpha.
      pixels.set(ring ? [255, 255, 255, 255] : [38, 38, 220, 255], (y * SIZE + x) * 4);
    }
  }
  return nativeImage.createFromBitmap(pixels, { width: SIZE, height: SIZE });
}

export class AppTray {
  private readonly tray: Tray;
  private image: NativeImage;
  private unread = 0;

  constructor(
    private readonly name: string,
    image: NativeImage,
    click: () => void,
  ) {
    this.image = image.resize({ width: SIZE, height: SIZE, quality: 'best' });
    this.tray = new Tray(this.image);
    this.tray.on('click', click);
    this.draw();
  }

  menu(items: Electron.MenuItemConstructorOptions[]): void {
    this.tray.setContextMenu(Menu.buildFromTemplate(items));
  }

  setImage(image: NativeImage): void {
    this.image = image.resize({ width: SIZE, height: SIZE, quality: 'best' });
    this.draw();
  }

  setUnread(unread: number): void {
    if (unread === this.unread) return;
    this.unread = unread;
    this.draw();
  }

  private draw(): void {
    this.tray.setImage(this.unread ? marked(this.image) : this.image);
    this.tray.setToolTip(this.unread ? `${this.name}: ${this.unread} unread` : this.name);
  }

  destroy(): void {
    this.tray.destroy();
  }
}
