import React, {useState, useCallback} from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    TextInput,
    Alert,
    Modal,
    RefreshControl, ScrollView,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {
    getBCEvents,
    addBCEvent,
    updateBCEvent,
    deleteBCEvent,
    getMembers,
    getAppConfig,
    generateId,
} from '../utils/storage';
import {BCEvent, AppConfig, Member} from '../types';
import ConfirmDialog from '../components/ConfirmDialog';
import {exportBCEventToCSV, exportBCEventToPDF} from '../utils/export';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import {createThemeFromConfig} from '../utils/theme';
import {Feather, Octicons} from '@expo/vector-icons';

export default function BCEventsScreen() {
    const [bcEvents, setBCEvents] = useState<BCEvent[]>([]);
    const [config, setConfig] = useState<AppConfig | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingEvent, setEditingEvent] = useState<BCEvent | null>(null);
    const [formData, setFormData] = useState({
        title: '',
        monthlyContribution: '',
        totalMembers: '',
    });

    // Members for selections
    const [members, setMembers] = useState<Member[]>([]);

    // Manage (per-event) modal state
    const [manageModalVisible, setManageModalVisible] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<BCEvent | null>(null);
    const [manageActiveTab, setManageActiveTab] = useState<'winner' | 'payment'>('payment');
    const [editingWinnerIdx, setEditingWinnerIdx] = useState<number | null>(null);
    const [editingPaymentIdx, setEditingPaymentIdx] = useState<number | null>(null);
    const [winnerForm, setWinnerForm] = useState({
        date: new Date().toISOString().split('T')[0],
        winnerMemberId: '',
    });
    const [paymentForm, setPaymentForm] = useState({
        memberId: '',
        month: '',
        amountPaid: '',
        paidOn: new Date().toISOString().split('T')[0],
    });

    // UI: expanded details per event
    const [expandedEventIds, setExpandedEventIds] = useState<string[]>([]);
    const [confirmVisible, setConfirmVisible] = useState(false);
    const [confirmMessage, setConfirmMessage] = useState('');
    const [onConfirmAction, setOnConfirmAction] = useState<(() => void) | null>(null);

    const toggleExpanded = (eventId: string) => {
        setExpandedEventIds((prev) =>
            prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId]
        );
    };

    const getMemberNameById = (memberId: string) => {
        const m = members.find((mm) => mm.id === memberId);
        return m ? m.name : 'Unknown Member';
    };

    const loadData = async () => {
        try {
            const [eventsData, configData, membersData] = await Promise.all([
                getBCEvents(),
                getAppConfig(),
                getMembers(),
            ]);
            setBCEvents(eventsData);
            setConfig(configData);
            setMembers(membersData);
        } catch (error) {
            console.error('Error loading BC events data:', error);
            Alert.alert('Error', 'Failed to load BC events data');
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
        if ((config?.auth?.mode === 'guest' || config?.auth?.mode === 'unknown') && bcEvents.length >= 1) {
            Alert.alert('Guest Limit', 'Only one BC event can be created in guest mode');
            return;
        }
        setEditingEvent(null);
        setFormData({title: '', monthlyContribution: '', totalMembers: ''});
        setModalVisible(true);
    };

    const openEditModal = (event: BCEvent) => {
        setEditingEvent(event);
        setFormData({
            title: event.title,
            monthlyContribution: String(event.monthlyContribution),
            totalMembers: String(event.totalMembers),
        });
        setModalVisible(true);
    };

    const openManageModal = (event: BCEvent) => {
        setSelectedEvent(event);
        setManageActiveTab('payment');
        setEditingWinnerIdx(null);
        setEditingPaymentIdx(null);
        setWinnerForm({
            date: new Date().toISOString().split('T')[0],
            winnerMemberId: '',
        });
        setPaymentForm({
            memberId: '',
            month: String(event.winners.length + 1),
            amountPaid: String(event.monthlyContribution),
            paidOn: new Date().toISOString().split('T')[0],
        });
        setManageModalVisible(true);
    };

    const confirmDeleteEvent = (event: BCEvent) => {
        setConfirmMessage(`Delete BC Event "${event.title}"? This cannot be undone.`);
        setOnConfirmAction(() => async () => {
            try {
                await deleteBCEvent(event.id);
                await loadData();
            } catch (e) {
                Alert.alert('Error', 'Failed to delete event');
            } finally {
                setConfirmVisible(false);
            }
        });
        setConfirmVisible(true);
    };

    const onEditWinner = (event: BCEvent, idx: number) => {
        setSelectedEvent(event);
        setManageActiveTab('winner');
        const w = event.winners[idx];
        setWinnerForm({
            date: new Date(event.startDate).toISOString().split('T')[0],
            winnerMemberId: w.winnerMemberId,
        });
        setEditingWinnerIdx(idx);
        setManageModalVisible(true);
    };

    const onDeleteWinner = (event: BCEvent, idx: number) => {
        setConfirmMessage(`Remove winner for month ${event.winners[idx].month}?`);
        setOnConfirmAction(() => async () => {
            try {
                const updated: BCEvent = {
                    ...event,
                    winners: event.winners.filter((_, i) => i !== idx),
                };
                await updateBCEvent(updated);
                await loadData();
            } catch (e) {
                Alert.alert('Error', 'Failed to remove winner');
            } finally {
                setConfirmVisible(false);
            }
        });
        setConfirmVisible(true);
    };

    const onEditPayment = (event: BCEvent, idx: number) => {
        setSelectedEvent(event);
        setManageActiveTab('payment');
        const p = event.payments[idx];
        setPaymentForm({
            memberId: p.memberId,
            month: String(p.month),
            amountPaid: String(p.amountPaid),
            paidOn: p.paidOn,
        });
        setEditingPaymentIdx(idx);
        setManageModalVisible(true);
    };

    const onDeletePayment = (event: BCEvent, idx: number) => {
        setConfirmMessage(`Delete payment for month ${event.payments[idx].month}?`);
        setOnConfirmAction(() => async () => {
            try {
                const updated: BCEvent = {
                    ...event,
                    payments: event.payments.filter((_, i) => i !== idx),
                };
                await updateBCEvent(updated);
                await loadData();
            } catch (e) {
                Alert.alert('Error', 'Failed to delete payment');
            } finally {
                setConfirmVisible(false);
            }
        });
        setConfirmVisible(true);
    };

    const handleSave = async () => {
        if (!formData.title.trim()) {
            Alert.alert('Error', 'Please enter a title');
            return;
        }

        if (!formData.monthlyContribution.trim() || isNaN(Number(formData.monthlyContribution))) {
            Alert.alert('Error', 'Please enter a valid monthly contribution amount');
            return;
        }

        if (!formData.totalMembers.trim() || isNaN(Number(formData.totalMembers))) {
            Alert.alert('Error', 'Please enter a valid number of members');
            return;
        }

        try {
            if (editingEvent) {
                const updatedEvent: BCEvent = {
                    ...editingEvent,
                    title: formData.title.trim(),
                    monthlyContribution: Number(formData.monthlyContribution),
                    totalMembers: Number(formData.totalMembers),
                };
                await updateBCEvent(updatedEvent);
            } else {
                const newEvent: BCEvent = {
                    id: generateId(),
                    title: formData.title.trim(),
                    startDate: new Date().toISOString().split('T')[0],
                    status: 'ongoing',
                    monthlyContribution: Number(formData.monthlyContribution),
                    totalMembers: Number(formData.totalMembers),
                    winners: [],
                    payments: [],
                };
                await addBCEvent(newEvent);
            }

            await loadData();
            setModalVisible(false);
            Alert.alert('Success', editingEvent ? 'BC Event updated successfully' : 'BC Event created successfully');
        } catch (error: any) {
            console.error('Error saving BC event:', error);
            if (String(error?.message || '').startsWith('GuestLimit')) {
                Alert.alert('Guest Limit', error.message);
            } else {
                Alert.alert('Error', 'Failed to save BC event');
            }
        }
    };

    const toggleEventStatus = async (event: BCEvent) => {
        const newStatus = event.status === 'ongoing' ? 'completed' : 'ongoing';
        try {
            const updatedEvent: BCEvent = {...event, status: newStatus};
            await updateBCEvent(updatedEvent);
            await loadData();
            Alert.alert('Success', `BC Event marked as ${newStatus}`);
        } catch (error) {
            console.error('Error updating event status:', error);
            Alert.alert('Error', 'Failed to update event status');
        }
    };

    const computeCycleMonthFromDate = (event: BCEvent, dateStr: string): number => {
        try {
            const start = new Date(event.startDate);
            const chosen = new Date(dateStr);
            const months = (chosen.getFullYear() - start.getFullYear()) * 12 + (chosen.getMonth() - start.getMonth());
            const cycle = months + 1;
            return cycle < 1 ? 1 : cycle;
        } catch (e) {
            return event.winners.length + 1;
        }
    };

    const handleSaveWinner = async () => {
        if (!selectedEvent) return;
        if (!winnerForm.winnerMemberId) {
            Alert.alert('Error', 'Please select a winner');
            return;
        }
        if (!winnerForm.date) {
            Alert.alert('Error', 'Please enter a date');
            return;
        }

        const computedMonth = computeCycleMonthFromDate(selectedEvent, winnerForm.date);
        const month = editingWinnerIdx !== null ? selectedEvent.winners[editingWinnerIdx].month : computedMonth;
        const amount = selectedEvent.totalMembers * selectedEvent.monthlyContribution;

        let winners = selectedEvent.winners.slice();
        if (editingWinnerIdx !== null) {
            winners[editingWinnerIdx] = {month, winnerMemberId: winnerForm.winnerMemberId, amount};
        } else {
            winners = [
                ...selectedEvent.winners,
                {month, winnerMemberId: winnerForm.winnerMemberId, amount},
            ];
        }

        const updated: BCEvent = {...selectedEvent, winners};

        try {
            await updateBCEvent(updated);
            await loadData();
            setSelectedEvent(updated);
            setEditingWinnerIdx(null);
            Alert.alert('Success', 'Winner recorded');
            setManageModalVisible(false);
        } catch (error) {
            console.error('Error saving winner:', error);
            Alert.alert('Error', 'Failed to save winner');
        }
    };

    const handleSavePayment = async () => {
        if (!selectedEvent) return;
        if (!paymentForm.memberId) {
            Alert.alert('Error', 'Please select a member');
            return;
        }
        if (!paymentForm.month || isNaN(Number(paymentForm.month))) {
            Alert.alert('Error', 'Please enter a valid month number');
            return;
        }
        if (!paymentForm.amountPaid || isNaN(Number(paymentForm.amountPaid))) {
            Alert.alert('Error', 'Please enter a valid amount');
            return;
        }
        if (!paymentForm.paidOn) {
            Alert.alert('Error', 'Please enter a paid on date');
            return;
        }

        let payments = selectedEvent.payments.slice();
        const newPayment = {
            month: Number(paymentForm.month),
            memberId: paymentForm.memberId,
            amountPaid: Number(paymentForm.amountPaid),
            paidOn: paymentForm.paidOn,
        };
        if (editingPaymentIdx !== null) {
            payments[editingPaymentIdx] = newPayment;
        } else {
            payments = [...payments, newPayment];
        }

        const updated: BCEvent = {...selectedEvent, payments};

        try {
            await updateBCEvent(updated);
            await loadData();
            setSelectedEvent(updated);
            setEditingPaymentIdx(null);
            Alert.alert('Success', 'Payment recorded');
            setManageModalVisible(false);
        } catch (error) {
            console.error('Error saving payment:', error);
            Alert.alert('Error', 'Failed to save payment');
        }
    };

    const renderEvent = ({item}: { item: BCEvent }) => {
        const tokens = createThemeFromConfig(config || undefined);
        const monthsCompleted = item.winners.length;
        const totalMonths = Math.max(1, item.totalMembers);
        const progress = Math.min(1, Math.max(0, monthsCompleted / totalMonths));
        const totalPotPerCycle = item.totalMembers * item.monthlyContribution;
        const totalPaymentsAmount = item.payments.reduce((sum, p) => sum + (p.amountPaid || 0), 0);
        const isExpanded = expandedEventIds.includes(item.id);

        return (
            <View style={[styles.eventCard, {borderColor: tokens.colors.border}]}>
                <View style={styles.eventHeader}>
                    <Text style={[styles.eventTitle, {color: tokens.colors.text}]}>
                        {item.title}
                    </Text>
                    <View style={[
                        styles.statusBadge,
                        {backgroundColor: item.status === 'ongoing' ? tokens.colors.primary : '#666'}
                    ]}>
                        <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
                    </View>
                </View>

                {/* Summary Row */}
                <View style={styles.summaryRow}>
                    <View style={styles.summaryChip}>
                        <Text style={styles.summaryChipText}>📅 {new Date(item.startDate).toLocaleDateString()}</Text>
                    </View>
                    <View style={styles.summaryChip}>
                        <Text style={styles.summaryChipText}>👥 {item.totalMembers}</Text>
                    </View>
                    <View style={styles.summaryChip}>
                        <Text style={styles.summaryChipText}>💵 ₹{item.monthlyContribution.toLocaleString()}</Text>
                    </View>
                    <View style={styles.summaryChip}>
                        <Text style={styles.summaryChipText}>🏆 {monthsCompleted}/{totalMonths}</Text>
                    </View>
                </View>

                {/* Progress */}
                <View style={styles.progressBarOuter}>
                    <View style={[styles.progressBarInner, {
                        width: `${(progress * 100).toFixed(0)}%` as unknown as number,
                        backgroundColor: tokens.colors.primary
                    }]}/>
                </View>
                <Text style={[styles.progressText, {color: tokens.colors.mutedText}]}>Cycle
                    progress: {(progress * 100).toFixed(0)}%</Text>

                {/* Quick Stats */}
                <View style={styles.quickStatsRow}>
                    <Text style={[styles.eventDetail, {color: tokens.colors.text}]}>Pot per month:
                        ₹{totalPotPerCycle.toLocaleString()}</Text>
                    <Text
                        style={[styles.eventDetail, {color: tokens.colors.text}]}>Payments: {item.payments.length} (₹{totalPaymentsAmount.toLocaleString()})</Text>
                </View>

                {/* Actions */}
                <View style={styles.actionGroups}>

                    {/* Management */}
                    <View style={styles.actionGroup}>
                        <Text style={styles.groupTitle}>Manage / Export</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={styles.actionRow}>
                            {item.status === 'ongoing' && (
                                <Button title="Add" onPress={() => openManageModal(item)}
                                        variant="ghost" icon={<Feather name="plus" size={14} color="black" />}/>
                            )}
                            {item.status === 'ongoing' && (
                                <Button title="Edit" onPress={() => openEditModal(item)}
                                        variant="ghost" icon={<Feather name="edit" size={14} color="black" />}/>
                            )}
                            <Button title="PDF" onPress={async () => {
                                await exportBCEventToPDF(item, members);
                                Alert.alert('Export', 'PDF exported');
                            }} variant="ghost" icon={<Feather name="download" size={14} color="black" />}/>
                            <Button title="CSV" onPress={async () => {
                                await exportBCEventToCSV(item, members);
                                Alert.alert('Export', 'CSV exported');
                            }} variant="ghost" icon={<Feather name="download" size={14} color="black" />}/>
                        </ScrollView>
                    </View>

                    {/* Status */}
                    <View style={styles.actionGroup}>
                        <Text style={styles.groupTitle}>Status</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={styles.actionRow}>
                            <Button title={item.status === 'ongoing' ? 'Complete' : 'Reopen'}
                                    onPress={() => toggleEventStatus(item)} variant="secondary" icon={item.status === 'ongoing' ? <Octicons name="issue-reopened" size={14} color="white" /> : <Feather name="check" size={14} color="white" />}/>
                            <Button title={'Delete'}
                                    onPress={() => confirmDeleteEvent(item)} variant="danger" icon={<Feather name="trash" size={14} color="white" />}/>
                        </ScrollView>
                    </View>


                    {/* View */}
                    <View style={styles.actionGroup}>
                        <Text style={styles.groupTitle}>Details</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={styles.actionRow}>
                            <Button title={isExpanded ? 'Hide Details' : 'Show Details'} variant="primary" icon={isExpanded ? <Feather name="chevron-up" size={14} color="white" /> : <Feather name="chevron-down" size={14} color="white" />} onPress={() => toggleExpanded(item.id)}/>
                        </ScrollView>
                    </View>
                </View>

                {isExpanded && (
                    <View style={styles.detailsContainer}>
                        <Text style={[styles.detailsTitle, {color: tokens.colors.text}]}>Details</Text>
                        <View style={styles.detailsSection}>
                            <Text style={[styles.detailsSectionTitle, {color: tokens.colors.text}]}>Winners</Text>
                            {item.winners.length === 0 ? (
                                <Text style={[styles.detailsEmpty, {color: tokens.colors.mutedText}]}>No winners
                                    recorded yet.</Text>
                            ) : (
                                item.winners
                                    .slice()
                                    .sort((a, b) => a.month - b.month)
                                    .map((w, wIdx) => (
                                        <View key={`${item.id}-winner-${w.month}-${wIdx}`} style={styles.detailsRow}>
                                            <Text
                                                style={[styles.detailsRowText, {color: tokens.colors.text}]}>Month {w.month}</Text>
                                            <Text
                                                style={[styles.detailsRowText, {color: tokens.colors.text}]}>Winner: {getMemberNameById(w.winnerMemberId)}</Text>
                                            <Text
                                                style={[styles.detailsRowText, {color: tokens.colors.text}]}>₹{w.amount.toLocaleString()}</Text>
                                            <View style={styles.rowActions}>
                                                <TouchableOpacity
                                                    style={[styles.smallBtn, {backgroundColor: '#3B82F6'}]}
                                                    onPress={() => onEditWinner(item, wIdx)}>
                                                    <Text style={styles.smallBtnText}>Edit</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    style={[styles.smallBtn, {backgroundColor: '#EF4444'}]}
                                                    onPress={() => onDeleteWinner(item, wIdx)}>
                                                    <Text style={styles.smallBtnText}>Delete</Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    ))
                            )}
                        </View>

                        <View style={styles.detailsSection}>
                            <Text style={[styles.detailsSectionTitle, {color: tokens.colors.text}]}>Payments</Text>
                            {item.payments.length === 0 ? (
                                <Text style={[styles.detailsEmpty, {color: tokens.colors.mutedText}]}>No payments
                                    recorded yet.</Text>
                            ) : (
                                item.payments
                                    .slice()
                                    .sort((a, b) => a.month - b.month)
                                    .map((p, idx) => (
                                        <View key={`${item.id}-payment-${idx}`} style={styles.detailsRow}>
                                            <Text
                                                style={[styles.detailsRowText, {color: tokens.colors.text}]}>Month {p.month}</Text>
                                            <Text
                                                style={[styles.detailsRowText, {color: tokens.colors.text}]}>{getMemberNameById(p.memberId)}</Text>
                                            <Text
                                                style={[styles.detailsRowText, {color: tokens.colors.text}]}>₹{p.amountPaid.toLocaleString()}</Text>
                                            <Text
                                                style={[styles.detailsRowText, {color: tokens.colors.mutedText}]}>{new Date(p.paidOn).toLocaleDateString()}</Text>
                                            <View style={styles.rowActions}>
                                                <TouchableOpacity
                                                    style={[styles.smallBtn, {backgroundColor: '#3B82F6'}]}
                                                    onPress={() => onEditPayment(item, idx)}>
                                                    <Text style={styles.smallBtnText}>Edit</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    style={[styles.smallBtn, {backgroundColor: '#EF4444'}]}
                                                    onPress={() => onDeletePayment(item, idx)}>
                                                    <Text style={styles.smallBtnText}>Delete</Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    ))
                            )}
                        </View>
                    </View>
                )}
            </View>
        );
    };

    return (
        <View style={[styles.container, {backgroundColor: config?.theme.backgroundColor}]}>
            <View style={styles.header}>
                <Text style={[styles.title, {color: config?.theme.textColor}]}>BC Events ({bcEvents.length})</Text>
                <Button title="New BC Event" onPress={openAddModal} config={config} icon={<Feather name="plus" size={16} color="#fff"/>}/>
            </View>

            <FlatList
                data={bcEvents}
                renderItem={renderEvent}
                keyExtractor={item => item.id}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh}/>
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={[styles.emptyText, {color: config?.theme.textColor}]}>
                            No BC events created yet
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
                    <View style={[styles.modalContent, {
                        backgroundColor: 'rgba(255,255,255,0.92)',
                        borderColor: '#E5E7EB',
                        borderWidth: 1
                    }]}>
                        <Text style={[styles.modalTitle, {color: config?.theme.textColor}]}>
                            {editingEvent ? 'Edit BC Event' : 'Create New BC Event'}
                        </Text>

                        <Input
                            config={config}
                            placeholder="Event Title"
                            value={formData.title}
                            onChangeText={(text) => setFormData({...formData, title: text})}
                        />

                        <Input
                            config={config}
                            placeholder="Monthly Contribution Amount"
                            value={formData.monthlyContribution}
                            onChangeText={(text) => setFormData({...formData, monthlyContribution: text})}
                            keyboardType="numeric"
                        />

                        <Input
                            config={config}
                            placeholder="Total Number of Members"
                            value={formData.totalMembers}
                            onChangeText={(text) => setFormData({...formData, totalMembers: text})}
                            keyboardType="numeric"
                        />

                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.cancelButton]}
                                onPress={() => setModalVisible(false)}
                            >
                                <Text style={styles.modalButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalButton, {backgroundColor: config?.theme.primaryColor}]}
                                onPress={handleSave}
                            >
                                <Text style={styles.modalButtonText}>
                                    {editingEvent ? 'Update' : 'Create'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Manage Event Modal: Winner and Payments */}
            <Modal
                visible={manageModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setManageModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, {
                        backgroundColor: 'rgba(255,255,255,0.92)',
                        borderColor: '#E5E7EB',
                        borderWidth: 1
                    }]}
                    >
                        <Text
                            style={[styles.modalTitle, {color: config?.theme.textColor}]}>Manage: {selectedEvent?.title}</Text>

                        <View style={styles.tabRow}>
                            <TouchableOpacity
                                style={[styles.tabButton, manageActiveTab === 'payment' ? {backgroundColor: config?.theme.primaryColor} : styles.tabButtonInactive]}
                                onPress={() => setManageActiveTab('payment')}
                            >
                                <Text style={styles.tabButtonText}>Add Payment</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.tabButton, manageActiveTab === 'winner' ? {backgroundColor: config?.theme.primaryColor} : styles.tabButtonInactive]}
                                onPress={() => setManageActiveTab('winner')}
                            >
                                <Text style={styles.tabButtonText}>Record Winner</Text>
                            </TouchableOpacity>
                        </View>

                        {manageActiveTab === 'winner' && selectedEvent && (
                            <View>
                                <TextInput
                                    style={[styles.input, {borderColor: config?.theme.primaryColor}]}
                                    placeholder="Date (YYYY-MM-DD)"
                                    value={winnerForm.date}
                                    onChangeText={(text) => setWinnerForm({...winnerForm, date: text})}
                                    placeholderTextColor="#999"
                                />

                                {/* Member selection list */}
                                <View style={styles.selectorContainer}>
                                    <Text style={[styles.selectorLabel, {color: config?.theme.textColor}]}>Select
                                        Winner</Text>
                                    <View style={styles.selectorGrid}>
                                        {members.map((m) => (
                                            <TouchableOpacity
                                                key={m.id}
                                                style={[
                                                    styles.selectorOption,
                                                    winnerForm.winnerMemberId === m.id ? {
                                                        borderColor: config?.theme.primaryColor,
                                                        backgroundColor: '#fff'
                                                    } : {},
                                                ]}
                                                onPress={() => setWinnerForm({...winnerForm, winnerMemberId: m.id})}
                                            >
                                                <Text style={styles.selectorOptionText}>{m.name}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>

                                <Text style={[styles.eventDetail, {color: config?.theme.textColor, marginBottom: 12}]}>Amount:
                                    ₹{(selectedEvent.totalMembers * selectedEvent.monthlyContribution).toLocaleString()}</Text>

                                <View style={styles.modalActions}>
                                    <TouchableOpacity
                                        style={[styles.modalButton, styles.cancelButton]}
                                        onPress={() => setManageModalVisible(false)}
                                    >
                                        <Text style={styles.modalButtonText}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.modalButton, {backgroundColor: config?.theme.primaryColor}]}
                                        onPress={handleSaveWinner}
                                    >
                                        <Text style={styles.modalButtonText}>Save Winner</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        {manageActiveTab === 'payment' && selectedEvent && (
                            <View>
                                {/* Member selection list */}
                                <View style={styles.selectorContainer}>
                                    <Text style={[styles.selectorLabel, {color: config?.theme.textColor}]}>Select
                                        Member</Text>
                                    <View style={styles.selectorGrid}>
                                        {members.map((m) => (
                                            <TouchableOpacity
                                                key={m.id}
                                                style={[
                                                    styles.selectorOption,
                                                    paymentForm.memberId === m.id ? {
                                                        borderColor: config?.theme.primaryColor,
                                                        backgroundColor: '#fff'
                                                    } : {},
                                                ]}
                                                onPress={() => setPaymentForm({...paymentForm, memberId: m.id})}
                                            >
                                                <Text style={styles.selectorOptionText}>{m.name}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>

                                <TextInput
                                    style={[styles.input, {borderColor: config?.theme.primaryColor}]}
                                    placeholder="Month Number"
                                    value={paymentForm.month}
                                    onChangeText={(text) => setPaymentForm({...paymentForm, month: text})}
                                    keyboardType="numeric"
                                    placeholderTextColor="#999"
                                />

                                <TextInput
                                    style={[styles.input, {borderColor: config?.theme.primaryColor}]}
                                    placeholder="Amount"
                                    value={paymentForm.amountPaid}
                                    onChangeText={(text) => setPaymentForm({...paymentForm, amountPaid: text})}
                                    keyboardType="numeric"
                                    placeholderTextColor="#999"
                                />

                                <TextInput
                                    style={[styles.input, {borderColor: config?.theme.primaryColor}]}
                                    placeholder="Paid On (YYYY-MM-DD)"
                                    value={paymentForm.paidOn}
                                    onChangeText={(text) => setPaymentForm({...paymentForm, paidOn: text})}
                                    placeholderTextColor="#999"
                                />

                                <View style={styles.modalActions}>
                                    <TouchableOpacity
                                        style={[styles.modalButton, styles.cancelButton]}
                                        onPress={() => setManageModalVisible(false)}
                                    >
                                        <Text style={styles.modalButtonText}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.modalButton, {backgroundColor: config?.theme.primaryColor}]}
                                        onPress={handleSavePayment}
                                    >
                                        <Text style={styles.modalButtonText}>Save Payment</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>
            <ConfirmDialog
                visible={confirmVisible}
                title="Please Confirm"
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
    eventCard: {
        backgroundColor: 'white',
        padding: 16,
        borderRadius: 8,
        marginBottom: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    summaryRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 10,
    },
    summaryChip: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 16,
        backgroundColor: '#EFF4F7',
    },
    summaryChipText: {
        fontSize: 12,
        color: '#37474F',
        fontWeight: '600',
    },
    eventHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    eventTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        flex: 1,
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    statusText: {
        color: 'white',
        fontSize: 10,
        fontWeight: 'bold',
    },
    eventDetail: {
        fontSize: 14,
        marginBottom: 4,
    },
    eventActions: {
        marginTop: 12,
    },
    actionGroups: {
        marginTop: 12,
        gap: 16, // space between groups
    },

    actionGroup: {
        gap: 6,
    },

    groupTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        paddingLeft: 4,
    },

    actionRow: {
        flexDirection: 'row',
        gap: 10,
        paddingHorizontal: 12,
    },

    actionButton: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 8,
        minWidth: 90,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.15,
        shadowRadius: 3,
    },

    actionButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 14,
    },

    progressBarOuter: {
        height: 8,
        width: '100%',
        borderRadius: 8,
        backgroundColor: '#E0E0E0',
        overflow: 'hidden',
    },
    progressBarInner: {
        height: '100%',
        borderRadius: 8,
    },
    progressText: {
        fontSize: 12,
        marginTop: 6,
        opacity: 0.8,
    },
    quickStatsRow: {
        marginTop: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    detailsContainer: {
        marginTop: 14,
        borderTopWidth: 1,
        borderTopColor: '#eee',
        paddingTop: 12,
    },
    detailsTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 8,
    },
    detailsSection: {
        marginBottom: 12,
    },
    detailsSectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 6,
    },
    detailsEmpty: {
        fontSize: 12,
        opacity: 0.7,
    },
    detailsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        paddingVertical: 6,
    },
    rowActions: {
        flexDirection: 'row',
        gap: 8,
    },
    smallBtn: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
    },
    smallBtnText: {
        color: 'white',
        fontSize: 11,
        fontWeight: '700',
    },
    detailsRowText: {
        fontSize: 12,
        marginRight: 8,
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
        width: '90%',
        padding: 20,
        borderRadius: 12,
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
    tabRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 12,
    },
    tabButton: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center',
    },
    tabButtonInactive: {
        backgroundColor: '#999',
    },
    tabButtonText: {
        color: 'white',
        fontWeight: 'bold',
    },
    selectorContainer: {
        marginBottom: 12,
    },
    selectorLabel: {
        fontSize: 14,
        marginBottom: 8,
        fontWeight: '600',
    },
    selectorGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    selectorOption: {
        paddingHorizontal: 10,
        paddingVertical: 8,
        backgroundColor: '#f4f4f4',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#ddd',
    },
    selectorOptionText: {
        fontSize: 13,
    },
});

