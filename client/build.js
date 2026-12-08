const path = require('path');
const fs = require('fs');
const esbuild = require('esbuild-wasm');

const rootDir = path.resolve(__dirname, '..');
const entryFile = path.resolve(__dirname, 'src', 'main.jsx');
const outDir = path.resolve(rootDir, 'frontend', 'react');
const isWatch = process.argv.includes('--watch');

async function run() {
  fs.mkdirSync(outDir, { recursive: true });

  const options = {
    entryPoints: [entryFile],
    bundle: true,
    minify: !isWatch,
    sourcemap: isWatch ? 'inline' : false,
    format: 'esm',
    target: ['es2020'],
    jsx: 'automatic',
    loader: {
      '.js': 'jsx',
      '.jsx': 'jsx',
      '.css': 'css',
    },
    outfile: path.join(outDir, 'lostlink-react.js'),
    define: {
      'process.env.NODE_ENV': JSON.stringify(isWatch ? 'development' : 'production'),
    },
    logLevel: 'info',
  };

  if (isWatch) {
    const ctx = await esbuild.context(options);
    await ctx.watch();
    console.log('Watching React client files...');
  } else {
    await esbuild.build(options);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
