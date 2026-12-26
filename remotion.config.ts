import { Config } from '@remotion/cli/config';
import { foundationWebpack } from './scripts/webpack.js';
Config.overrideWebpackConfig(foundationWebpack);
