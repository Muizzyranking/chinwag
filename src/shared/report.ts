const KEYS =
  /^(XDG_(SESSION_TYPE|CURRENT_DESKTOP|SESSION_DESKTOP)|WAYLAND_DISPLAY|DISPLAY|ELECTRON_.*|OZONE_.*|GDK_.*|LIBVA_.*|MESA_.*|__GLX.*|NVD_.*|LANG|HYPRLAND_INSTANCE_SIGNATURE)$/;

/** Only the variables that can change how graphics behave; nothing secret. */
export function graphicsEnvironment(env: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(env)
      .filter((e): e is [string, string] => KEYS.test(e[0]) && e[1] !== undefined)
      .sort(),
  );
}
