import { fileNameFor } from '../fileName';

describe('fileNameFor', () => {
  it('keeps the original file type so the gallery gets the right format', () => {
    expect(fileNameFor('42', 'https://images.pexels.com/photos/42/pexels-photo-42.jpeg')).toBe('vivid-walls-42.jpeg');
    expect(fileNameFor('7', 'https://images.pexels.com/photos/7/a.PNG?auto=compress')).toBe('vivid-walls-7.png');
    expect(fileNameFor('8', 'https://images.pexels.com/photos/8/a.webp')).toBe('vivid-walls-8.webp');
  });
  it('falls back to jpg for unknown or missing extensions', () => {
    expect(fileNameFor('9', 'https://images.pexels.com/photos/9/download')).toBe('vivid-walls-9.jpg');
    expect(fileNameFor('10', 'https://images.pexels.com/photos/10/a.gif')).toBe('vivid-walls-10.jpg');
  });
});
