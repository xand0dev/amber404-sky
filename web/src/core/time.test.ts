// #175: kyivParts — один форматер і кеш; значення ті самі, що й раніше (київський час, нд = 0).
import { describe, expect, it } from 'vitest';
import { kyivDayHM, kyivHM, kyivParts } from './time';

describe('kyivParts', () => {
  it('Given UTC-час When у Києві зима (UTC+2) Then день і ГГ:ХХ київські', () => {
    expect(kyivParts('2026-11-28T22:30:00Z')).toEqual({ day: 'нд', hm: '00:30', wd: 0 });
    expect(kyivHM('2026-11-28T09:05:00Z')).toBe('11:05');
    expect(kyivDayHM('2026-11-27T10:00:00Z')).toBe('пт 12:00');
  });

  it('Given той самий ISO двічі Then той самий об\'єкт з кешу, без нового Intl', () => {
    const a = kyivParts('2026-07-01T00:00:00Z');
    expect(kyivParts('2026-07-01T00:00:00Z')).toBe(a);
    expect(a).toEqual({ day: 'ср', hm: '03:00', wd: 3 }); // літо — UTC+3
  });
});
