import type { ExternalPluginConfig } from '@windy/interfaces';

const config: ExternalPluginConfig = {
    name: 'windy-plugin-ice-conditions',
    version: '1.0.12', // keep in sync with package.json; must increase for every release
    icon: '🧊',
    title: 'Ice climbing conditions',
    description:
        'Meteorological ice potential for ice climbing: score, likely ice type, today’s conditions, weather bulletin and avalanche indicator, from Open-Meteo data. FR/EN.',
    author: 'Julien Gustin',
    repository: 'https://github.com/Julien-Gustin/windy-plugin-ice-conditions',
    desktopUI: 'rhpane',
    // Phones: a bottom sheet, so the map stays visible and can be tapped (see plugin.svelte)
    mobileUI: 'small',
    routerPath: '/ice-conditions/:lat?/:lon?',
    addToContextmenu: true,
    listenToSingleclick: true,
    // Private plugins stay out of the public gallery. Set to false (or remove) when publishing for everyone.
    private: true,
};

export default config;
