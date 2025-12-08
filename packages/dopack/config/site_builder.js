const AbstractConfigBuilder = require('./abstract_config_builder');

class SiteBuilder extends AbstractConfigBuilder {
    build(mode, override, options) {
        const { compiler, overrideConfig } = this.buildWebpackCompiler(mode, override, options);
        const WebpackDevServer = require('webpack-dev-server');
        const server = new WebpackDevServer({ ...overrideConfig.devServer }, compiler);
        server.start();
    }
}

module.exports = SiteBuilder;
