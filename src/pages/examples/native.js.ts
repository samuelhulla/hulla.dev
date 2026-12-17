import { build } from 'esbuild'
import { resolve } from 'node:path'
export async function GET() {
  const bundle = await build({
    entryPoints: ['catalog/entry.tsx'],
    bundle: true,
    jsx: 'automatic',
    tsconfigRaw: { compilerOptions: { jsxImportSource: 'react' } },
    format: 'esm',
    minify: true,
    write: false,
    define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
    alias: {
      'react-native': 'react-native-web',
      '@/lib': resolve('catalog/native/lib'),
    },
  })
  return new Response(bundle.outputFiles[0]!.text, {
    headers: { 'Content-Type': 'text/javascript' },
  })
}
