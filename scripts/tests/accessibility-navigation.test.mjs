import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('la copia duplicada de la corredera no se anuncia ni recibe foco', () => {
  const source = read('src/components/Header.jsx');
  assert.match(source, /isDecorativeDuplicate/);
  assert.match(source, /aria-hidden=\{isDecorativeDuplicate \? "true" : undefined\}/);
  assert.match(source, /tabIndex=\{isDecorativeDuplicate \? -1 : undefined\}/);
});

test('el control de pausa de la corredera comunica su estado', () => {
  const source = read('src/components/Header.jsx');
  assert.match(source, /aria-pressed=\{prefs\.tickerPaused\}/);
  assert.match(source, /role="region"[\s\S]*aria-label="Corredera de titulares recientes/);
});

test('el menú lateral funciona como diálogo modal accesible y devuelve el foco', () => {
  const source = read('src/components/MobileDrawer.jsx');
  assert.match(source, /role="dialog"/);
  assert.match(source, /aria-modal="true"/);
  assert.match(source, /aria-labelledby="mobile-drawer-title"/);
  assert.match(source, /event\.key === "Escape"/);
  assert.match(source, /const previousFocus = previousFocusRef\.current;[\s\S]*previousFocus\?\.isConnected[\s\S]*previousFocus\.focus\(\)/);
  assert.match(source, /event\.key !== "Tab"/);
});

test('el botón que abre el menú anuncia expanded y controla el diálogo', () => {
  const source = read('src/components/Header.jsx');
  assert.match(source, /aria-expanded=\{sectionsDrawerOpen\}/);
  assert.match(source, /aria-controls="noticiase-mobile-drawer"/);
});

test('la navegación móvil anuncia la página activa para lectores de pantalla', () => {
  const source = read('src/components/MobileBottomNav.jsx');
  assert.equal((source.match(/aria-current=\{[^}]+\}/g) || []).length, 4);
});

test('los controles compactos de noticia mantienen un área táctil de 44px', () => {
  const source = read('src/components/NewsCard.jsx');
  assert.ok((source.match(/min-w-\[44px\] min-h-\[44px\]/g) || []).length >= 6);
});


test('los botones de guardado exponen su estado pulsado', () => {
  const source = read('src/components/NewsCard.jsx');
  assert.ok((source.match(/aria-pressed=\{saved\}/g) || []).length >= 3);
});

test('el modo de lectura calma anuncia si está activo', () => {
  const source = read('src/components/MobileDrawer.jsx');
  assert.match(source, /aria-pressed=\{prefs\.calmMode\}/);
});
