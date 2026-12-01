import path from 'node:path';
import { fileURLToPath } from 'node:url';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import MiniCssExtractPlugin from 'mini-css-extract-plugin';
import CopyPlugin from 'copy-webpack-plugin';

const root = fileURLToPath(new URL('.', import.meta.url));
const isProd = process.env.NODE_ENV === 'production';

export default {
    entry: {
        main: './src/index.js',
        testPage: './src/test-page.js',
    },
    devtool: isProd ? false : 'source-map',
    output: {
        path: path.resolve(root, 'dist'),
        filename: '[name].[contenthash].js',
        clean: true,
    },
    devServer: {
        static: {
            directory: path.join(root, 'public'),
        },
        port: 3000,
        client: false,
        hot: false,
        liveReload: false,
    },
    module: {
        rules: [
            {
                test: /\.css$/i,
                exclude: /node_modules/,
                use: [MiniCssExtractPlugin.loader, 'css-loader'],
            },
        ],
    },
    plugins: [
        new HtmlWebpackPlugin({
            template: './public/index.html',
            filename: 'index.html',
            chunks: ['main'],
        }),
        new HtmlWebpackPlugin({
            template: './public/extend-css-test.html',
            filename: 'extend-css-test.html',
            chunks: ['testPage'],
        }),
        new HtmlWebpackPlugin({
            template: './public/scriptlet-test.html',
            filename: 'scriptlet-test.html',
            chunks: ['testPage'],
        }),
        new HtmlWebpackPlugin({
            template: './public/scriptlet-test.html',
            filename: 'cookie-scope/scriptlet-test.html',
            chunks: ['testPage'],
        }),
        new MiniCssExtractPlugin(),
        new CopyPlugin({
            patterns: [{ from: 'public/mockServiceWorker.js', to: '.' }],
        }),
    ],
};
