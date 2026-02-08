// API Types for Food Distribution Platform

export type UserRole = 'donor' | 'foodbank' | 'recipient';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  avatar?: string;
  createdAt: string;
}

export interface Donor extends User {
  role: 'donor';
  organization?: string;
  donationsCount: number;
  totalWeight: number;
}

export interface FoodBank extends User {
  role: 'foodbank';
  organizationName: string;
  address: string;
  location: {
    latitude: number;
    longitude: number;
  };
  operatingHours: string;
  contactPhone: string;
  capacity: number;
  currentInventory: number;
}

export interface RecipientUser extends User {
  role: 'recipient';
  householdSize: number;
  dietaryRestrictions: string[];
  address?: string;
  location?: {
    latitude: number;
    longitude: number;
  };
}

export type DonationStatus =
  | 'pending'
  | 'accepted'
  | 'in_transit'
  | 'received'
  | 'distributed'
  | 'expired'
  | 'cancelled';

export interface Donation {
  id: string;
  donorId: string;
  donorName: string;
  foodBankId?: string;
  foodBankName?: string;
  itemName: string;
  description?: string;
  category: FoodCategory;
  quantity: number;
  unit: string;
  weight: number;
  expirationDate: string;
  photoUrl?: string;
  pickupAddress: string;
  pickupLocation: {
    latitude: number;
    longitude: number;
  };
  status: DonationStatus;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export type FoodCategory =
  | 'produce'
  | 'dairy'
  | 'meat'
  | 'bakery'
  | 'canned'
  | 'frozen'
  | 'dry_goods'
  | 'beverages'
  | 'prepared'
  | 'other';

export interface NutritionInfo {
  servingSize: string;
  calories: number;
  totalFat: string;
  saturatedFat: string;
  cholesterol: string;
  sodium: string;
  totalCarbs: string;
  dietaryFiber: string;
  sugars: string;
  protein: string;
}

export interface ProductDetails {
  barcode: string;
  brand: string;
  name: string;
  description?: string;
  imageUrl?: string;
  ingredients: string[];
  allergens: string[];
  nutrition: NutritionInfo;
  category: FoodCategory;
  storageInstructions?: string;
}

export interface InventoryItem {
  id: string;
  foodBankId: string;
  donationId?: string;
  itemName: string;
  category: FoodCategory;
  quantity: number;
  unit: string;
  weight: number;
  expirationDate: string;
  storageLocation: string;
  storageTemp: 'ambient' | 'refrigerated' | 'frozen';
  receivedAt: string;
  status: 'available' | 'reserved' | 'distributed' | 'expired';
  allergens: string[];
  dietaryTags: string[];
  // Enhanced product details from barcode scan
  barcode?: string;
  brand?: string;
  ingredients?: string[];
  nutrition?: NutritionInfo;
  imageUrl?: string;
  // Reservation info
  reservedQuantity?: number;
  maxPerRecipient?: number;
  reservations?: Reservation[];
}

export interface Reservation {
  id: string;
  recipientId: string;
  recipientName: string;
  inventoryItemId: string;
  quantity: number;
  status: 'pending' | 'confirmed' | 'picked_up' | 'cancelled' | 'expired';
  reservedAt: string;
  expiresAt: string;
  pickupBy?: string;
}

export interface Pantry {
  id: string;
  name: string;
  address: string;
  location: {
    latitude: number;
    longitude: number;
  };
  phone: string;
  email?: string;
  website?: string;
  operatingHours: {
    [key: string]: { open: string; close: string } | null;
  };
  services: string[];
  requirements?: string[];
  currentAvailability: AvailabilityLevel;
  distance?: number;
  itemsAvailable: number;
  lastUpdated: string;
}

export type AvailabilityLevel = 'high' | 'medium' | 'low' | 'closed';

export interface FoodAvailability {
  pantryId: string;
  pantryName: string;
  category: FoodCategory;
  items: {
    name: string;
    quantity: number;
    expiresIn: number; // days
  }[];
  lastUpdated: string;
}

// API Response types
export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Form types
export interface DonationFormData {
  itemName: string;
  description?: string;
  category: FoodCategory;
  quantity: number;
  unit: string;
  weight: number;
  expirationDate: Date;
  pickupAddress: string;
  notes?: string;
  photo?: File;
}
