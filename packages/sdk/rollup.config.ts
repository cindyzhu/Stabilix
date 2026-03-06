import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import { defineConfig } from 'rollup';

export default defineConfig({
  input: 'src/index.ts',
  output: [
    { file: 'dist/index.esm.js', format: 'es', sourcemap: true, inlineDynamicImports: true },
    { file: 'dist/index.cjs.js', format: 'cjs', sourcemap: true, inlineDynamicImports: true },
    { file: 'dist/index.iife.js', format: 'iife', name: 'Stabilix', sourcemap: true, inlineDynamicImports: true },
  ],
  plugins: [
    nodeResolve(),
    typescript({ tsconfig: './tsconfig.json', declaration: true, declarationDir: 'dist' }),
    terser(),
  ],
});
