/** Etwas langsamer als üblich, damit man nebenher arbeiten kann. */
const RATE = 0.9;

/** Chrome vergisst sonst mitten im Satz, dass noch jemand auf das Ende wartet. */
const beingSpoken = new Set<SpeechSynthesisUtterance>();

/** Nur Stimmen auf dem Gerät. Andere schicken den Text zu einem Dienst im Internet. */
export function germanVoice(): SpeechSynthesisVoice | undefined {
  if (!('speechSynthesis' in window)) return undefined;
  const voices = speechSynthesis
    .getVoices()
    .filter(({ lang, localService }) => localService && /^de\b/i.test(lang.replace('_', '-')));
  return voices.find((voice) => voice.default) ?? voices[0];
}

/** Viele Browser kennen ihre Stimmen erst kurz nach dem Start. */
export function onVoicesKnown(listener: () => void): void {
  if ('speechSynthesis' in window)
    speechSynthesis.addEventListener('voiceschanged', listener, { once: true });
}

/**
 * Spricht einen Text nach dem anderen, denn lange brechen manche Browser mittendrin ab. Gibt zurück, womit sich
 * das Vorlesen beenden lässt. `onEnd` kommt nur, wenn es von selbst endet.
 */
export function speak(texts: readonly string[], voice: SpeechSynthesisVoice, onEnd: () => void): () => void {
  let isWanted = true;
  const stop = (): void => {
    isWanted = false;
    speechSynthesis.cancel();
  };
  const finish = (): void => {
    if (isWanted) onEnd();
    isWanted = false;
  };
  const sayFrom = (index: number): void => {
    // Auch ein Abbruch meldet sich in manchen Browsern als gewöhnliches Ende.
    if (!isWanted) return;
    const text = texts[index];
    if (text === undefined) finish();
    else
      say(text, voice, finish, () => {
        sayFrom(index + 1);
      });
  };
  // Sonst spricht Chrome weiter, auch wenn die Seite schon zu ist.
  window.addEventListener('pagehide', stop, { once: true });
  sayFrom(0);
  return stop;
}

function say(text: string, voice: SpeechSynthesisVoice, onError: () => void, onEnd: () => void): void {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = RATE;
  const release = (next: () => void) => (): void => {
    beingSpoken.delete(utterance);
    next();
  };
  utterance.addEventListener('end', release(onEnd));
  utterance.addEventListener('error', release(onError));
  beingSpoken.add(utterance);
  speechSynthesis.speak(utterance);
}
