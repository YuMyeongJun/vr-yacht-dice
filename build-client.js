// 클라이언트 빌드 스크립트 (esbuild 사용)

const esbuild = require('esbuild');
const path = require('path');

const isWatch = process.argv.includes('--watch');

const buildOptions = {
  entryPoints: ['src/client/main.ts'],
  bundle: true,
  outfile: 'public/bundle.js',
  format: 'iife',
  target: 'es2020',
  sourcemap: true,
  minify: process.env.NODE_ENV === 'production',
  external: ['socket.io-client'],
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development')
  },
  loader: {
    '.ts': 'ts'
  },
  tsconfig: 'tsconfig.client.json'
};

if (isWatch) {
  esbuild.context(buildOptions).then(context => {
    context.watch();
    console.log('클라이언트 빌드 감시 모드 시작...');
  });
} else {
  esbuild.build(buildOptions).catch(() => process.exit(1));
}

