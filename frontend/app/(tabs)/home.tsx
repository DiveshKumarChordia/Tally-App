import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

const CATEGORIES = [
  { name: 'Saree', icon: 'shirt', color: '#E91E63' },
  { name: 'Top', icon: 'woman', color: '#9C27B0' },
  { name: 'Leggings', icon: 'fitness', color: '#3F51B5' },
  { name: 'Bra', icon: 'heart', color: '#FF5722' },
  { name: 'Bedsheet', icon: 'bed', color: '#00BCD4' },
  { name: 'Towel', icon: 'water', color: '#4CAF50' },
  { name: 'Other', icon: 'ellipsis-horizontal', color: '#607D8B' },
];

const COLORS = [
  { name: 'Red', value: '#F44336' },
  { name: 'Blue', value: '#2196F3' },
  { name: 'Black', value: '#000000' },
  { name: 'White', value: '#FFFFFF' },
  { name: 'Green', value: '#4CAF50' },
  { name: 'Yellow', value: '#FFEB3B' },
  { name: 'Pink', value: '#E91E63' },
  { name: 'Purple', value: '#9C27B0' },
];

const ATTRIBUTES = ['Cotton', 'Silk', 'Printed', 'Plain', 'Designer', 'Casual', 'Formal'];

export default function HomeScreen() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedAttributes, setSelectedAttributes] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleColorToggle = (color: string) => {
    if (selectedColors.includes(color)) {
      setSelectedColors(selectedColors.filter(c => c !== color));
    } else {
      setSelectedColors([...selectedColors, color]);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleAttributeToggle = (attr: string) => {
    if (selectedAttributes.includes(attr)) {
      setSelectedAttributes(selectedAttributes.filter(a => a !== attr));
    } else {
      setSelectedAttributes([...selectedAttributes, attr]);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const incrementQuantity = () => {
    setQuantity(q => q + 1);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const decrementQuantity = () => {
    if (quantity > 1) {
      setQuantity(q => q - 1);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleSave = async () => {
    if (!selectedCategory) {
      Alert.alert('Error', 'Please select a category');
      return;
    }
    if (!price || parseFloat(price) <= 0) {
      Alert.alert('Error', 'Please enter a valid price');
      return;
    }

    setIsSaving(true);

    try {
      const saleData = {
        category: selectedCategory,
        price: parseFloat(price),
        quantity: quantity,
        attributes: [...selectedColors, ...selectedAttributes],
        customer_name: customerName || null,
        customer_phone: customerPhone || null,
      };

      const response = await fetch(`${BACKEND_URL}/api/sales`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(saleData),
      });

      if (!response.ok) {
        throw new Error('Failed to save sale');
      }

      // Success feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success!', '✓ Sale recorded successfully', [
        { text: 'OK', onPress: resetForm }
      ]);
    } catch (error) {
      console.error('Error saving sale:', error);
      Alert.alert('Error', 'Failed to save sale. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setSelectedCategory(null);
    setPrice('');
    setQuantity(1);
    setSelectedColors([]);
    setSelectedAttributes([]);
    setCustomerName('');
    setCustomerPhone('');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Quick Sale Entry</Text>
            <Text style={styles.headerSubtitle}>Tap to add a new sale</Text>
          </View>

          {/* Category Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select Category</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.name}
                  style={[
                    styles.categoryButton,
                    { backgroundColor: cat.color },
                    selectedCategory === cat.name && styles.categoryButtonSelected,
                  ]}
                  onPress={() => handleCategorySelect(cat.name)}
                  activeOpacity={0.7}
                >
                  <Ionicons name={cat.icon as any} size={32} color="#fff" />
                  <Text style={styles.categoryText}>{cat.name}</Text>
                  {selectedCategory === cat.name && (
                    <View style={styles.checkmark}>
                      <Ionicons name="checkmark-circle" size={24} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {selectedCategory && (
            <>
              {/* Price Input */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Price (₹)</Text>
                <TextInput
                  style={styles.priceInput}
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="numeric"
                  placeholder="Enter price"
                  placeholderTextColor="#999"
                />
              </View>

              {/* Quantity Selector */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Quantity</Text>
                <View style={styles.quantityContainer}>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={decrementQuantity}
                    disabled={quantity <= 1}
                  >
                    <Ionicons name="remove" size={24} color={quantity <= 1 ? '#ccc' : '#4CAF50'} />
                  </TouchableOpacity>
                  <Text style={styles.quantityText}>{quantity}</Text>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={incrementQuantity}
                  >
                    <Ionicons name="add" size={24} color="#4CAF50" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Color Selection */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Colors (Optional)</Text>
                <View style={styles.colorGrid}>
                  {COLORS.map((color) => (
                    <TouchableOpacity
                      key={color.name}
                      style={[
                        styles.colorChip,
                        { backgroundColor: color.value },
                        color.value === '#FFFFFF' && styles.whiteChip,
                        selectedColors.includes(color.name) && styles.colorChipSelected,
                      ]}
                      onPress={() => handleColorToggle(color.name)}
                    >
                      {selectedColors.includes(color.name) && (
                        <Ionicons
                          name="checkmark"
                          size={20}
                          color={color.value === '#FFFFFF' || color.value === '#FFEB3B' ? '#000' : '#fff'}
                        />
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Attributes */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Attributes (Optional)</Text>
                <View style={styles.attributeContainer}>
                  {ATTRIBUTES.map((attr) => (
                    <TouchableOpacity
                      key={attr}
                      style={[
                        styles.attributeChip,
                        selectedAttributes.includes(attr) && styles.attributeChipSelected,
                      ]}
                      onPress={() => handleAttributeToggle(attr)}
                    >
                      <Text
                        style={[
                          styles.attributeText,
                          selectedAttributes.includes(attr) && styles.attributeTextSelected,
                        ]}
                      >
                        {attr}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Customer Info */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Customer Info (Optional)</Text>
                <TextInput
                  style={styles.input}
                  value={customerName}
                  onChangeText={setCustomerName}
                  placeholder="Customer Name"
                  placeholderTextColor="#999"
                />
                <TextInput
                  style={styles.input}
                  value={customerPhone}
                  onChangeText={setCustomerPhone}
                  placeholder="Phone Number"
                  placeholderTextColor="#999"
                  keyboardType="phone-pad"
                />
              </View>

              {/* Save Button */}
              <TouchableOpacity
                style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={isSaving}
                activeOpacity={0.8}
              >
                <Ionicons name="checkmark-circle" size={24} color="#fff" />
                <Text style={styles.saveButtonText}>
                  {isSaving ? 'Saving...' : 'Save Sale'}
                </Text>
              </TouchableOpacity>

              <View style={styles.bottomSpacer} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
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
  section: {
    backgroundColor: '#fff',
    padding: 20,
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  categoryButton: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    position: 'relative',
  },
  categoryButtonSelected: {
    transform: [{ scale: 0.95 }],
  },
  categoryText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  checkmark: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  priceInput: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    fontSize: 24,
    fontWeight: '600',
    color: '#333',
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  quantityButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    minWidth: 60,
    textAlign: 'center',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorChip: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  whiteChip: {
    borderWidth: 2,
    borderColor: '#ddd',
  },
  colorChipSelected: {
    borderWidth: 3,
    borderColor: '#333',
  },
  attributeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  attributeChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    borderWidth: 2,
    borderColor: '#f0f0f0',
  },
  attributeChipSelected: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  attributeText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  attributeTextSelected: {
    color: '#4CAF50',
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#333',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 12,
    margin: 20,
    gap: 8,
  },
  saveButtonDisabled: {
    backgroundColor: '#9E9E9E',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  bottomSpacer: {
    height: 20,
  },
});