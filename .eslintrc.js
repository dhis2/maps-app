const { config } = require('@dhis2/cli-style')

module.exports = {
    extends: [config.eslintReact, 'plugin:cypress/recommended'],
    rules: {
        // open-geo-service names its files in package exports only, which this resolver does not read
        'import/no-unresolved': ['error', { ignore: ['^open-geo-service'] }],
    },
}
