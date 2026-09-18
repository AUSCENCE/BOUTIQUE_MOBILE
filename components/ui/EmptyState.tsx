import { Colors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface EmptyStateProps {
    icon: keyof typeof Ionicons.glyphMap;
    /** Message principal, ex. « Aucune vente aujourd'hui ». */
    title: string;
    /** Optionnel : ce que l'utilisateur peut faire pour remplir cette liste. */
    hint?: string;
}

/** Bloc « icône + message » des listes vides, recopié jusqu'ici dans six écrans. */
export function EmptyState({ icon, title, hint }: EmptyStateProps) {
    return (
        <View style={styles.container}>
            <Ionicons name={icon} size={48} color={Colors.gray[300]} />
            <Text style={styles.title}>{title}</Text>
            {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
        paddingHorizontal: 32,
        gap: 10,
    },
    title: {
        fontFamily: 'Outfit_500Medium',
        fontSize: 15,
        color: Colors.gray[500],
        textAlign: 'center',
    },
    hint: {
        fontFamily: 'Outfit_400Regular',
        fontSize: 13,
        color: Colors.gray[400],
        textAlign: 'center',
    },
});
