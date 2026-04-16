/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        './app/**/*.{js,jsx,ts,tsx}',
        './components/**/*.{js,jsx,ts,tsx}',
        './screens/**/*.{js,jsx,ts,tsx}',
        './store/**/*.{js,jsx,ts,tsx}',
    ],
    presets: [require('nativewind/preset')],
    theme: {
        extend: {
            fontFamily: {
                'outfit': ['Outfit_400Regular'],
                'outfit-medium': ['Outfit_500Medium'],
                'outfit-semibold': ['Outfit_600SemiBold'],
                'outfit-bold': ['Outfit_700Bold'],
            },
            colors: {
                brand: {
                    25: '#fbf8f8',
                    50: '#f7f1f1',
                    100: '#f2e8e7',
                    200: '#e9cdcc',
                    300: '#daaaa9',
                    400: '#c8807e',
                    500: '#b55653',
                    600: '#994441',
                    700: '#7d3735',
                    800: '#5c2927',
                    900: '#3b2020',
                    950: '#211211',
                },
                'brand-light': {
                    500: '#0ba5ec',
                    600: '#0086c9',
                },
                gray: {
                    25: '#fcfcfd',
                    50: '#f9fafb',
                    100: '#f2f4f7',
                    200: '#e4e7ec',
                    300: '#d0d5dd',
                    400: '#98a2b3',
                    500: '#667085',
                    600: '#475467',
                    700: '#344054',
                    800: '#1d2939',
                    900: '#101828',
                },
                success: {
                    50: '#ecfdf3',
                    100: '#d1fadf',
                    400: '#32d583',
                    500: '#12b76a',
                    600: '#039855',
                },
                error: {
                    50: '#fef3f2',
                    100: '#fee4e2',
                    300: '#fda29b',
                    500: '#f04438',
                    600: '#d92d20',
                },
                warning: {
                    50: '#fffaeb',
                    100: '#fef0c7',
                    300: '#fec84b',
                    500: '#f79009',
                    600: '#dc6803',
                },
                orange: {
                    50: '#fff6ed',
                    500: '#fb6514',
                },
            },
        },
    },
    plugins: [],
};
