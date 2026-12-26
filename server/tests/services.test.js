const { validateService } = require('../src/config/services');

describe('validateService', () => {
  test('aplica valores por defecto', () => {
    expect(validateService({ id: 'nas', name: 'NAS', url: 'http://nas' }, 0))
      .toMatchObject({ container: null, public: true, description: '' });
  });

  test('rechaza ids con mayúsculas o espacios', () => {
    expect(() => validateService({ id: 'Mi NAS', name: 'x', url: 'http://x' }, 0)).toThrow('solo admite');
  });

  test('rechaza URL inválida', () => {
    expect(() => validateService({ id: 'x', name: 'x', url: 'no-es-url' }, 0)).toThrow();
  });
});
