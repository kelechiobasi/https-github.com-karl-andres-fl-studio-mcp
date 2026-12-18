import { classify, meetsFilter } from '../resolution';

describe('classify', () => {
  it('labels by the short side', () => {
    expect(classify(2160, 3840)).toBe('4K');
    expect(classify(3840, 2160)).toBe('4K');
    expect(classify(1440, 2560)).toBe('1440p');
    expect(classify(1080, 1920)).toBe('1080p');
  });
  it('rejects anything below 1080p', () => {
    expect(classify(1000, 2000)).toBeNull();
    expect(classify(0, 0)).toBeNull();
  });
});

describe('meetsFilter', () => {
  it('treats the filter as a minimum', () => {
    expect(meetsFilter('4K', 'all')).toBe(true);
    expect(meetsFilter('1080p', 'all')).toBe(true);
    expect(meetsFilter('4K', '1440p')).toBe(true);
    expect(meetsFilter('1440p', '1440p')).toBe(true);
    expect(meetsFilter('1080p', '1440p')).toBe(false);
    expect(meetsFilter('1440p', '4K')).toBe(false);
  });
});
