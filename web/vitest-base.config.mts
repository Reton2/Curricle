import { defineConfig } from 'vitest/config';

// @reton2/curricle-api 0.4.3 publishes raw .ts sources containing @Injectable()
// decorators. Vite/Vitest externalizes node_modules by default, so inline the
// package and strip the decorator during test runs until a compiled release is published.
export default defineConfig({
  plugins: [
    {
      name: 'curricle-api-strip-decorators',
      enforce: 'pre',
      transform(code, id) {
        if (id.includes('@reton2/curricle-api')) {
          return code.replace(/^@Injectable\([^)]*\)\s*/gm, '');
        }
        return null;
      },
    },
  ],
  test: {
    server: {
      deps: {
        inline: [/@reton2\/curricle-api/],
      },
    },
  },
});
