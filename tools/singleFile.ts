import type { Plugin } from 'vite';

/**
 * Packt die fertige Seite in eine einzige HTML-Datei. Browser laden Programmteile nicht nach, wenn eine Seite
 * per Doppelklick von der Festplatte geöffnet wird. Steckt alles in einer Datei, startet sie überall.
 */
export function singleFile(fileName: string): Plugin {
  return {
    name: 'single-file',
    apply: 'build',
    generateBundle: {
      // Erst wenn Vite fertig ist. Vorher stehen im Programm noch Platzhalter.
      order: 'post',
      handler(_, bundle) {
        const page = bundle['index.html'];
        if (page?.type !== 'asset') throw new Error('Die Seite fehlt im Ergebnis.');
        let html = textOf(page.source);
        for (const [path, part] of Object.entries(bundle)) {
          if (part === page) continue;
          const inlined = part.type === 'chunk' ? inlineScript(part.code) : inlineAsset(path, part.source);
          const tag = new RegExp(`<(script|link)[^>]*"\\./${escapeForRegExp(path)}"[^>]*>(</script>)?`);
          if (!tag.test(html)) throw new Error(`${path} ist nicht in der Seite eingebunden.`);
          // Als Funktion, weil `$` im Programmtext sonst als Platzhalter gälte.
          html = html.replace(tag, () => inlined);
          Reflect.deleteProperty(bundle, path);
        }
        if (html.includes('__VITE_')) throw new Error('Im Programm stehen noch Platzhalter von Vite.');
        page.fileName = fileName;
        page.source = html;
      },
    },
  };
}

/** Daran erkennt die Seite ihre eigenen Teile wieder, wenn sie sich beim Verschenken kopiert. */
const OWN = 'data-beetzeit';

/** Diese Zeichenfolgen würden das Skript mitten im Programm beenden. */
function inlineScript(code: string): string {
  return `<script type="module" ${OWN}>${code.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--')}</script>`;
}

function inlineAsset(path: string, source: string | Uint8Array): string {
  if (path.endsWith('.css')) return `<style ${OWN}>${textOf(source)}</style>`;
  if (path.endsWith('.svg')) {
    return `<link ${OWN} rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(textOf(source))}" />`;
  }
  throw new Error(`Für ${path} ist nicht festgelegt, wie es in die Seite kommt.`);
}

function textOf(source: string | Uint8Array): string {
  return typeof source === 'string' ? source : new TextDecoder().decode(source);
}

function escapeForRegExp(text: string): string {
  return text.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
