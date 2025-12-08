const { resolve, join } = require('path');
const fs = require('fs');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const WebpackBar = require('webpackbar');
const ForkTsCheckerWebpackPlugin = require('fork-ts-checker-webpack-plugin');
const { CleanWebpackPlugin } = require('clean-webpack-plugin');
const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");
const CopyPlugin = require("copy-webpack-plugin");
const NodePolyfillPlugin = require('node-polyfill-webpack-plugin');
const { VueLoaderPlugin } = require('vue-loader');

function checkValidTsConfigPath() {
    let deep = 0;

    let path = './tsconfig.json';

    while (!fs.existsSync(resolve(path)) && deep < 10) {
        path = join('../', path);
        deep++;
    }
    return resolve(path);
}

function buildWebpackConfig(template) {
    // ts 异步检测
    const tsCheckerAsync = template === 'site';

    const plugins = [
        // new NodePolyfillPlugin(),
        new WebpackBar(),
        new CleanWebpackPlugin(),
        new ForkTsCheckerWebpackPlugin({
            tsconfig: checkValidTsConfigPath(),
            // eslint: true,
            async: tsCheckerAsync,
        }),
    ];

    if (template === 'site') {
        plugins.push(new MiniCssExtractPlugin({filename: '[name].[contenthash].css'}), new CssMinimizerPlugin(), new HtmlWebpackPlugin({
            filename: "index.html",
            template: resolve(__dirname, '../resource/index.html'),
            favicon: resolve(__dirname, '../resource/favicon.ico')
        }), new VueLoaderPlugin());
    }

    let entryFile = '';

    if (fs.existsSync('./src/index.tsx')) {
        entryFile = './src/index.tsx';
    } else {
        entryFile = './src/index.ts';
    }

    const config = {
        devServer: {
            client: {
                overlay: false,
            },
            compress: true,
        },
        entry: resolve(entryFile),
        output: {
            filename: '[fullhash].bundle.js',
            path: resolve('./dist')
        },
        devtool: 'source-map',
        externals: {
            fs: require('fs'),
        },
        ignoreWarnings: [
            {message: /\(module has no exports\)/},
            {message: /\(possible exports:/}
        ],
        stats: 'summary',
        module:{
            rules:[
                {
                    test: /\.tsx?$/,
                    loader: 'ts-loader',
                    options: {
                        transpileOnly: true,
                        experimentalWatchApi: true,
                    }
                }
            ],
        },
        plugins,
        resolve: {
            extensions: [".ts", ".tsx", ".js"]
        },
        stats: 'errors-warnings'
    };

    if (template === 'site') {
        config.module.rules.push(...[
            {
                test: /\.vue$/,
                use: 'vue-loader',
            },
 
            {
               test: /\.css$/,
               use: [MiniCssExtractPlugin.loader, 'css-loader']
            },
            {
                test: /\.scss$/,
                use: [MiniCssExtractPlugin.loader, 'css-loader', 'sass-loader']
            },
            {
                test: /\.less$/,
                use: [MiniCssExtractPlugin.loader, 'css-loader', {
                    loader: 'less-loader',
                    options: {
                        modifyVars: { '@primary-color': '#0593E9' },
                        javascriptEnabled: true
                    }
                }]
            },
             //解析url
             {
                test: /\.(svg|woff|woff2|jpg|png|ttf|gif|eot)$/,
                use: {
                    loader: 'url-loader',
                    options: {
                        name: 'images/[contenthash].[ext]',
                        limit: 1024
                    }
                }
            },
            {
                test: /\.(frag|vert|vs|fs|fragment|vertex|shader|glsl)$/,
                loader: 'raw-loader',
            }
        ]);
    }

    return config;
}

module.exports = buildWebpackConfig;
