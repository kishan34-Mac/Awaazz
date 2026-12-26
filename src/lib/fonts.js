const FONT_LOAD_TIMEOUT_MS = 3000;

let fontsLoadedPromise = null;
let fontsReadyState = false;

/**
 * Ensures poster typography fonts are loaded before offscreen PNG export.
 * Times out safely after 3 seconds so export never hangs offline.
 */
export async function ensurePosterFonts() {
  if (fontsReadyState) return true;
  if (typeof document === 'undefined' || !document.fonts?.load) {
    fontsReadyState = true;
    return false;
  }

  if (!fontsLoadedPromise) {
    const loadTask = Promise.all([
      document.fonts.load('800 80px "Bricolage Grotesque"', 'AWAAZ'),
      document.fonts.load('500 34px "Bricolage Grotesque"', 'Your voice'),
      document.fonts.load('800 80px "Anek Devanagari"', 'आवाज़'),
      document.fonts.load('500 34px "Anek Devanagari"', 'आवाज़'),
      document.fonts.load('500 28px "JetBrains Mono"', 'AW-000000'),
    ])
      .then(() => {
        fontsReadyState = true;
        return true;
      })
      .catch(() => false);

    const timeoutTask = new Promise((resolve) => {
      setTimeout(() => resolve(false), FONT_LOAD_TIMEOUT_MS);
    });

    fontsLoadedPromise = Promise.race([loadTask, timeoutTask]);
  }

  return fontsLoadedPromise;
}

export function areFontsReady() {
  return fontsReadyState;
}
