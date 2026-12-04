import os from 'node:os';
import path from 'node:path';
import { app } from 'electron';

const project = path.join(__dirname, '..', '..');
export const asset = (name: string): string => path.join(project, 'assets', name);
export const preload = (name: string): string => path.join(project, 'dist', 'preload', `${name}.js`);

const configHome = () => process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
export const dataHome = (): string => process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share');

/** Everything Chinwag stores lives under here. */
export const root = (): string => process.env.CHINWAG_HOME || path.join(configHome(), app.getName());
/** An app's sign-in and data. Both layouts use this same folder. */
export const profileDir = (id: string): string => path.join(root(), 'apps', id, 'profile');
/** Process bookkeeping for an app running on its own. */
export const runtimeDir = (id: string): string => path.join(root(), 'apps', id, 'runtime');
export const appDir = (id: string): string => path.join(root(), 'apps', id);
export const iconDir = (): string => path.join(root(), 'icons');
