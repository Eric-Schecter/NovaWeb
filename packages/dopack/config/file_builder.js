const AbstractConfigBuilder = require('./abstract_config_builder');

class FileBuilder extends AbstractConfigBuilder {
    build(mode, override, options) {
        const { compiler } = this.buildWebpackCompiler(mode, override, options);
        compiler.run(function(error,status){
            if(error){
                console.log(error);
                return;
            }
            console.log(status.toString({
                colors: true,
                modules: false,
                children: false,
                assets: false,
            }));
        });
    }
}

module.exports = FileBuilder;