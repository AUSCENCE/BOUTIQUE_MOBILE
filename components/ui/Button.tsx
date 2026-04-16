import { Colors } from '@/constants/Colors';
import { useAppTheme } from '@/store/themeStore';
import React from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity,
    TouchableOpacityProps,
} from 'react-native';

interface ButtonProps extends TouchableOpacityProps {
    title: string;
    variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'success';
    size?: 'sm' | 'md' | 'lg';
    loading?: boolean;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
}

export function Button({
    title,
    variant = 'primary',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    disabled,
    style,
    ...props
}: ButtonProps) {
    const theme = useAppTheme();
    const bg = {
        primary: theme.brand[500],
        secondary: Colors.gray[100],
        outline: 'transparent',
        danger: Colors.error[500],
        success: Colors.success[500],
    }[variant];

    const textColor = {
        primary: '#fff',
        secondary: Colors.gray[700],
        outline: theme.brand[500],
        danger: '#fff',
        success: '#fff',
    }[variant];

    const borderColor = variant === 'outline' ? theme.brand[500] : 'transparent';

    const padding = { sm: 8, md: 12, lg: 16 }[size];
    const fontSize = { sm: 13, md: 15, lg: 17 }[size];

    return (
        <TouchableOpacity
            style={[
                styles.base,
                {
                    backgroundColor: disabled ? Colors.gray[200] : bg,
                    borderColor,
                    borderWidth: variant === 'outline' ? 1.5 : 0,
                    paddingVertical: padding,
                    opacity: disabled ? 0.6 : 1,
                },
                style,
            ]}
            disabled={disabled || loading}
            activeOpacity={0.8}
            {...props}
        >
            {loading ? (
                <ActivityIndicator color={textColor} />
            ) : (
                <>
                    {leftIcon}
                    <Text
                        style={[
                            styles.text,
                            { color: disabled ? Colors.gray[500] : textColor, fontSize },
                        ]}
                    >
                        {title}
                    </Text>
                    {rightIcon}
                </>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    base: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 10,
        gap: 8,
    },
    text: {
        fontFamily: 'Outfit_600SemiBold',
        letterSpacing: 0.2,
    },
});
