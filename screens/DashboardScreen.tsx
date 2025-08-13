import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getMembers, getBCEvents, getAppConfig } from '../utils/storage';
import { createThemeFromConfig } from '../utils/theme';
import { Feather } from '@expo/vector-icons';
import { Member, BCEvent, AppConfig, Winner } from '../types';

export default function DashboardScreen() {
  const [members, setMembers] = useState<Member[]>([]);
  const [bcEvents, setBCEvents] = useState<BCEvent[]>([]);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [membersData, eventsData, configData] = await Promise.all([
        getMembers(),
        getBCEvents(),
        getAppConfig(),
      ]);
      setMembers(membersData);
      setBCEvents(eventsData);
      setConfig(configData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setLoading(false);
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

  const getOngoingBCEvents = () => {
    return bcEvents.filter(event => event.status === 'ongoing');
  };

  const getCompletedBCEvents = () => {
    return bcEvents.filter(event => event.status === 'completed');
  };

  const getRecentWinners = () => {
    const allWinners: (Winner & { eventTitle: string })[] = [];
    bcEvents.forEach(event => {
      event.winners.forEach(winner => {
        allWinners.push({ ...winner, eventTitle: event.title });
      });
    });
    return allWinners.sort((a, b) => b.month - a.month).slice(0, 5);
  };

  const getTotalContributions = () => {
    return bcEvents.reduce((total, event) => {
      return total + event.payments.reduce((eventTotal, payment) => {
        return eventTotal + payment.amountPaid;
      }, 0);
    }, 0);
  };

  const getExpectedContributions = () => {
    // Expected = number of recorded payment entries should be totalMembers * monthsProgress? This is an overview metric
    // We use sum of monthlyContribution for each payment's event month to keep it simple
    return bcEvents.reduce((sum, event) => {
      const expectedPerPayment = event.monthlyContribution;
      return sum + expectedPerPayment * event.payments.length;
    }, 0);
  };

  const getMonthlyCollections = () => {
    const totalsByMonth: Record<string, number> = {};
    bcEvents.forEach((event) => {
      event.payments.forEach((p) => {
        const d = new Date(p.paidOn);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        totalsByMonth[key] = (totalsByMonth[key] || 0) + p.amountPaid;
      });
    });
    const entries = Object.entries(totalsByMonth)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([key, total]) => ({ key, total }));
    // last 6 months
    const last = entries.slice(-6);
    return last.map(({ key, total }) => {
      const [yearStr, monthStr] = key.split('-');
      const monthIndex = Number(monthStr) - 1;
      const monthShort = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][monthIndex] || monthStr;
      const label = `${monthShort}`;
      return { key, label, total };
    });
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  const ongoingEvents = getOngoingBCEvents();
  const completedEvents = getCompletedBCEvents();
  const recentWinners = getRecentWinners();
  const totalContributions = getTotalContributions();
  const expectedContributions = getExpectedContributions();
  const monthlyCollections = getMonthlyCollections();
  const monthlyMax = Math.max(1, ...monthlyCollections.map(m => m.total));

  const tokens = createThemeFromConfig(config || undefined);
  return (
    <ScrollView
      style={[styles.container, { backgroundColor: tokens.colors.background }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: tokens.colors.text }]}>
          {config?.appName || 'BC Groups Manager'}
        </Text>
        <Text style={[styles.subtitle, { color: tokens.colors.mutedText }]}>
          {config?.groupName || 'My BC Group'}
        </Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={[styles.statCard, { backgroundColor: tokens.colors.primary }]}>
          <Text style={styles.statNumber}>{members.length}</Text>
          <Text style={styles.statLabel}>Total Members</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: tokens.colors.secondary }]}>
          <Text style={styles.statNumber}>{bcEvents.length}</Text>
          <Text style={styles.statLabel}>Total BC Events</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: tokens.colors.primary }]}>
          <Text style={styles.statNumber}>{ongoingEvents.length}</Text>
          <Text style={styles.statLabel}>Ongoing Cycles</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: tokens.colors.secondary }]}>
          <Text style={styles.statNumber}>₹{totalContributions.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Total Contributions</Text>
        </View>
      </View>

      {/* Contributions Overview */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: tokens.colors.text }]}>Contributions Overview</Text>
        <View style={[styles.eventCard, { borderLeftColor: tokens.colors.secondary }]}> 
          <View style={styles.overviewRow}>
            <Text style={[styles.overviewLabel, { color: tokens.colors.mutedText }]}>Collected</Text>
            <Text style={[styles.overviewValue, { color: tokens.colors.text }]}>₹{totalContributions.toLocaleString()}</Text>
          </View>
          <View style={styles.overviewRow}>
            <Text style={[styles.overviewLabel, { color: tokens.colors.mutedText }]}>Expected (based on recorded payments)</Text>
            <Text style={[styles.overviewValue, { color: tokens.colors.text }]}>₹{expectedContributions.toLocaleString()}</Text>
          </View>
        </View>
      </View>

      {/* Collections by Month (simple bar chart) */}
      {monthlyCollections.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: tokens.colors.text }]}>Collections by Month</Text>
          <View style={[styles.chartContainer, { backgroundColor: 'white' }]}>
            <View style={styles.chartBarsRow}>
              {monthlyCollections.map((m) => {
                const hPct = Math.max(4, Math.round((m.total / monthlyMax) * 100));
                return (
                  <View key={m.key} style={styles.chartBarGroup}>
                    <View style={styles.chartBarOuter}>
                      <View style={[styles.chartBarInner, { height: `${hPct}%`, backgroundColor: tokens.colors.primary }]} />
                    </View>
                    <Text style={styles.chartBarLabel}>{m.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      )}

      {ongoingEvents.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: tokens.colors.text }]}> 
            Ongoing BC Cycles
          </Text>
          {ongoingEvents.map(event => {
            const totalMonths = Math.max(1, event.totalMembers);
            const progress = Math.min(1, Math.max(0, event.winners.length / totalMonths));
            const pot = event.totalMembers * event.monthlyContribution;
            return (
              <View key={event.id} style={[styles.eventCard, { borderLeftColor: tokens.colors.primary }]}> 
                <Text style={[styles.eventTitle, { color: tokens.colors.text }]}> 
                  {event.title}
                </Text>
                <View style={styles.progressBarOuter}> 
                  <View style={[styles.progressBarInner, { width: `${(progress * 100).toFixed(0)}%` as unknown as number, backgroundColor: tokens.colors.primary }]} />
                </View>
                <Text style={[styles.progressText, { color: tokens.colors.mutedText }]}>Progress: {(progress * 100).toFixed(0)}%</Text>
                <Text style={[styles.eventDetail, { color: tokens.colors.text }]}>Monthly: ₹{event.monthlyContribution.toLocaleString()} | Members: {event.totalMembers} | Pot: ₹{pot.toLocaleString()}</Text>
              </View>
            );
          })}
        </View>
      )}

      {recentWinners.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: tokens.colors.text }]}>
            Recent Winners
          </Text>
          {recentWinners.map((winner, index) => {
            const member = members.find(m => m.id === winner.winnerMemberId);
            return (
              <View key={`${winner.eventTitle}-${winner.month}-${index}`} style={styles.winnerCard}>
                <Text style={[styles.winnerName, { color: tokens.colors.text }]}>
                  {member?.name || 'Unknown Member'}
                </Text>
                <Text style={[styles.winnerDetail, { color: tokens.colors.mutedText }]}> 
                  {winner.eventTitle} - Month {winner.month}
                </Text>
                <Text style={[styles.winnerAmount, { color: tokens.colors.primary }]}> 
                  ₹{winner.amount.toLocaleString()}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {completedEvents.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: tokens.colors.text }]}> 
            Completed BC Cycles
          </Text>
          <Text style={[styles.completedCount, { color: tokens.colors.mutedText }]}> 
            {completedEvents.length} cycle(s) completed
          </Text>
        </View>
      )}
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
  header: {
    marginBottom: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    width: '48%',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: 'white',
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  overviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  overviewLabel: {
    fontSize: 14,
    opacity: 0.8,
  },
  overviewValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  eventCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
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
    marginBottom: 6,
    opacity: 0.8,
  },
  eventDetail: {
    fontSize: 14,
    marginBottom: 4,
  },
  winnerCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  winnerName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  winnerDetail: {
    fontSize: 14,
    marginBottom: 4,
  },
  winnerAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  completedCount: {
    fontSize: 16,
    fontStyle: 'italic',
  },
  chartContainer: {
    borderRadius: 8,
    padding: 12,
    elevation: 1,
  },
  chartBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 140,
  },
  chartBarGroup: {
    alignItems: 'center',
    width: 40,
  },
  chartBarOuter: {
    width: 28,
    height: 110,
    borderRadius: 6,
    backgroundColor: '#ECEFF1',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  chartBarInner: {
    width: '100%',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  chartBarLabel: {
    marginTop: 6,
    fontSize: 10,
  },
});

