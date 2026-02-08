/**
 * Mock API Service Layer
 *
 * This service simulates backend API calls with realistic delays.
 * When the backend is ready, replace these implementations with actual fetch calls.
 *
 * Usage:
 *   import { api } from '@/lib/api';
 *   const donations = await api.donations.getAll();
 */

import type {
  Donation,
  DonationFormData,
  InventoryItem,
  Pantry,
  FoodAvailability,
  ApiResponse,
  PaginatedResponse,
  Donor,
  FoodBank,
  ProductDetails,
  Reservation,
} from './types';

import {
  mockDonations,
  mockInventory,
  mockPantries,
  mockFoodAvailability,
  mockDonors,
  mockFoodBanks,
  mockStats,
  mockProductDatabase,
  mockReservations,
} from './mock-data';

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const randomDelay = () => delay(300 + Math.random() * 500);

// Generate unique IDs
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// In-memory state (simulates database)
let donations = [...mockDonations];
let inventory = [...mockInventory];
let reservations = [...mockReservations];

/**
 * Donations API
 */
export const donationsApi = {
  // Get all donations (optionally filtered by donor)
  async getAll(donorId?: string): Promise<ApiResponse<Donation[]>> {
    await randomDelay();
    let result = donations;
    if (donorId) {
      result = donations.filter(d => d.donorId === donorId);
    }
    return { data: result, success: true };
  },

  // Get pending donations (for food banks to accept)
  async getPending(): Promise<ApiResponse<Donation[]>> {
    await randomDelay();
    const pending = donations.filter(d => d.status === 'pending');
    return { data: pending, success: true };
  },

  // Get donation by ID
  async getById(id: string): Promise<ApiResponse<Donation | null>> {
    await randomDelay();
    const donation = donations.find(d => d.id === id);
    return { data: donation || null, success: !!donation };
  },

  // Create new donation
  async create(data: DonationFormData, donorId: string): Promise<ApiResponse<Donation>> {
    await randomDelay();
    const donor = mockDonors.find(d => d.id === donorId);

    const newDonation: Donation = {
      id: `don-${generateId()}`,
      donorId,
      donorName: donor?.organization || donor?.name || 'Anonymous Donor',
      itemName: data.itemName,
      description: data.description,
      category: data.category,
      quantity: data.quantity,
      unit: data.unit,
      weight: data.weight,
      expirationDate: data.expirationDate.toISOString(),
      photoUrl: data.photo ? URL.createObjectURL(data.photo) : undefined,
      pickupAddress: data.pickupAddress,
      pickupLocation: { latitude: 34.0522, longitude: -118.2437 }, // Default LA coords
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      notes: data.notes,
    };

    donations = [newDonation, ...donations];
    return { data: newDonation, success: true, message: 'Donation posted successfully!' };
  },

  // Accept donation (food bank)
  async accept(donationId: string, foodBankId: string): Promise<ApiResponse<Donation>> {
    await randomDelay();
    const foodBank = mockFoodBanks.find(fb => fb.id === foodBankId);

    donations = donations.map(d => {
      if (d.id === donationId) {
        return {
          ...d,
          status: 'accepted' as const,
          foodBankId,
          foodBankName: foodBank?.organizationName || 'Food Bank',
          updatedAt: new Date().toISOString(),
        };
      }
      return d;
    });

    const updated = donations.find(d => d.id === donationId);
    return { data: updated!, success: true, message: 'Donation accepted!' };
  },

  // Update donation status
  async updateStatus(donationId: string, status: Donation['status']): Promise<ApiResponse<Donation>> {
    await randomDelay();

    donations = donations.map(d => {
      if (d.id === donationId) {
        return { ...d, status, updatedAt: new Date().toISOString() };
      }
      return d;
    });

    const updated = donations.find(d => d.id === donationId);
    return { data: updated!, success: true };
  },

  // Cancel donation
  async cancel(donationId: string): Promise<ApiResponse<boolean>> {
    await randomDelay();

    donations = donations.map(d => {
      if (d.id === donationId) {
        return { ...d, status: 'cancelled' as const, updatedAt: new Date().toISOString() };
      }
      return d;
    });

    return { data: true, success: true, message: 'Donation cancelled' };
  },
};

/**
 * Inventory API (Food Bank)
 */
export const inventoryApi = {
  // Get all inventory for a food bank
  async getAll(foodBankId: string): Promise<ApiResponse<InventoryItem[]>> {
    await randomDelay();
    const result = inventory.filter(item => item.foodBankId === foodBankId);
    return { data: result, success: true };
  },

  // Get expiring items (within specified days)
  async getExpiring(foodBankId: string, withinDays: number = 3): Promise<ApiResponse<InventoryItem[]>> {
    await randomDelay();
    const cutoffDate = new Date(Date.now() + withinDays * 24 * 60 * 60 * 1000);
    const result = inventory.filter(item =>
      item.foodBankId === foodBankId &&
      new Date(item.expirationDate) <= cutoffDate &&
      item.status === 'available'
    );
    return { data: result, success: true };
  },

  // Add item to inventory (from accepted donation)
  async addFromDonation(donation: Donation, foodBankId: string): Promise<ApiResponse<InventoryItem>> {
    await randomDelay();

    const newItem: InventoryItem = {
      id: `inv-${generateId()}`,
      foodBankId,
      donationId: donation.id,
      itemName: donation.itemName,
      category: donation.category,
      quantity: donation.quantity,
      unit: donation.unit,
      weight: donation.weight,
      expirationDate: donation.expirationDate,
      storageLocation: 'Pending Assignment',
      storageTemp: donation.category === 'frozen' ? 'frozen'
        : ['dairy', 'meat', 'produce'].includes(donation.category) ? 'refrigerated'
        : 'ambient',
      receivedAt: new Date().toISOString(),
      status: 'available',
      allergens: [],
      dietaryTags: [],
    };

    inventory = [newItem, ...inventory];
    return { data: newItem, success: true };
  },

  // Update inventory item
  async update(itemId: string, updates: Partial<InventoryItem>): Promise<ApiResponse<InventoryItem>> {
    await randomDelay();

    inventory = inventory.map(item => {
      if (item.id === itemId) {
        return { ...item, ...updates };
      }
      return item;
    });

    const updated = inventory.find(item => item.id === itemId);
    return { data: updated!, success: true };
  },

  // Distribute item (mark as distributed)
  async distribute(itemId: string, quantity: number): Promise<ApiResponse<InventoryItem>> {
    await randomDelay();

    inventory = inventory.map(item => {
      if (item.id === itemId) {
        const newQuantity = item.quantity - quantity;
        return {
          ...item,
          quantity: newQuantity,
          status: newQuantity <= 0 ? 'distributed' as const : item.status,
        };
      }
      return item;
    });

    const updated = inventory.find(item => item.id === itemId);
    return { data: updated!, success: true };
  },
};

/**
 * Barcode Scanning API
 */
export const barcodeApi = {
  // Lookup product by barcode
  async lookup(barcode: string): Promise<ApiResponse<ProductDetails | null>> {
    await randomDelay();

    // Check if we have this product in our mock database
    const product = mockProductDatabase[barcode];

    if (product) {
      return { data: product, success: true };
    }

    // If not found, return null (in real app, would call external API like Open Food Facts)
    return {
      data: null,
      success: false,
      message: 'Product not found. Please enter details manually.'
    };
  },

  // Scan and add to inventory
  async scanAndAdd(
    barcode: string,
    foodBankId: string,
    additionalData: {
      quantity: number;
      unit: string;
      expirationDate: string;
      storageLocation: string;
      maxPerRecipient?: number;
    }
  ): Promise<ApiResponse<InventoryItem>> {
    await randomDelay();

    const product = mockProductDatabase[barcode];

    const newItem: InventoryItem = {
      id: `inv-${generateId()}`,
      foodBankId,
      itemName: product?.name || 'Unknown Product',
      category: product?.category || 'other',
      quantity: additionalData.quantity,
      unit: additionalData.unit,
      weight: additionalData.quantity, // Simplified
      expirationDate: additionalData.expirationDate,
      storageLocation: additionalData.storageLocation,
      storageTemp: product?.category === 'frozen' ? 'frozen'
        : ['dairy', 'meat', 'produce'].includes(product?.category || '') ? 'refrigerated'
        : 'ambient',
      receivedAt: new Date().toISOString(),
      status: 'available',
      allergens: product?.allergens || [],
      dietaryTags: [],
      barcode,
      brand: product?.brand,
      ingredients: product?.ingredients,
      nutrition: product?.nutrition,
      imageUrl: product?.imageUrl,
      maxPerRecipient: additionalData.maxPerRecipient || 5,
      reservedQuantity: 0,
      reservations: [],
    };

    inventory = [newItem, ...inventory];
    return { data: newItem, success: true, message: 'Item added to inventory!' };
  },
};

/**
 * Reservations API
 */
export const reservationsApi = {
  // Get all reservations for a recipient
  async getByRecipient(recipientId: string): Promise<ApiResponse<Reservation[]>> {
    await randomDelay();
    const result = reservations.filter(r => r.recipientId === recipientId);
    return { data: result, success: true };
  },

  // Get all reservations for an inventory item
  async getByInventoryItem(inventoryItemId: string): Promise<ApiResponse<Reservation[]>> {
    await randomDelay();
    const result = reservations.filter(r => r.inventoryItemId === inventoryItemId);
    return { data: result, success: true };
  },

  // Create a new reservation
  async create(
    recipientId: string,
    recipientName: string,
    inventoryItemId: string,
    quantity: number
  ): Promise<ApiResponse<Reservation>> {
    await randomDelay();

    // Find the inventory item
    const item = inventory.find(i => i.id === inventoryItemId);
    if (!item) {
      return { data: null as any, success: false, message: 'Item not found' };
    }

    // Check if recipient already has a reservation for this item
    const existingReservation = reservations.find(
      r => r.recipientId === recipientId &&
           r.inventoryItemId === inventoryItemId &&
           r.status !== 'cancelled' &&
           r.status !== 'expired'
    );
    if (existingReservation) {
      return { data: null as any, success: false, message: 'You already have a reservation for this item' };
    }

    // Check quantity limits
    const maxAllowed = item.maxPerRecipient || 5;
    if (quantity > maxAllowed) {
      return { data: null as any, success: false, message: `Maximum ${maxAllowed} allowed per recipient` };
    }

    // Check availability
    const available = item.quantity - (item.reservedQuantity || 0);
    if (quantity > available) {
      return { data: null as any, success: false, message: `Only ${available} available` };
    }

    // Create reservation
    const newReservation: Reservation = {
      id: `res-${generateId()}`,
      recipientId,
      recipientName,
      inventoryItemId,
      quantity,
      status: 'pending',
      reservedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
      pickupBy: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    };

    reservations = [newReservation, ...reservations];

    // Update inventory reserved quantity
    inventory = inventory.map(i => {
      if (i.id === inventoryItemId) {
        return {
          ...i,
          reservedQuantity: (i.reservedQuantity || 0) + quantity,
          reservations: [...(i.reservations || []), newReservation],
        };
      }
      return i;
    });

    return { data: newReservation, success: true, message: 'Reservation confirmed!' };
  },

  // Cancel a reservation
  async cancel(reservationId: string): Promise<ApiResponse<boolean>> {
    await randomDelay();

    const reservation = reservations.find(r => r.id === reservationId);
    if (!reservation) {
      return { data: false, success: false, message: 'Reservation not found' };
    }

    // Update reservation status
    reservations = reservations.map(r => {
      if (r.id === reservationId) {
        return { ...r, status: 'cancelled' as const };
      }
      return r;
    });

    // Update inventory reserved quantity
    inventory = inventory.map(i => {
      if (i.id === reservation.inventoryItemId) {
        return {
          ...i,
          reservedQuantity: Math.max(0, (i.reservedQuantity || 0) - reservation.quantity),
          reservations: (i.reservations || []).filter(r => r.id !== reservationId),
        };
      }
      return i;
    });

    return { data: true, success: true, message: 'Reservation cancelled' };
  },

  // Confirm pickup
  async confirmPickup(reservationId: string): Promise<ApiResponse<boolean>> {
    await randomDelay();

    const reservation = reservations.find(r => r.id === reservationId);
    if (!reservation) {
      return { data: false, success: false, message: 'Reservation not found' };
    }

    // Update reservation status
    reservations = reservations.map(r => {
      if (r.id === reservationId) {
        return { ...r, status: 'picked_up' as const };
      }
      return r;
    });

    // Update inventory quantity (deduct the picked up amount)
    inventory = inventory.map(i => {
      if (i.id === reservation.inventoryItemId) {
        const newQuantity = i.quantity - reservation.quantity;
        return {
          ...i,
          quantity: newQuantity,
          reservedQuantity: Math.max(0, (i.reservedQuantity || 0) - reservation.quantity),
          reservations: (i.reservations || []).filter(r => r.id !== reservationId),
          status: newQuantity <= 0 ? 'distributed' as const : i.status,
        };
      }
      return i;
    });

    return { data: true, success: true, message: 'Pickup confirmed!' };
  },
};

/**
 * Pantries API (for recipients)
 */
export const pantriesApi = {
  // Get all pantries
  async getAll(): Promise<ApiResponse<Pantry[]>> {
    await randomDelay();
    return { data: mockPantries, success: true };
  },

  // Get nearby pantries
  async getNearby(lat: number, lng: number, radiusMiles: number = 10): Promise<ApiResponse<Pantry[]>> {
    await randomDelay();
    // Simulate distance calculation (in real app, would use proper geo calculations)
    const sorted = [...mockPantries].map(pantry => ({
      ...pantry,
      distance: Math.sqrt(
        Math.pow((pantry.location.latitude - lat) * 69, 2) +
        Math.pow((pantry.location.longitude - lng) * 54.6, 2)
      ),
    })).filter(p => p.distance <= radiusMiles)
      .sort((a, b) => a.distance - b.distance);

    return { data: sorted, success: true };
  },

  // Get pantry by ID
  async getById(id: string): Promise<ApiResponse<Pantry | null>> {
    await randomDelay();
    const pantry = mockPantries.find(p => p.id === id);
    return { data: pantry || null, success: !!pantry };
  },

  // Get food availability for a pantry
  async getAvailability(pantryId: string): Promise<ApiResponse<FoodAvailability[]>> {
    await randomDelay();
    const availability = mockFoodAvailability.filter(a => a.pantryId === pantryId);
    return { data: availability, success: true };
  },

  // Get all food availability (for real-time updates)
  async getAllAvailability(): Promise<ApiResponse<FoodAvailability[]>> {
    await randomDelay();
    return { data: mockFoodAvailability, success: true };
  },
};

/**
 * Users/Auth API (mock)
 */
export const usersApi = {
  // Get current user (mock - returns based on role)
  async getCurrentUser(role: 'donor' | 'foodbank' | 'recipient'): Promise<ApiResponse<Donor | FoodBank | null>> {
    await randomDelay();
    if (role === 'donor') {
      return { data: mockDonors[0], success: true };
    } else if (role === 'foodbank') {
      return { data: mockFoodBanks[0], success: true };
    }
    return { data: null, success: true };
  },

  // Get donor profile
  async getDonorProfile(donorId: string): Promise<ApiResponse<Donor | null>> {
    await randomDelay();
    const donor = mockDonors.find(d => d.id === donorId);
    return { data: donor || null, success: !!donor };
  },

  // Get food bank profile
  async getFoodBankProfile(foodBankId: string): Promise<ApiResponse<FoodBank | null>> {
    await randomDelay();
    const foodBank = mockFoodBanks.find(fb => fb.id === foodBankId);
    return { data: foodBank || null, success: !!foodBank };
  },
};

/**
 * Statistics API
 */
export const statsApi = {
  async getDonorStats(donorId: string): Promise<ApiResponse<typeof mockStats.donor>> {
    await randomDelay();
    return { data: mockStats.donor, success: true };
  },

  async getFoodBankStats(foodBankId: string): Promise<ApiResponse<typeof mockStats.foodBank>> {
    await randomDelay();
    return { data: mockStats.foodBank, success: true };
  },

  async getPlatformStats(): Promise<ApiResponse<typeof mockStats.platform>> {
    await randomDelay();
    return { data: mockStats.platform, success: true };
  },
};

/**
 * Unified API export
 */
export const api = {
  donations: donationsApi,
  inventory: inventoryApi,
  pantries: pantriesApi,
  users: usersApi,
  stats: statsApi,
  barcode: barcodeApi,
  reservations: reservationsApi,
};

export default api;

// Re-export types
export * from './types';
