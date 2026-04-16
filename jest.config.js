module.exports = {
    preset: "jest-expo",
    setupFiles: ["<rootDir>/jest-setup.js"],
    transformIgnorePatterns: [
        "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg)"
    ],
    moduleNameMapper: {
        "^@/(.*)$": "<rootDir>/$1",
        "expo/src/winter/installGlobal": "<rootDir>/jest-setup.js"
    }
};
