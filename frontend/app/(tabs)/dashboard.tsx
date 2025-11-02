import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-gifted-charts';
import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

type Period = 'today' | 'week' | 'month';

interface DashboardStats {
  total_revenue: number;
  total_items: number;
  comparison_percentage: number;
  top_categories: Array<{
    category: string;
    units: number;
    revenue: number;
  }>;
}

export default function DashboardScreen() {
  const [period, setPeriod] = useState<Period>('today');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/dashboard/stats?period=${period}`);
      if (!response.ok) throw new Error('Failed to fetch stats');
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  const handlePeriodChange = (newPeriod: Period) => {
    setPeriod(newPeriod);
    setLoading(true);
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  };

  const getComparisonText = () => {
    if (!stats) return '';
    const percentage = Math.abs(stats.comparison_percentage).toFixed(1);
    const direction = stats.comparison_percentage >= 0 ? 'up' : 'down';
    const periodText = period === 'today' ? 'yesterday' : period === 'week' ? 'last week' : 'last month';
    return `${percentage}% ${direction} from ${periodText}`;
  };

  const chartData = stats?.top_categories.map(cat => ({
    value: cat.revenue,
    label: cat.category.substring(0, 3),
    frontColor: getCategoryColor(cat.category),
  })) || [];

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4CAF50']} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <Text style={styles.headerSubtitle}>Your sales overview</Text>
        </View>

        {/* Period Filter */}
        <View style={styles.filterContainer}>
          {(['today', 'week', 'month'] as Period[]).map((p) => (
            <TouchableOpacity
              key={p}
              style={[
                styles.filterButton,
                period === p && styles.filterButtonActive,
              ]}
              onPress={() => handlePeriodChange(p)}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  period === p && styles.filterButtonTextActive,
                ]}
              >
                {p === 'today' ? 'Today' : p === 'week' ? 'This Week' : 'This Month'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Ionicons name="cash" size={32} color="#4CAF50" />
              <Text style={styles.summaryLabel}>Total Revenue</Text>
              <Text style={styles.summaryValue}>{formatCurrency(stats?.total_revenue || 0)}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryItem}>
              <Ionicons name="cart" size={32} color="#2196F3" />
              <Text style={styles.summaryLabel}>Items Sold</Text>
              <Text style={styles.summaryValue}>{stats?.total_items || 0}</Text>
            </View>
          </View>
          
          {stats && stats.comparison_percentage !== 0 && (
            <View style={styles.comparisonContainer}>
              <Ionicons
                name={stats.comparison_percentage >= 0 ? 'trending-up' : 'trending-down'}
                size={20}
                color={stats.comparison_percentage >= 0 ? '#4CAF50' : '#F44336'}
              />
              <Text
                style={[
                  styles.comparisonText,
                  { color: stats.comparison_percentage >= 0 ? '#4CAF50' : '#F44336' },
                ]}
              >
                {getComparisonText()}
              </Text>
            </View>
          )}
        </View>

        {/* Top Categories Chart */}
        {stats && stats.top_categories.length > 0 && (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Top Selling Categories</Text>
            <View style={styles.chartContainer}>
              <BarChart
                data={chartData}
                width={300}
                height={200}
                barWidth={40}
                noOfSections={4}
                barBorderRadius={8}
                yAxisThickness={0}
                xAxisThickness={1}
                xAxisColor="#e0e0e0"
                yAxisTextStyle={{ color: '#999', fontSize: 12 }}
                xAxisLabelTextStyle={{ color: '#666', fontSize: 12 }}
                showGradient
                spacing={20}
              />
            </View>

            {/* Category List */}
            <View style={styles.categoryList}>
              {stats.top_categories.map((cat, index) => (
                <View key={cat.category} style={styles.categoryItem}>
                  <View style={styles.categoryInfo}>
                    <View
                      style={[
                        styles.categoryDot,
                        { backgroundColor: getCategoryColor(cat.category) },
                      ]}
                    />
                    <Text style={styles.categoryName}>{cat.category}</Text>
                  </View>
                  <View style={styles.categoryStats}>
                    <Text style={styles.categoryUnits}>{cat.units} units</Text>
                    <Text style={styles.categoryRevenue}>{formatCurrency(cat.revenue)}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {stats && stats.top_categories.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="bar-chart-outline" size={64} color="#ccc" />
            <Text style={styles.emptyStateText}>No sales data for this period</Text>
            <Text style={styles.emptyStateSubtext}>Start adding sales to see your analytics</Text>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

function getCategoryColor(category: string): string {
  const colors: { [key: string]: string } = {
    Saree: '#E91E63',
    Top: '#9C27B0',
    Leggings: '#3F51B5',
    Bra: '#FF5722',
    Bedsheet: '#00BCD4',
    Towel: '#4CAF50',
    Other: '#607D8B',
  };
  return colors[category] || '#607D8B';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#4CAF50',
    padding: 20,
    paddingTop: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
    marginTop: 4,
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
    backgroundColor: '#fff',
    marginTop: 1,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#4CAF50',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  filterButtonTextActive: {
    color: '#fff',
  },
  summaryCard: {
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 8,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: 80,
    backgroundColor: '#e0e0e0',
    marginHorizontal: 16,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 4,
  },
  comparisonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    gap: 6,
  },
  comparisonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  chartCard: {
    backgroundColor: '#fff',
    margin: 16,
    marginTop: 8,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  chartContainer: {
    alignItems: 'center',
    marginVertical: 16,
  },
  categoryList: {
    marginTop: 16,
    gap: 12,
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  categoryName: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  categoryStats: {
    alignItems: 'flex-end',
  },
  categoryUnits: {
    fontSize: 14,
    color: '#666',
  },
  categoryRevenue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
    marginTop: 2,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#999',
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 8,
  },
  bottomSpacer: {
    height: 20,
  },
});