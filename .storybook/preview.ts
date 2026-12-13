import { withThemeByClassName } from '@storybook/addon-themes';
import type { Decorator, Preview } from '@storybook/react-vite';
import { useEffect } from 'react';
import { HOST_ACCENT_THEMES, HOST_ACCENT_VAR_NAMES, hostAccentTheme } from './host-themes';
import './preview.css';

/**
 * Applies the selected host accent scale (see host-themes.ts) as inline
 * custom properties on <html>. Light/dark follows the addon-themes `theme`
 * global (the `dark` class); "library" removes the inline properties so
 * the shared token defaults show through. Together the two toolbar controls
 * form the five-host × light/dark preview matrix.
 */
const withHostAccent: Decorator = (Story, context) => {
  const hostId =
    typeof context.globals.hostAccent === 'string' ? context.globals.hostAccent : 'library';
  const isDark = context.globals.theme === 'dark';
  useEffect(() => {
    const root = document.documentElement;
    const theme = hostAccentTheme(hostId);
    const scale = theme ? (isDark ? theme.dark : theme.light) : null;
    for (const name of HOST_ACCENT_VAR_NAMES) {
      if (scale) {
        root.style.setProperty(name, scale[name]);
      } else {
        root.style.removeProperty(name);
      }
    }
    return () => {
      for (const name of HOST_ACCENT_VAR_NAMES) {
        root.style.removeProperty(name);
      }
    };
  }, [hostId, isDark]);
  return Story();
};

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [
    withThemeByClassName({
      themes: { light: '', dark: 'dark' },
      defaultTheme: 'light',
    }),
    withHostAccent,
  ],
  globalTypes: {
    hostAccent: {
      name: 'Host accent',
      description: 'Preview a host app accent scale (light/dark follows the Theme toolbar)',
      toolbar: {
        title: 'Host accent',
        icon: 'paintbrush',
        items: [
          { value: 'library', title: 'Library default' },
          ...HOST_ACCENT_THEMES.map((theme) => ({
            value: theme.id,
            title: theme.label,
          })),
        ],
        dynamicTitle: true,
      },
    },
  },
  parameters: {
    layout: 'centered',
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
