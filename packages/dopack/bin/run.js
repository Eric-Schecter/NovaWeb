

module.exports = (Builder) => {
    const { program, Argument, Option } = require('commander');
    const { resolve } = require('path');
    const fs = require('fs');
    const dcPath = fs.existsSync('./.dc.js') ? resolve('./.dc.js') : '../.dc.js';
    console.log(`the used dc path is ${dcPath}`);
    
    const override = require(dcPath);
    
    const modeArgument = new Argument('[template]', 'switch template').choices(['site', 'lib']).default('lib');
    
    const modeOption = new Option('--mode [mode]', 'webpack --mode').choices(['development', 'production']).default('production');

    const devToolOption = new Option('--no-devtool', 'webpack --no-devtool');
    

    program
        .addArgument(modeArgument)
        .addOption(modeOption)
        .addOption(devToolOption)
        .action((template, options) => {
            console.log(`template is ${template}`);
            console.log(`mode is ${options.mode}`);
            console.log(`devtool is ${options.devtool}`);

            const builder = new Builder();

            builder.build(template, override, options);
        });

    
    program.parse();
};