const { execSync } = require('child_process');
const path = require('path');
const TerserPlugin = require('terser-webpack-plugin');

module.exports = (env, options = {}) => {
  const { mode = 'production' } = options;

  const main = {
    mode,
    // A source map in development only: it makes the phone's console show your
    // real file names and line numbers instead of a bundle offset.
    devtool: mode === 'development' ? 'inline-source-map' : false,
    entry: {
      main: './src/main.js',
    },
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: '[name].js',
      chunkFilename: '[name].js',
    },
    module: {
      // A missing export (a typo in an import) is an error here, not a warning
      // that still produces a bundle which then fails on the phone.
      strictExportPresence: true,
      rules: [
        {
          // tag-loader turns html`...` template literals into DOM nodes.
          test: /\.m?js$/,
          use: [
            'html-tag-js/jsx/tag-loader.js',
            {
              loader: 'babel-loader',
              options: {
                presets: ['@babel/preset-env'],
              },
            },
          ],
        },
      ],
    },
    optimization: {
      minimize: mode === 'production',
      minimizer: [
        new TerserPlugin({
          terserOptions: {
            compress: {
              drop_console: true,
              pure_funcs: ['console.info', 'console.debug', 'console.warn', 'console.error'],
            },
            format: {
              comments: false,
            },
          },
          extractComments: false,
        }),
      ],
    },
    plugins: [
      {
        // Package the plugin after every build, in watch mode too, but never
        // after a failed one: a failed build would otherwise ship the previous
        // dist/main.js inside a fresh zip.
        apply: (compiler) => {
          compiler.hooks.afterDone.tap('pack-zip', (stats) => {
            if (!stats || stats.hasErrors()) {
              console.error('\n✖ Build failed. dist.zip was not written.');
              process.exitCode = 1;
              return;
            }

            try {
              execSync('node .devServer/pack-zip.js --built-now', {
                cwd: __dirname,
                stdio: 'inherit',
              });
            } catch (error) {
              console.error('\n✖ Packaging failed. dist.zip was not written.');
              process.exitCode = 1;
            }
          });
        },
      },
    ],
  };

  return [main];
};
