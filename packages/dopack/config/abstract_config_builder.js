class AbstractConfigBuilder {
    buildWebpackCompiler(mode, override, options) {
        const webpack = require('webpack');

        const buildWebpackConfig = require('./base_config');
        
        const config = buildWebpackConfig(mode);
        
        const overrideConfig = override(config);

        overrideConfig.mode = options.mode;
        overrideConfig.devtool = options.devtool ? overrideConfig.devtool : undefined;

        
        const compiler = webpack(overrideConfig); 
    
        return { compiler, overrideConfig };
    }
}

module.exports = AbstractConfigBuilder;
