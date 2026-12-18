import { classify } from '../resolution';

describe('classify', () => {
  it('labels by the short side', () => {
    expect(classify(2160, 4680)).toBe('4K');
    expect(classify(3840, 2160)).toBe('4K');
    expect(classify(1440, 3120)).toBe('1440p');
    expect(classify(1080, 2340)).toBe('1080p');
  });
  it('rejects anything below 1080p', () => {
    expect(classify(1000, 2000)).toBeNull();
    expect(classify(0, 0)).toBeNull();
  });
});
