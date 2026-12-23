import { describe, expect, it } from 'vitest';
import { indexBy } from './collection';

describe('indexBy', () => {
  it('indexes items by the key returned from keyFn', () => {
    const items = [
      { id: 'a', value: 1 },
      { id: 'b', value: 2 },
    ];
    expect(indexBy(items, (i) => i.id)).toEqual({
      a: { id: 'a', value: 1 },
      b: { id: 'b', value: 2 },
    });
  });

  it('returns an empty object for an empty array', () => {
    expect(indexBy([] as { id: string }[], (i) => i.id)).toEqual({});
  });
});
