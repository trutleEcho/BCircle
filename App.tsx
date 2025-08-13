import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import {View, Text, TouchableOpacity, StyleSheet, Image} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { createThemeFromConfig } from './utils/theme';

// Import screens
import DashboardScreen from './screens/DashboardScreen';
import MembersScreen from './screens/MembersScreen';
import BCEventsScreen from './screens/BCEventsScreen';
import SettingsScreen from './screens/SettingsScreen';

// Import types and utilities
import { RootStackParamList, MainTabParamList, AppConfig } from './types';
import { getAppConfig, saveAppConfig } from './utils/storage';
import AuthScreen from './screens/AuthScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createStackNavigator<RootStackParamList>();

// Tab icon component using Feather
const TabIcon = ({ name, color }: { name: string; focused: boolean; color: string }) => {
  const iconName = name === 'Dashboard' ? 'home' : name === 'Members' ? 'users' : 'activity';
  return (
    <View style={styles.tabIcon}>
      <Feather name={iconName as any} size={20} color={color} />
    </View>
  );
};

function MainTabs({ navigation }: { navigation: any }) {
  const [config, setConfig] = useState<AppConfig | null>(null);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const configData = await getAppConfig();
      setConfig(configData);
    } catch (error) {
      console.error('Error loading config:', error);
    }
  };

  if (!config) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  const tokens = createThemeFromConfig(config);
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color }) => (
          <TabIcon name={route.name} focused={focused} color={color} />
        ),
        tabBarActiveTintColor: tokens.colors.primary,
        tabBarInactiveTintColor: tokens.colors.mutedText,
        tabBarStyle: {
          backgroundColor: tokens.colors.card,
          borderTopColor: tokens.colors.border,
          paddingBottom: 6,
          paddingTop: 6,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        headerStyle: {
          backgroundColor: tokens.colors.primary,
        },
        headerTintColor: 'white',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
        headerRight: () => config.features.settings ? (
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation.navigate('Settings')}
          >
            <Feather name="settings" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        ) : null,
      })}
    >
      {config.features.dashboard && (
          <Tab.Screen
              name="Dashboard"
              component={DashboardScreen}
              options={{
                  title: 'Dashboard',
                  headerTitle: () => (
                      <>
                          <View style={{flexDirection: 'row', alignItems: 'center'}}>
                              <Image
                                  source={require('./assets/splash-icon.png')}
                                  style={{ width: 40, height: 40 }}
                                  resizeMode="contain"
                              />
                              <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' }}>BCircle</Text>
                          </View>
                      </>
                  ),
                  headerTitleAlign: 'center', // optional
              }}
          />
      )
      }
      
      {config.features.members && (
        <Tab.Screen
          name="Members"
          component={MembersScreen}
          options={{
            title: 'Members',
            headerTitle: 'Group Members',
          }}
        />
      )}
      
      {config.features.bcEvents && (
        <Tab.Screen
          name="BCEvents"
          component={BCEventsScreen}
          options={{
            title: 'BC Events',
            headerTitle: 'BC Cycles',
          }}
        />
      )}
    </Tab.Navigator>
  );
}

export default function App() {
  const [config, setConfig] = useState<AppConfig | null>(null);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const configData = await getAppConfig();
      // initialize unknown to guest until login completes
      if (!configData.auth) {
        configData.auth = { mode: 'unknown', userId: null, email: null };
      }
      if (!configData.guest) {
        configData.guest = { isUnlocked: false, passwordSet: false };
      }
      setConfig(configData);
    } catch (error) {
      console.error('Error loading config:', error);
    }
  };

  if (!config) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Initializing BC Groups App...</Text>
      </View>
    );
  }

  const tokens = createThemeFromConfig(config);
  return (
    <NavigationContainer>
      <StatusBar style="light" backgroundColor={tokens.colors.primary} />
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: tokens.colors.primary,
          },
          headerTintColor: 'white',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >
        {config.auth?.mode === 'registered' || config.auth?.mode === 'guest' ? (
          <Stack.Screen
            name="Main"
            options={({ navigation }) => ({
              headerShown: false,
            })}
          >
            {(props) => <MainTabs navigation={props.navigation} />}
          </Stack.Screen>
        ) : (
          <Stack.Screen
            name="Auth"
            options={{ headerShown: false }}
          >
            {(props) => (
              <AuthScreen
                onAuthChange={async (next) => {
                  const nextConfig: AppConfig = { ...config, auth: next.auth, guest: next.guest } as AppConfig;
                  await saveAppConfig(nextConfig);
                  setConfig(nextConfig);
                }}
              />
            )}
          </Stack.Screen>
        )}
        
        {config.features.settings && (
          <Stack.Screen
            name="Settings"
            component={SettingsScreen}
            options={({ navigation }) => ({
              title: 'Settings',
              headerLeft: () => (
                <TouchableOpacity
                  style={styles.headerButton}
                  onPress={() => navigation.goBack()}
                >
                  <Feather name="chevron-left" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              ),
            })}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    fontSize: 18,
    color: '#666',
    marginTop: 16,
  },
  tabIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconText: {
    fontSize: 20,
  },
  headerButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});

