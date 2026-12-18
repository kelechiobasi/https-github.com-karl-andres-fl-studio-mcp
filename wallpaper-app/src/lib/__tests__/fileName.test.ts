import { fileNameFor } from '../fileName';

describe('fileNameFor', () => {
  it('keeps the original file type so the gallery gets the right format', () => {
    expect(fileNameFor('cars-001-4k', 'https://walls.example.com/w/cars-001/4k.jpg')).toBe('vivid-walls-cars-001-4k.jpg');
    expect(fileNameFor('7', 'https://walls.example.com/w/7/a.PNG?v=2')).toBe('vivid-walls-7.png');
    expect(fileNameFor('8', 'http://192.168.1.20:8080/w/8/a.webp')).toBe('vivid-walls-8.webp');
  });
  it('falls back to jpg for unknown or missing extensions', () => {
    expect(fileNameFor('9', 'https://walls.example.com/w/9/download')).toBe('vivid-walls-9.jpg');
    expect(fileNameFor('10', 'https://walls.example.com/w/10/a.gif')).toBe('vivid-walls-10.jpg');
  });
});
