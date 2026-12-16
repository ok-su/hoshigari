/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages では https://<ユーザー名>.github.io/hoshigari/ で公開されるため
  base: '/hoshigari/',
  test: {
    include: ['src/**/*.test.ts'],
  },
});
