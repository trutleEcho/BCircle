import React, {useState} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, TextInput, Alert} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import Constants from 'expo-constants';
import {AppConfig} from '../types';
import {getGuestPasswordHash} from '../utils/storage';

WebBrowser.maybeCompleteAuthSession();

type Props = {
    onAuthChange: (next: { auth: AppConfig['auth']; guest: AppConfig['guest'] }) => Promise<void> | void;
};

export default function AuthScreen({onAuthChange}: Props) {
    const [mode, setMode] = useState<'choose' | 'guest' | 'login'>('choose');
    const [guestPassword, setGuestPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const continueAsGuest = async () => {
        try {
            setLoading(true);
            const existing = await getGuestPasswordHash();

            if (!guestPassword) {
                Alert.alert('Enter Password', 'Please enter the guest password');
                return;
            }
            if (guestPassword !== existing) {
                Alert.alert('Incorrect Password', 'The password you entered is incorrect');
                return;
            }

            await onAuthChange({
                auth: {mode: 'guest', userId: null, email: null},
                guest: {isUnlocked: true, passwordSet: true},
            });
        } finally {
            setLoading(false);
        }
    };

    // Placeholder Google OAuth (Expo AuthSession). You must configure client IDs in app.json or through Google console.
    const loginWithGoogle = async () => {
        try {
            setLoading(true);
            // const redirectUri = AuthSession.makeRedirectUri({useProxy: true});
            const clientId = Constants.expoConfig?.extra?.googleClientId;
            if (!clientId) {
                Alert.alert('Missing Config', 'Google Client ID is not configured');
                return;
            }
            const discovery = {
                authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
                tokenEndpoint: 'https://oauth2.googleapis.com/token',
                revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
            };
            // const authRequest = new AuthSession.AuthRequest({
            //     clientId,
            //     // redirectUri,
            //     responseType: AuthSession.ResponseType.Token,
            //     scopes: ['profile', 'email'],
            // });
            // await authRequest.promptAsync(discovery, {useProxy: true});
            // In a full integration, exchange/get user info; here we just flip to registered mode
            await onAuthChange({
                auth: {mode: 'registered', userId: 'google-user', email: 'user@example.com'},
                guest: {isUnlocked: true, passwordSet: true},
            });
        } catch (e) {
            Alert.alert('Login Failed', 'Could not complete login');
        } finally {
            setLoading(false);
        }
    };

    if (mode === 'choose') {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>Welcome to BC Groups</Text>
                <Text style={styles.subtitle}>Continue as Guest or Sign (Coming Soon)</Text>
                <TouchableOpacity style={[styles.button, styles.primary]} onPress={() => setMode('guest')}>
                    <Text style={styles.buttonText}>Continue as Guest</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.button, styles.secondary]} onPress={() => setMode('login')} disabled={true}>
                    <Text style={styles.buttonText}>Sign in with Google</Text>
                </TouchableOpacity>
            </View>
        );
    }

    if (mode === 'guest') {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>Enter Password</Text>
                <TextInput
                    style={styles.input}
                    secureTextEntry
                    value={guestPassword}
                    onChangeText={setGuestPassword}
                />
                <TouchableOpacity style={[styles.button, styles.primary]} onPress={continueAsGuest} disabled={loading}>
                    <Text style={styles.buttonText}>{loading ? 'Please wait...' : 'Continue'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.button, styles.link]} onPress={() => setMode('choose')}>
                    <Text style={styles.linkText}>Back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Sign in</Text>
            <TouchableOpacity style={[styles.button, styles.primary]} onPress={loginWithGoogle} disabled={loading}>
                <Text style={styles.buttonText}>{loading ? 'Opening...' : 'Continue with Google'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.link]} onPress={() => setMode('choose')}>
                <Text style={styles.linkText}>Back</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
        backgroundColor: '#F5F5F5',
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 14,
        opacity: 0.8,
        marginBottom: 24,
    },
    input: {
        width: '100%',
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: 'white',
        marginBottom: 12,
        color: '#000',
    },
    button: {
        width: '100%',
        paddingVertical: 14,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 12,
    },
    primary: {backgroundColor: '#4CAF50'},
    secondary: {backgroundColor: '#4285F4'},
    buttonText: {color: 'white', fontWeight: 'bold'},
    link: {backgroundColor: 'transparent'},
    linkText: {color: '#4CAF50', fontWeight: 'bold'},
});


