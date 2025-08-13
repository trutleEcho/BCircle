import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getMembers, addMember, updateMember, deleteMember, getAppConfig, generateId } from '../utils/storage';
import { Member, AppConfig } from '../types';
import ConfirmDialog from '../components/ConfirmDialog';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { createThemeFromConfig } from '../utils/theme';
import { Feather } from '@expo/vector-icons';

export default function MembersScreen() {
  const [members, setMembers] = useState<Member[]>([]);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
  });

  const [confirmVisible, setConfirmVisible] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState('');
  const [onConfirmAction, setOnConfirmAction] = useState<(() => void) | null>(null);

  const loadData = async () => {
    try {
      const [membersData, configData] = await Promise.all([
        getMembers(),
        getAppConfig(),
      ]);
      setMembers(membersData);
      setConfig(configData);
    } catch (error) {
      console.error('Error loading members data:', error);
      Alert.alert('Error', 'Failed to load members data');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const openAddModal = () => {
    if ((config?.auth?.mode === 'guest' || config?.auth?.mode === 'unknown') && members.length >= 10) {
      Alert.alert('Guest Limit', 'Guest mode allows only up to 10 members');
      return;
    }
    setEditingMember(null);
    setFormData({ name: '', phone: '' });
    setModalVisible(true);
  };

  const openEditModal = (member: Member) => {
    setEditingMember(member);
    setFormData({ name: member.name, phone: member.phone });
    setModalVisible(true);
  };

  const confirmDeleteMember = (member: Member) => {
    setConfirmMessage(`Delete member "${member.name}"? This cannot be undone.`);
    setOnConfirmAction(() => async () => {
      try {
        await deleteMember(member.id);
        await loadData();
      } catch (e) {
        Alert.alert('Error', 'Failed to delete member');
      } finally {
        setConfirmVisible(false);
      }
    });
    setConfirmVisible(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter a name');
      return;
    }

    try {
      if (editingMember) {
        const updatedMember: Member = {
          ...editingMember,
          name: formData.name.trim(),
          phone: formData.phone.trim(),
        };
        await updateMember(updatedMember);
      } else {
        const newMember: Member = {
          id: generateId(),
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          joinedDate: new Date().toISOString().split('T')[0],
        };
        await addMember(newMember);
      }
      
      await loadData();
      setModalVisible(false);
      Alert.alert('Success', editingMember ? 'Member updated successfully' : 'Member added successfully');
    } catch (error: any) {
      console.error('Error saving member:', error);
      if (String(error?.message || '').startsWith('GuestLimit')) {
        Alert.alert('Guest Limit', error.message);
      } else {
        Alert.alert('Error', 'Failed to save member');
      }
    }
  };

  const renderMember = ({ item }: { item: Member }) => {
    const t = createThemeFromConfig(config || undefined);
    return (
      <View style={[styles.memberCard, { borderColor: t.colors.border, backgroundColor: t.colors.card }]}>
        <View style={styles.memberInfo}>
          <Text style={[styles.memberName, { color: t.colors.text }]}>
            {item.name}
          </Text>
          <Text style={[styles.memberPhone, { color: t.colors.text }]}>
            {item.phone}
          </Text>
          <Text style={[styles.memberDate, { color: t.colors.mutedText }]}>Joined: {new Date(item.joinedDate).toLocaleDateString()}</Text>
        </View>
        <View style={styles.cardActions}>
          <TouchableOpacity style={[styles.iconBtn, { backgroundColor: t.colors.info }]} onPress={() => openEditModal(item)}>
            <Feather name="edit" color="#fff" size={16} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.iconBtn, { backgroundColor: t.colors.danger }]} onPress={() => confirmDeleteMember(item)}>
            <Feather name="trash" color="#fff" size={16} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: config?.theme.backgroundColor }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: config?.theme.textColor }]}>Members ({members.length})</Text>
        <Button title="Add Member" onPress={openAddModal} config={config} />
      </View>

      <FlatList
        data={members}
        renderItem={renderMember}
        keyExtractor={item => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: config?.theme.textColor }]}>
              No members added yet
            </Text>
          </View>
        }
      />

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: 'rgba(255,255,255,0.92)', borderColor: '#E5E7EB', borderWidth: 1 }] }>
            <Text style={[styles.modalTitle, { color: config?.theme.textColor }]}>
              {editingMember ? 'Edit Member' : 'Add New Member'}
            </Text>

            <Input
              config={config}
              placeholder="Full Name"
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
            />

            <Input
              config={config}
              placeholder="Phone Number"
              value={formData.phone}
              onChangeText={(text) => setFormData({ ...formData, phone: text })}
              keyboardType="phone-pad"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={() => setModalVisible(false)}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, { backgroundColor: config?.theme.primaryColor }]} onPress={handleSave}>
                <Text style={styles.modalButtonText}>{editingMember ? 'Update' : 'Add'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <ConfirmDialog
        visible={confirmVisible}
        title="Confirm Delete"
        message={confirmMessage}
        onCancel={() => setConfirmVisible(false)}
        onConfirm={() => onConfirmAction && onConfirmAction()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  addButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  memberCard: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 16,
    borderRadius: 14,
    marginBottom: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
  },
  cardBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  iconBtn: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBtn: { backgroundColor: '#3B82F6' },
  deleteBtn: { backgroundColor: '#EF4444' },
  cardBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  memberPhone: {
    fontSize: 14,
    marginBottom: 4,
  },
  memberDate: {
    fontSize: 12,
    opacity: 0.7,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.7,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '92%',
    padding: 20,
    borderRadius: 16,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    backgroundColor: 'white',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#666',
  },
  modalButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

