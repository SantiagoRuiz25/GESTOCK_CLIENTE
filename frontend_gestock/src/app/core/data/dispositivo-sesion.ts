/** Presenta la información disponible sin inferir modelo, ubicación ni identidad. */
export function describirDispositivo(agente: string | null | undefined) {
  const ua = agente || '';
  const navegador = /Edg(?:A|iOS)?\//i.test(ua) ? 'Microsoft Edge' :
    /OPR\//i.test(ua) ? 'Opera' :
    /Firefox|FxiOS/i.test(ua) ? 'Firefox' :
    /Chrome|CriOS/i.test(ua) ? 'Google Chrome' :
    /Safari/i.test(ua) ? 'Safari' : 'Navegador sin identificar';
  const sistema = /Android/i.test(ua) ? 'Android' :
    /iPhone|iPad|iPod/i.test(ua) ? 'iOS / iPadOS' :
    /Windows/i.test(ua) ? 'Windows' :
    /Macintosh|Mac OS X/i.test(ua) ? 'macOS' :
    /Linux/i.test(ua) ? 'Linux' : 'Sistema sin identificar';
  return { navegador, sistema };
}
