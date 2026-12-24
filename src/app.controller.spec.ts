import { AppController } from './app.controller';

describe('AppController', () => {
  it('responde ao healthcheck', () => {
    expect(new AppController().health()).toEqual({ status: 'ok' });
  });
});
