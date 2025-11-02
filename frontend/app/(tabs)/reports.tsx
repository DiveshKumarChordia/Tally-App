import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PieChart } from 'react-native-gifted-charts';
import Constants from 'expo-constants';
import { format } from 'date-fns';

const BACKEND_URL = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

interface CategorySales {
  category: string;
  units: number;
  revenue: number;
}

interface PriceRange {
  range: string;
  count: number;
}

interface Customer {
  name: string;
  phone: string;
  total_purchases: number;
  total_spent: number;
}

export default function ReportsScreen() {
  const [loading, setLoading] = useState(true);
  const [categorySales, setCategorySales] = useState<CategorySales[]>([]);
  const [priceRanges, setPriceRanges] = useState<PriceRange[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [activeTab, setActiveTab] = useState<'category' | 'price' | 'customers'>('category');

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);

      const [categoryRes, priceRes, customersRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/reports/category-wise`),
        fetch(`${BACKEND_URL}/api/reports/price-range`),
        fetch(`${BACKEND_URL}/api/customers`),
      ]);

      const categoryData = await categoryRes.json();
      const priceData = await priceRes.json();
      const customersData = await customersRes.json();

      setCategorySales(categoryData);
      setPriceRanges(priceData);
      setCustomers(customersData);
    } catch (error) {
      console.error('Error fetching reports:', error);
      Alert.alert('Error', 'Failed to fetch reports');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  };

  const getCategoryColor = (index: number): string => {
    const colors = ['#E91E63', '#9C27B0', '#3F51B5', '#FF5722', '#00BCD4', '#4CAF50', '#607D8B'];
    return colors[index % colors.length];
  };

  const pieData = categorySales.map((cat, index) => ({
    value: cat.revenue,
    color: getCategoryColor(index),
    text: cat.category,
  }));

  const totalRevenue = categorySales.reduce((sum, cat) => sum + cat.revenue, 0);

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
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Reports</Text>
          <Text style={styles.headerSubtitle}>Detailed analytics & insights</Text>
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'category' && styles.tabActive]}
            onPress={() => setActiveTab('category')}
          >
            <Ionicons
              name="pie-chart"
              size={20}
              color={activeTab === 'category' ? '#4CAF50' : '#999'}
            />
            <Text style={[styles.tabText, activeTab === 'category' && styles.tabTextActive]}>
              Categories
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'price' && styles.tabActive]}
            onPress={() => setActiveTab('price')}
          >
            <Ionicons
              name="cash"
              size={20}
              color={activeTab === 'price' ? '#4CAF50' : '#999'}
            />
            <Text style={[styles.tabText, activeTab === 'price' && styles.tabTextActive]}>
              Price Range
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'customers' && styles.tabActive]}
            onPress={() => setActiveTab('customers')}
          >
            <Ionicons
              name="people"
              size={20}
              color={activeTab === 'customers' ? '#4CAF50' : '#999'}
            />
            <Text style={[styles.tabText, activeTab === 'customers' && styles.tabTextActive]}>
              Customers
            </Text>
          </TouchableOpacity>
        </View>

        {/* Category Report */}
        {activeTab === 'category' && (
          <View style={styles.reportContainer}>
            {categorySales.length > 0 ? (
              <>
                <View style={styles.chartCard}>
                  <Text style={styles.cardTitle}>Sales Distribution</Text>
                  <View style={styles.pieChartContainer}>
                    <PieChart
                      data={pieData}
                      donut
                      innerRadius={60}
                      radius={100}
                      centerLabelComponent={() => (
                        <View style={styles.centerLabel}>
                          <Text style={styles.centerLabelValue}>{formatCurrency(totalRevenue)}</Text>
                          <Text style={styles.centerLabelText}>Total</Text>
                        </View>
                      )}
                    />
                  </View>
                </View>

                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Category Breakdown</Text>
                  {categorySales.map((cat, index) => (
                    <View key={cat.category} style={styles.categoryRow}>
                      <View style={styles.categoryLeft}>
                        <View style={[styles.colorDot, { backgroundColor: getCategoryColor(index) }]} />
                        <Text style={styles.categoryNameText}>{cat.category}</Text>
                      </View>
                      <View style={styles.categoryRight}>
                        <Text style={styles.categoryUnitsText}>{cat.units} units</Text>
                        <Text style={styles.categoryRevenueText}>{formatCurrency(cat.revenue)}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="pie-chart-outline" size={64} color="#ccc" />
                <Text style={styles.emptyStateText}>No category data available</Text>
              </View>
            )}
          </View>
        )}

        {/* Price Range Report */}
        {activeTab === 'price' && (
          <View style={styles.reportContainer}>
            {priceRanges.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Sales by Price Range</Text>
                {priceRanges.map((range) => {
                  const maxCount = Math.max(...priceRanges.map(r => r.count));
                  const percentage = maxCount > 0 ? (range.count / maxCount) * 100 : 0;

                  return (
                    <View key={range.range} style={styles.priceRangeRow}>
                      <View style={styles.priceRangeHeader}>
                        <Text style={styles.priceRangeLabel}>₹ {range.range}</Text>
                        <Text style={styles.priceRangeCount}>{range.count} items</Text>
                      </View>
                      <View style={styles.progressBarContainer}>
                        <View
                          style={[styles.progressBar, { width: `${percentage}%` }]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="cash-outline" size={64} color="#ccc" />
                <Text style={styles.emptyStateText}>No price data available</Text>
              </View>
            )}
          </View>
        )}

        {/* Customers Report */}
        {activeTab === 'customers' && (
          <View style={styles.reportContainer}>
            {customers.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Top Customers</Text>
                {customers.map((customer, index) => (
                  <View key={`${customer.name}-${index}`} style={styles.customerRow}>
                    <View style={styles.customerRank}>
                      <Text style={styles.customerRankText}>#{index + 1}</Text>
                    </View>
                    <View style={styles.customerInfo}>
                      <Text style={styles.customerName}>{customer.name}</Text>
                      {customer.phone && (
                        <Text style={styles.customerPhone}>{customer.phone}</Text>
                      )}
                    </View>
                    <View style={styles.customerStats}>
                      <Text style={styles.customerPurchases}>{customer.total_purchases} items</Text>
                      <Text style={styles.customerSpent}>{formatCurrency(customer.total_spent)}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={64} color="#ccc" />
                <Text style={styles.emptyStateText}>No customer data available</Text>
                <Text style={styles.emptyStateSubtext}>
                  Add customer info when recording sales
                </Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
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
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginTop: 1,
    padding: 8,
    gap: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    gap: 6,
  },
  tabActive: {
    backgroundColor: '#E8F5E9',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#999',
  },
  tabTextActive: {
    color: '#4CAF50',
  },
  reportContainer: {
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  chartCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  pieChartContainer: {
    alignItems: 'center',
    marginVertical: 16,
  },
  centerLabel: {
    alignItems: 'center',
  },
  centerLabelValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  centerLabelText: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  categoryNameText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  categoryRight: {
    alignItems: 'flex-end',
  },
  categoryUnitsText: {
    fontSize: 14,
    color: '#666',
  },
  categoryRevenueText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
    marginTop: 2,
  },
  priceRangeRow: {
    marginBottom: 20,
  },
  priceRangeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceRangeLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  priceRangeCount: {
    fontSize: 14,
    color: '#666',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    gap: 12,
  },
  customerRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  customerRankText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  customerPhone: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  customerStats: {
    alignItems: 'flex-end',
  },
  customerPurchases: {
    fontSize: 14,
    color: '#666',
  },
  customerSpent: {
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
    textAlign: 'center',
  },
  bottomSpacer: {
    height: 20,
  },
});