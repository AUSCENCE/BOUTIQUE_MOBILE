import { Colors } from '@/constants/Colors';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

type BadgeVariant = 'success' | 'error' | 'warning' | 'info' | 'default';

interface BadgeProps {
    label: string;
    variant?: BadgeVariant;
}

const variantConfig: Record<BadgeVariant, { bg: string; text: string }> = {
    success: { bg: Colors.success[50], text: Colors.success[600] },
    error: { bg: Colors.error[50], text: Colors.error[600] },
    warning: { bg: Colors.warning[50], text: Colors.warning[600] },
    info: { bg: '#e0f2fe', text: '#026aa2' },
    default: { bg: Colors.gray[100], text: Colors.gray[600] },
};

export function Badge({ label, variant = 'default' }: BadgeProps) {
    const { bg, text } = variantConfig[variant];
    return (
        <View style={[styles.container, { backgroundColor: bg }]}>
            <Text style={[styles.text, { color: text }]}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 3,
        alignSelf: 'flex-start',
    },
    text: {
        fontFamily: 'Outfit_600SemiBold',
        fontSize: 12,
    },
});
