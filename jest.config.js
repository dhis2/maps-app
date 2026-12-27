module.exports = {
    setupFilesAfterEnv: ['<rootDir>/config/testSetup.js'],
    collectCoverageFrom: ['src/**/*.{js,jsx}'],
    testPathIgnorePatterns: ['/node_modules/', '/cypress/'],
    // Same transformer as d2-app-scripts, also for the d3 packages' .mjs builds
    transform: {
        '^.+\\.(mjs|[jt]sx?)$':
            '<rootDir>/node_modules/@dhis2/cli-app-scripts/config/jest.transform.js',
    },
    transformIgnorePatterns: [
        '/node_modules/(?!d3-(array|axis|color|format|interpolate|scale|selection|time)|internmap|array-move|chroma-js|open-geo-service)',
    ],
    moduleNameMapper: {
        '\\.(css)$': 'identity-obj-proxy',
        // This jest does not read a package's subpath exports
        '^open-geo-service/maplibre$':
            '<rootDir>/node_modules/open-geo-service/dist/maplibre.js',
    },
    testURL: 'http://localhost/',

    testRunner: 'jest-circus/runner',
    reporters: ['default'],
    clearMocks: true,
}
