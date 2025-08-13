import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppConfig, Member, BCEvent, Theme, Features, About } from '../types';

// Storage keys
const STORAGE_KEYS = {
  APP_CONFIG: 'app_config',
  MEMBERS: 'members',
  BC_EVENTS: 'bc_events',
};

// Default configuration
const DEFAULT_CONFIG: AppConfig = {
  appName: 'BC Groups Manager',
  groupName: 'My BC Group',
  theme: {
    primaryColor: '#315B2E',
    secondaryColor: '#68C162',
    backgroundColor: '#F7FAF7',
    textColor: '#1F2937',
  },
  features: {
    dashboard: true,
    members: true,
    bcEvents: true,
    settings: true,
  },
  about: {
    description: 'Offline-first app for managing BC (Bisi Committee) groups in rural communities.',
  },
  auth: { mode: 'unknown', userId: null, email: null },
  guest: { isUnlocked: false, passwordSet: false },
};

// App Config operations
export const getAppConfig = async (): Promise<AppConfig> => {
  try {
    const config = await AsyncStorage.getItem(STORAGE_KEYS.APP_CONFIG);
    return config ? JSON.parse(config) : DEFAULT_CONFIG;
  } catch (error) {
    console.error('Error getting app config:', error);
    return DEFAULT_CONFIG;
  }
};

export const saveAppConfig = async (config: AppConfig): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.APP_CONFIG, JSON.stringify(config));
  } catch (error) {
    console.error('Error saving app config:', error);
    throw error;
  }
};

// Members operations
export const getMembers = async (): Promise<Member[]> => {
  try {
    const members = await AsyncStorage.getItem(STORAGE_KEYS.MEMBERS);
    return members ? JSON.parse(members) : [];
  } catch (error) {
    console.error('Error getting members:', error);
    return [];
  }
};

export const saveMembers = async (members: Member[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members));
  } catch (error) {
    console.error('Error saving members:', error);
    throw error;
  }
};

export const addMember = async (member: Member): Promise<void> => {
  try {
    const [members, config] = await Promise.all([getMembers(), getAppConfig()]);
    // Enforce guest restriction: max 10 members offline when guest
    if ((config.auth?.mode === 'guest' || config.auth?.mode === 'unknown') && members.length >= 10) {
      throw new Error('GuestLimit: Maximum 10 members allowed in guest mode');
    }
    members.push(member);
    await saveMembers(members);
  } catch (error) {
    console.error('Error adding member:', error);
    throw error;
  }
};

export const updateMember = async (updatedMember: Member): Promise<void> => {
  try {
    const members = await getMembers();
    const index = members.findIndex(m => m.id === updatedMember.id);
    if (index !== -1) {
      members[index] = updatedMember;
      await saveMembers(members);
    }
  } catch (error) {
    console.error('Error updating member:', error);
    throw error;
  }
};

export const deleteMember = async (memberId: string): Promise<void> => {
  try {
    const members = await getMembers();
    const filteredMembers = members.filter(m => m.id !== memberId);
    await saveMembers(filteredMembers);
  } catch (error) {
    console.error('Error deleting member:', error);
    throw error;
  }
};

// BC Events operations
export const getBCEvents = async (): Promise<BCEvent[]> => {
  try {
    const events = await AsyncStorage.getItem(STORAGE_KEYS.BC_EVENTS);
    return events ? JSON.parse(events) : [];
  } catch (error) {
    console.error('Error getting BC events:', error);
    return [];
  }
};

export const saveBCEvents = async (events: BCEvent[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.BC_EVENTS, JSON.stringify(events));
  } catch (error) {
    console.error('Error saving BC events:', error);
    throw error;
  }
};

export const addBCEvent = async (event: BCEvent): Promise<void> => {
  try {
    const [events, config] = await Promise.all([getBCEvents(), getAppConfig()]);
    // Enforce guest restriction: max 1 event offline when guest
    if ((config.auth?.mode === 'guest' || config.auth?.mode === 'unknown') && events.length >= 1) {
      throw new Error('GuestLimit: Only one BC event allowed in guest mode');
    }
    events.push(event);
    await saveBCEvents(events);
  } catch (error) {
    console.error('Error adding BC event:', error);
    throw error;
  }
};

export const updateBCEvent = async (updatedEvent: BCEvent): Promise<void> => {
  try {
    const events = await getBCEvents();
    const index = events.findIndex(e => e.id === updatedEvent.id);
    if (index !== -1) {
      events[index] = updatedEvent;
      await saveBCEvents(events);
    }
  } catch (error) {
    console.error('Error updating BC event:', error);
    throw error;
  }
};

export const deleteBCEvent = async (eventId: string): Promise<void> => {
  try {
    const events = await getBCEvents();
    const filteredEvents = events.filter(e => e.id !== eventId);
    await saveBCEvents(filteredEvents);
  } catch (error) {
    console.error('Error deleting BC event:', error);
    throw error;
  }
};

// Utility functions
export const generateId = (): string => {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
};

export const clearAllData = async (): Promise<void> => {
  try {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.APP_CONFIG,
      STORAGE_KEYS.MEMBERS,
      STORAGE_KEYS.BC_EVENTS,
    ]);
  } catch (error) {
    console.error('Error clearing all data:', error);
    throw error;
  }
};

// Guest password storage (local-only)
const GUEST_PASSWORD_KEY = 'kush';

export const getGuestPasswordHash = async (): Promise<string | null> => {
  return GUEST_PASSWORD_KEY
};

export const clearGuestPassword = async (): Promise<void> => {
  await AsyncStorage.removeItem(GUEST_PASSWORD_KEY);
};

