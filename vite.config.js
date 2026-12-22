import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';
// La visite de la place d'Armes n'est publiée que lorsque sa scène 3D est produite.
const armes = existsSync('public/armes/place.spz') ? { armes: 'armes.html' } : {};
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 6000, rolldownOptions: { input: { index: 'index.html', ...armes } } } });
