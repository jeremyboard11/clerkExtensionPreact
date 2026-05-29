import { defineConfig } from 'wxt';
import preact from '@preact/preset-vite';

export default defineConfig({
  vite: () => ({
    plugins: [preact()],
    build: {
      sourcemap: 'inline',
    }
  }),
  manifest: {
    permissions: ['storage', 'clipboardWrite', 'activeTab', 'scripting'],
    web_accessible_resources: [
      {
        resources: [
          'prospero-context.js',
          'thermoking-context.js',
          'mock/dev-prospero-data.json',
          'mock/dev-thermoking-data.json',
          'mock/dev-prospero-routeGroupsStopsVendors.json',
          'mock/dev-prospero-trailers.json'
        ],
        matches: ['<all_urls>'] // Adjust this to be more specific in production
      }
    ]
  },
  webExt: {
    binaries: {
      chrome: "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe",
    },
  },
});