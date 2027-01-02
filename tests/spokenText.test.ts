import { describe, expect, it } from 'vitest';
import { spokenText } from '../src/ui/spokenText';

describe('Text zum Vorlesen', () => {
  it('spricht Maße aus, statt sie zu buchstabieren', () => {
    expect(spokenText('Ein Stab, etwa 1,5 m lang, alle 30 × 25 cm.')).toBe(
      'Ein Stab, etwa 1,5 Meter lang, alle 30 mal 25 Zentimeter.',
    );
    expect(spokenText('Höchstens 20 g Hornmehl, 2–3 Tage')).toBe('Höchstens 20 Gramm Hornmehl, 2 bis 3 Tage');
  });

  it('lässt gewöhnliche Wörter in Ruhe', () => {
    expect(spokenText('3 große Möhren, 2 mal gießen')).toBe('3 große Möhren, 2 mal gießen');
    expect(spokenText('Testbeet · Das geht noch')).toBe('Testbeet, Das geht noch');
  });
});
