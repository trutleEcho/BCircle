import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { getAppConfig, saveAppConfig, clearAllData } from '../utils/storage';
import { AppConfig, Theme, Features } from '../types';

export default function SettingsScreen() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const configData = await getAppConfig();
      setConfig(configData);
    } catch (error) {
      console.error('Error loading config:', error);
      Alert.alert('Error', 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!config) return;

    setSaving(true);
    try {
      await saveAppConfig(config);
      Alert.alert('Success', 'Settings saved successfully');
    } catch (error) {
      console.error('Error saving config:', error);
      Alert.alert('Error', 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'Are you sure you want to clear all data? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All Data',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearAllData();
              await loadConfig();
              Alert.alert('Success', 'All data cleared successfully');
            } catch (error) {
              console.error('Error clearing data:', error);
              Alert.alert('Error', 'Failed to clear data');
            }
          },
        },
      ]
    );
  };

  const updateConfig = (updates: Partial<AppConfig>) => {
    if (!config) return;
    setConfig({ ...config, ...updates });
  };

  const updateTheme = (updates: Partial<Theme>) => {
    if (!config) return;
    setConfig({ ...config, theme: { ...config.theme, ...updates } });
  };

  const updateFeatures = (updates: Partial<Features>) => {
    if (!config) return;
    setConfig({ ...config, features: { ...config.features, ...updates } });
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.loadingText}>Loading settings...</Text>
      </View>
    );
  }

  if (!config) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>Failed to load settings</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: config.theme.backgroundColor }]}> 
      <View style={styles.header}>
        <Text style={[styles.title, { color: config.theme.textColor }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: config.theme.textColor }]}>Customize your group and appearance</Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: config.theme.textColor }]}>Group</Text>
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: config.theme.textColor }]}>Group Name</Text>
          <TextInput
            style={[styles.input, { borderColor: config.theme.primaryColor }]}
            value={config.groupName}
            onChangeText={(text) => updateConfig({ groupName: text })}
            placeholder="Enter group name"
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: config.theme.textColor }]}>About Description</Text>
          <TextInput
            style={[styles.input, styles.textArea, { borderColor: config.theme.primaryColor }]}
            value={config.about.description}
            onChangeText={(text) => updateConfig({ about: { description: text } })}
            placeholder="Enter app description"
            placeholderTextColor="#999"
            multiline
            numberOfLines={3}
          />
        </View>
      </View>

      {/*<View style={styles.section}>*/}
      {/*  <Text style={[styles.sectionTitle, { color: config.theme.textColor }]}>Theme</Text>*/}

      {/*  <View style={styles.themePreviewRow}>*/}
      {/*    <View style={[styles.colorPreview, { backgroundColor: config.theme.primaryColor }]} />*/}
      {/*    <Text style={[styles.previewLabel, { color: config.theme.textColor }]}>Primary</Text>*/}
      {/*    <View style={[styles.colorPreview, { backgroundColor: config.theme.secondaryColor }]} />*/}
      {/*    <Text style={[styles.previewLabel, { color: config.theme.textColor }]}>Secondary</Text>*/}
      {/*    <View style={[styles.colorPreview, { backgroundColor: config.theme.backgroundColor, borderWidth: 1, borderColor: '#ddd' }]} />*/}
      {/*    <Text style={[styles.previewLabel, { color: config.theme.textColor }]}>Background</Text>*/}
      {/*    <View style={[styles.colorPreview, { backgroundColor: config.theme.textColor }]} />*/}
      {/*    <Text style={[styles.previewLabel, { color: config.theme.textColor }]}>Text</Text>*/}
      {/*  </View>*/}

      {/*  <View style={styles.inputRow}>*/}
      {/*    <View style={styles.inputGroupHalf}>*/}
      {/*      <Text style={[styles.label, { color: config.theme.textColor }]}>Primary Color</Text>*/}
      {/*      <TextInput*/}
      {/*        style={[styles.input, { borderColor: config.theme.primaryColor }]}*/}
      {/*        value={config.theme.primaryColor}*/}
      {/*        onChangeText={(text) => updateTheme({ primaryColor: text })}*/}
      {/*        placeholder="#4CAF50"*/}
      {/*        placeholderTextColor="#999"*/}
      {/*      />*/}
      {/*    </View>*/}
      {/*    <View style={styles.inputGroupHalf}>*/}
      {/*      <Text style={[styles.label, { color: config.theme.textColor }]}>Secondary Color</Text>*/}
      {/*      <TextInput*/}
      {/*        style={[styles.input, { borderColor: config.theme.primaryColor }]}*/}
      {/*        value={config.theme.secondaryColor}*/}
      {/*        onChangeText={(text) => updateTheme({ secondaryColor: text })}*/}
      {/*        placeholder="#FFC107"*/}
      {/*        placeholderTextColor="#999"*/}
      {/*      />*/}
      {/*    </View>*/}
      {/*  </View>*/}

      {/*  <View style={styles.inputRow}>*/}
      {/*    <View style={styles.inputGroupHalf}>*/}
      {/*      <Text style={[styles.label, { color: config.theme.textColor }]}>Background Color</Text>*/}
      {/*      <TextInput*/}
      {/*        style={[styles.input, { borderColor: config.theme.primaryColor }]}*/}
      {/*        value={config.theme.backgroundColor}*/}
      {/*        onChangeText={(text) => updateTheme({ backgroundColor: text })}*/}
      {/*        placeholder="#F5F5F5"*/}
      {/*        placeholderTextColor="#999"*/}
      {/*      />*/}
      {/*    </View>*/}
      {/*    <View style={styles.inputGroupHalf}>*/}
      {/*      <Text style={[styles.label, { color: config.theme.textColor }]}>Text Color</Text>*/}
      {/*      <TextInput*/}
      {/*        style={[styles.input, { borderColor: config.theme.primaryColor }]}*/}
      {/*        value={config.theme.textColor}*/}
      {/*        onChangeText={(text) => updateTheme({ textColor: text })}*/}
      {/*        placeholder="#212121"*/}
      {/*        placeholderTextColor="#999"*/}
      {/*      />*/}
      {/*    </View>*/}
      {/*  </View>*/}
      {/*</View>*/}

      {/*<View style={styles.section}>*/}
      {/*  <Text style={[styles.sectionTitle, { color: config.theme.textColor }]}>Features</Text>*/}
      {/*  <View style={styles.toggleRow}>*/}
      {/*    <Text style={[styles.toggleLabel, { color: config.theme.textColor }]}>Dashboard</Text>*/}
      {/*    <Switch*/}
      {/*      value={config.features.dashboard}*/}
      {/*      onValueChange={(v) => updateFeatures({ dashboard: v })}*/}
      {/*      trackColor={{ false: '#bbb', true: config.theme.primaryColor }}*/}
      {/*      thumbColor={'#fff'}*/}
      {/*    />*/}
      {/*  </View>*/}
      {/*  <View style={styles.toggleRow}>*/}
      {/*    <Text style={[styles.toggleLabel, { color: config.theme.textColor }]}>Members</Text>*/}
      {/*    <Switch*/}
      {/*      value={config.features.members}*/}
      {/*      onValueChange={(v) => updateFeatures({ members: v })}*/}
      {/*      trackColor={{ false: '#bbb', true: config.theme.primaryColor }}*/}
      {/*      thumbColor={'#fff'}*/}
      {/*    />*/}
      {/*  </View>*/}
      {/*  <View style={styles.toggleRow}>*/}
      {/*    <Text style={[styles.toggleLabel, { color: config.theme.textColor }]}>BC Events</Text>*/}
      {/*    <Switch*/}
      {/*      value={config.features.bcEvents}*/}
      {/*      onValueChange={(v) => updateFeatures({ bcEvents: v })}*/}
      {/*      trackColor={{ false: '#bbb', true: config.theme.primaryColor }}*/}
      {/*      thumbColor={'#fff'}*/}
      {/*    />*/}
      {/*  </View>*/}
      {/*  <View style={styles.toggleRow}>*/}
      {/*    <Text style={[styles.toggleLabel, { color: config.theme.textColor }]}>Settings</Text>*/}
      {/*    <Switch*/}
      {/*      value={config.features.settings}*/}
      {/*      onValueChange={(v) => updateFeatures({ settings: v })}*/}
      {/*      trackColor={{ false: '#bbb', true: config.theme.primaryColor }}*/}
      {/*      thumbColor={'#fff'}*/}
      {/*    />*/}
      {/*  </View>*/}
      {/*</View>*/}

      <View style={styles.section}>
        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: config.theme.primaryColor }]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>
            {saving ? 'Saving...' : 'Save Settings'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.dangerButton]}
          onPress={handleClearData}
        >
          <Text style={styles.dangerButtonText}>Clear All Data</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: config.theme.textColor }]}> 
          BC Groups Offline App v1.0.0
        </Text>
        <Text style={[styles.footerText, { color: config.theme.textColor }]}> 
          Made by <Text style={{ color: config.theme.primaryColor }}>@Pradyumna Tanksali 👨‍💻</Text>
        </Text>
        <Text style={[styles.footerText, { color: config.theme.textColor }]}>
          Contact me at <Text style={{ color: config.theme.primaryColor }}>+91 9175395577</Text>
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#666',
  },
  errorText: {
    fontSize: 18,
    color: '#f44336',
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 4,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputGroupHalf: {
    marginBottom: 16,
    width: '48%',
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'white',
    fontSize: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  themePreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  colorPreview: {
    width: 20,
    height: 20,
    borderRadius: 4,
    marginRight: 6,
  },
  previewLabel: {
    fontSize: 12,
    marginRight: 12,
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  toggleLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  saveButton: {
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  dangerButton: {
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#f44336',
  },
  dangerButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  footerText: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 4,
  },
});

