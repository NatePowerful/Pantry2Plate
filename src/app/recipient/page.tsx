'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { format, differenceInDays } from 'date-fns';
import {
  MapPin,
  Clock,
  Phone,
  ExternalLink,
  Navigation,
  Package,
  Search,
  Filter,
  List,
  Map as MapIcon,
  ChevronRight,
  Home,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Info,
  ShoppingCart,
  X,
  AlertTriangle,
  Minus,
  Plus,
  Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { api, type Pantry, type InventoryItem, type Reservation, type AvailabilityLevel } from '@/lib/api';

// Mock recipient ID (in real app, would come from auth)
const RECIPIENT_ID = 'recipient-001';
const RECIPIENT_NAME = 'John Smith';

const availabilityConfig: Record<AvailabilityLevel, { label: string; color: string; icon: React.ElementType }> = {
  high: { label: 'Well Stocked', color: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle2 },
  medium: { label: 'Limited Stock', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: AlertCircle },
  low: { label: 'Low Stock', color: 'bg-red-100 text-red-800 border-red-200', icon: AlertCircle },
  closed: { label: 'Closed', color: 'bg-gray-100 text-gray-800 border-gray-200', icon: Info },
};

const categoryLabels: Record<string, string> = {
  produce: 'Fresh Produce',
  dairy: 'Dairy & Eggs',
  meat: 'Meat & Protein',
  bakery: 'Bread & Bakery',
  canned: 'Canned Goods',
  frozen: 'Frozen Foods',
  dry_goods: 'Dry Goods',
  beverages: 'Beverages',
  prepared: 'Prepared Meals',
  other: 'Other Items',
};

const categoryEmojis: Record<string, string> = {
  produce: '🥬',
  dairy: '🥛',
  meat: '🍖',
  bakery: '🍞',
  canned: '🥫',
  frozen: '❄️',
  dry_goods: '🌾',
  beverages: '🥤',
  prepared: '🍱',
  other: '📦',
};

const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export default function RecipientPage() {
  const [pantries, setPantries] = useState<Pantry[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [myReservations, setMyReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'distance' | 'availability'>('distance');
  const [selectedPantry, setSelectedPantry] = useState<Pantry | null>(null);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [reserveQuantity, setReserveQuantity] = useState(1);
  const [reserving, setReserving] = useState(false);
  const [activeTab, setActiveTab] = useState<'browse' | 'reservations'>('browse');
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pantriesRes, inventoryRes, reservationsRes] = await Promise.all([
        api.pantries.getNearby(34.0522, -118.2437, 15),
        api.inventory.getAll('fb-001'), // Get inventory for demo
        api.reservations.getByRecipient(RECIPIENT_ID),
      ]);

      if (pantriesRes.success) setPantries(pantriesRes.data);
      if (inventoryRes.success) setInventory(inventoryRes.data.filter(i => i.status === 'available'));
      if (reservationsRes.success) setMyReservations(reservationsRes.data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReserve = async () => {
    if (!selectedItem) return;

    setReserving(true);
    try {
      const result = await api.reservations.create(
        RECIPIENT_ID,
        RECIPIENT_NAME,
        selectedItem.id,
        reserveQuantity
      );

      if (result.success) {
        toast({
          title: 'Reserved!',
          description: `${reserveQuantity} ${selectedItem.unit} of ${selectedItem.itemName} has been reserved.`,
        });
        setSelectedItem(null);
        setReserveQuantity(1);
        loadData();
      } else {
        toast({
          title: 'Cannot Reserve',
          description: result.message || 'Unable to complete reservation.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to reserve item. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setReserving(false);
    }
  };

  const handleCancelReservation = async (reservationId: string) => {
    try {
      const result = await api.reservations.cancel(reservationId);
      if (result.success) {
        toast({
          title: 'Cancelled',
          description: 'Your reservation has been cancelled.',
        });
        loadData();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to cancel reservation.',
        variant: 'destructive',
      });
    }
  };

  const getCurrentDayHours = (pantry: Pantry) => {
    const today = dayNames[new Date().getDay()];
    const hours = pantry.operatingHours[today];
    if (!hours) return 'Closed Today';
    return `${hours.open} - ${hours.close}`;
  };

  const isOpenNow = (pantry: Pantry) => {
    const today = dayNames[new Date().getDay()];
    const hours = pantry.operatingHours[today];
    if (!hours) return false;

    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();

    const parseTime = (timeStr: string) => {
      const [time, period] = timeStr.split(' ');
      let [hours, minutes] = time.split(':').map(Number);
      if (period === 'PM' && hours !== 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;
      return hours * 60 + (minutes || 0);
    };

    const openTime = parseTime(hours.open);
    const closeTime = parseTime(hours.close);

    return currentTime >= openTime && currentTime <= closeTime;
  };

  const filteredPantries = pantries
    .filter(pantry =>
      pantry.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pantry.address.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'distance') {
        return (a.distance || 0) - (b.distance || 0);
      }
      const availOrder = { high: 0, medium: 1, low: 2, closed: 3 };
      return availOrder[a.currentAvailability] - availOrder[b.currentAvailability];
    });

  const getDirectionsUrl = (pantry: Pantry) => {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(pantry.address)}`;
  };

  const getExpirationStatus = (expirationDate: string) => {
    const days = differenceInDays(new Date(expirationDate), new Date());
    if (days < 0) return { label: 'Expired', color: 'bg-red-500 text-white', urgent: true };
    if (days === 0) return { label: 'Today', color: 'bg-red-100 text-red-800', urgent: true };
    if (days <= 2) return { label: `${days}d`, color: 'bg-orange-100 text-orange-800', urgent: true };
    if (days <= 7) return { label: `${days}d`, color: 'bg-yellow-100 text-yellow-800', urgent: false };
    return { label: `${days}d`, color: 'bg-green-100 text-green-800', urgent: false };
  };

  const activeReservations = myReservations.filter(r =>
    r.status === 'pending' || r.status === 'confirmed'
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary">
                <Package className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-primary">Pantry2Plate</span>
            </Link>
          </div>
          <nav className="flex items-center gap-2">
            {activeReservations.length > 0 && (
              <Button
                variant={activeTab === 'reservations' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveTab('reservations')}
              >
                <ShoppingCart className="mr-2 h-4 w-4" />
                My Reservations
                <Badge variant="secondary" className="ml-2">
                  {activeReservations.length}
                </Badge>
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={loadData}>
              <RefreshCw className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Link href="/">
              <Button variant="ghost" size="sm">
                <Home className="mr-2 h-4 w-4" />
                <span className="hidden sm:inline">Home</span>
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Tabs for Browse/Reservations */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'browse' | 'reservations')}>
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                {activeTab === 'browse' ? 'Find Food Near You' : 'My Reservations'}
              </h1>
              <p className="text-muted-foreground">
                {activeTab === 'browse'
                  ? 'Browse available food items and reserve what you need'
                  : 'Manage your food reservations'}
              </p>
            </div>
            <TabsList>
              <TabsTrigger value="browse">Browse Food</TabsTrigger>
              <TabsTrigger value="reservations" className="gap-2">
                Reservations
                {activeReservations.length > 0 && (
                  <Badge variant="secondary">{activeReservations.length}</Badge>
                )}
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Browse Tab */}
          <TabsContent value="browse" className="space-y-6">
            {/* Search and Filters */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:max-w-md">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by item name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            {/* Available Items Grid */}
            <div>
              <h2 className="mb-4 text-xl font-semibold">Available Items</h2>
              {loading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Card key={i}>
                      <CardContent className="p-4">
                        <Skeleton className="mb-3 h-12 w-12 rounded-lg" />
                        <Skeleton className="mb-2 h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : inventory.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Package className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                    <h3 className="mb-2 text-lg font-semibold">No items available</h3>
                    <p className="text-muted-foreground">Check back later for new items.</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {inventory
                    .filter(item =>
                      item.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      (item.brand && item.brand.toLowerCase().includes(searchQuery.toLowerCase()))
                    )
                    .map((item) => {
                      const expStatus = getExpirationStatus(item.expirationDate);
                      const available = item.quantity - (item.reservedQuantity || 0);
                      const hasReservation = myReservations.some(
                        r => r.inventoryItemId === item.id &&
                        (r.status === 'pending' || r.status === 'confirmed')
                      );

                      return (
                        <Card
                          key={item.id}
                          className={cn(
                            'cursor-pointer transition-all hover:shadow-md',
                            hasReservation && 'border-purple-200 bg-purple-50'
                          )}
                          onClick={() => {
                            setSelectedItem(item);
                            setReserveQuantity(1);
                          }}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-2xl">
                                  {categoryEmojis[item.category]}
                                </div>
                                <div>
                                  {item.brand && (
                                    <p className="text-xs text-muted-foreground">{item.brand}</p>
                                  )}
                                  <h3 className="font-semibold">{item.itemName}</h3>
                                  <p className="text-sm text-muted-foreground">
                                    {available} {item.unit} available
                                  </p>
                                </div>
                              </div>
                              {hasReservation && (
                                <Badge className="bg-purple-100 text-purple-800">
                                  <ShoppingCart className="mr-1 h-3 w-3" />
                                  Reserved
                                </Badge>
                              )}
                            </div>

                            <div className="mt-3 flex items-center justify-between">
                              <Badge className={expStatus.color}>
                                Expires: {format(new Date(item.expirationDate), 'MMM d')}
                              </Badge>
                              {item.allergens && item.allergens.length > 0 && (
                                <Badge variant="outline" className="border-red-200 text-red-700">
                                  <AlertTriangle className="mr-1 h-3 w-3" />
                                  Allergens
                                </Badge>
                              )}
                            </div>

                            {item.maxPerRecipient && (
                              <p className="mt-2 text-xs text-muted-foreground">
                                Limit: {item.maxPerRecipient} per person
                              </p>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Nearby Pantries */}
            <div>
              <h2 className="mb-4 text-xl font-semibold">Nearby Pantries</h2>
              <div className="space-y-4">
                {loading ? (
                  Array.from({ length: 2 }).map((_, i) => (
                    <Card key={i}>
                      <CardContent className="p-4">
                        <Skeleton className="mb-2 h-6 w-48" />
                        <Skeleton className="h-4 w-64" />
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  filteredPantries.slice(0, 3).map((pantry) => {
                    const availability = availabilityConfig[pantry.currentAvailability];
                    const open = isOpenNow(pantry);

                    return (
                      <Card key={pantry.id} className="overflow-hidden">
                        <CardContent className="p-4">
                          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-semibold">{pantry.name}</h3>
                                <Badge variant={open ? 'default' : 'secondary'} className="text-xs">
                                  {open ? 'Open' : 'Closed'}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {pantry.distance?.toFixed(1)} miles • {getCurrentDayHours(pantry)}
                              </p>
                              <p className="mt-1 text-sm text-muted-foreground">
                                <MapPin className="mr-1 inline h-3 w-3" />
                                {pantry.address}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedPantry(pantry)}
                              >
                                Details
                              </Button>
                              <Button size="sm" asChild>
                                <a
                                  href={getDirectionsUrl(pantry)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <Navigation className="mr-2 h-4 w-4" />
                                  Directions
                                </a>
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>
            </div>
          </TabsContent>

          {/* Reservations Tab */}
          <TabsContent value="reservations">
            {activeReservations.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <ShoppingCart className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                  <h3 className="mb-2 text-lg font-semibold">No active reservations</h3>
                  <p className="mb-4 text-muted-foreground">
                    Browse available items and reserve what you need.
                  </p>
                  <Button onClick={() => setActiveTab('browse')}>
                    Browse Food Items
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {activeReservations.map((reservation) => {
                  const item = inventory.find(i => i.id === reservation.inventoryItemId);

                  return (
                    <Card key={reservation.id}>
                      <CardContent className="p-4">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-start gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-2xl">
                              {item ? categoryEmojis[item.category] : '📦'}
                            </div>
                            <div>
                              <h3 className="font-semibold">
                                {item?.itemName || 'Unknown Item'}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {reservation.quantity} {item?.unit || 'items'} reserved
                              </p>
                              <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                                <Calendar className="h-3 w-3" />
                                Reserved {format(new Date(reservation.reservedAt), 'MMM d, h:mm a')}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge variant={reservation.status === 'confirmed' ? 'default' : 'secondary'}>
                              {reservation.status}
                            </Badge>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleCancelReservation(reservation.id)}
                            >
                              <X className="mr-2 h-4 w-4" />
                              Cancel
                            </Button>
                          </div>
                        </div>

                        {reservation.pickupBy && (
                          <div className="mt-3 rounded-lg bg-yellow-50 p-3">
                            <p className="text-sm text-yellow-800">
                              <Clock className="mr-1 inline h-4 w-4" />
                              Pick up by: {format(new Date(reservation.pickupBy), 'MMM d, h:mm a')}
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Item Details & Reserve Dialog */}
        <Dialog open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[550px]">
            {selectedItem && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <span className="text-2xl">{categoryEmojis[selectedItem.category]}</span>
                    {selectedItem.itemName}
                  </DialogTitle>
                  {selectedItem.brand && (
                    <DialogDescription>{selectedItem.brand}</DialogDescription>
                  )}
                </DialogHeader>

                <div className="space-y-6">
                  {/* Availability */}
                  <div className="grid grid-cols-2 gap-4 rounded-lg bg-muted p-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold">
                        {selectedItem.quantity - (selectedItem.reservedQuantity || 0)}
                      </p>
                      <p className="text-xs text-muted-foreground">Available</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">{selectedItem.maxPerRecipient || 5}</p>
                      <p className="text-xs text-muted-foreground">Max per person</p>
                    </div>
                  </div>

                  {/* Expiration Warning */}
                  {differenceInDays(new Date(selectedItem.expirationDate), new Date()) <= 3 && (
                    <div className="rounded-lg border border-orange-200 bg-orange-50 p-4">
                      <p className="flex items-center gap-2 text-sm font-medium text-orange-800">
                        <AlertTriangle className="h-4 w-4" />
                        Expires {format(new Date(selectedItem.expirationDate), 'MMMM d, yyyy')}
                      </p>
                    </div>
                  )}

                  {/* Allergens */}
                  {selectedItem.allergens && selectedItem.allergens.length > 0 && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                      <h4 className="mb-2 flex items-center gap-2 font-medium text-red-800">
                        <AlertTriangle className="h-4 w-4" />
                        Contains Allergens
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedItem.allergens.map((allergen) => (
                          <Badge key={allergen} variant="destructive">
                            {allergen}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Ingredients */}
                  {selectedItem.ingredients && selectedItem.ingredients.length > 0 && (
                    <div>
                      <h4 className="mb-2 font-medium">Ingredients</h4>
                      <p className="text-sm text-muted-foreground">
                        {selectedItem.ingredients.join(', ')}
                      </p>
                    </div>
                  )}

                  {/* Nutrition Facts */}
                  {selectedItem.nutrition && (
                    <Accordion type="single" collapsible>
                      <AccordionItem value="nutrition">
                        <AccordionTrigger>Nutrition Facts</AccordionTrigger>
                        <AccordionContent>
                          <div className="rounded-lg border p-4">
                            <p className="mb-2 text-sm text-muted-foreground">
                              Serving Size: {selectedItem.nutrition.servingSize}
                            </p>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between border-b pb-1">
                                <span className="font-bold">Calories</span>
                                <span className="font-bold">{selectedItem.nutrition.calories}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Total Fat</span>
                                <span>{selectedItem.nutrition.totalFat}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Sodium</span>
                                <span>{selectedItem.nutrition.sodium}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Total Carbs</span>
                                <span>{selectedItem.nutrition.totalCarbs}</span>
                              </div>
                              <div className="flex justify-between pl-4 text-muted-foreground">
                                <span>Sugars</span>
                                <span>{selectedItem.nutrition.sugars}</span>
                              </div>
                              <div className="flex justify-between border-t pt-1">
                                <span className="font-bold">Protein</span>
                                <span className="font-bold">{selectedItem.nutrition.protein}</span>
                              </div>
                            </div>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  )}

                  {/* Dietary Tags */}
                  {selectedItem.dietaryTags && selectedItem.dietaryTags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {selectedItem.dietaryTags.map((tag) => (
                        <Badge key={tag} variant="outline" className="bg-green-50 text-green-700">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Reserve Section */}
                  {(() => {
                    const hasExistingReservation = myReservations.some(
                      r => r.inventoryItemId === selectedItem.id &&
                      (r.status === 'pending' || r.status === 'confirmed')
                    );
                    const available = selectedItem.quantity - (selectedItem.reservedQuantity || 0);
                    const maxAllowed = Math.min(selectedItem.maxPerRecipient || 5, available);

                    if (hasExistingReservation) {
                      return (
                        <div className="rounded-lg border border-purple-200 bg-purple-50 p-4 text-center">
                          <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-purple-600" />
                          <p className="font-medium text-purple-800">
                            You have already reserved this item
                          </p>
                          <p className="text-sm text-purple-600">
                            Check your reservations tab for details
                          </p>
                        </div>
                      );
                    }

                    if (available <= 0) {
                      return (
                        <div className="rounded-lg bg-gray-100 p-4 text-center">
                          <p className="font-medium text-gray-600">Out of Stock</p>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Quantity to Reserve</span>
                          <div className="flex items-center gap-3">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => setReserveQuantity(Math.max(1, reserveQuantity - 1))}
                              disabled={reserveQuantity <= 1}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="w-8 text-center text-lg font-bold">{reserveQuantity}</span>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => setReserveQuantity(Math.min(maxAllowed, reserveQuantity + 1))}
                              disabled={reserveQuantity >= maxAllowed}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        <Button
                          className="w-full"
                          size="lg"
                          onClick={handleReserve}
                          disabled={reserving}
                        >
                          {reserving ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <ShoppingCart className="mr-2 h-4 w-4" />
                          )}
                          Reserve {reserveQuantity} {selectedItem.unit}
                        </Button>

                        <p className="text-center text-xs text-muted-foreground">
                          Reservation valid for 24 hours
                        </p>
                      </div>
                    );
                  })()}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Pantry Details Dialog */}
        <Dialog open={!!selectedPantry} onOpenChange={() => setSelectedPantry(null)}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[500px]">
            {selectedPantry && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    {selectedPantry.name}
                    <Badge variant={isOpenNow(selectedPantry) ? 'default' : 'secondary'}>
                      {isOpenNow(selectedPantry) ? 'Open' : 'Closed'}
                    </Badge>
                  </DialogTitle>
                  <DialogDescription>
                    {selectedPantry.distance?.toFixed(1)} miles away
                  </DialogDescription>
                </DialogHeader>

                <Tabs defaultValue="info">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="info">Info</TabsTrigger>
                    <TabsTrigger value="hours">Hours</TabsTrigger>
                  </TabsList>

                  <TabsContent value="info" className="space-y-4">
                    <div className="flex items-start gap-3">
                      <MapPin className="mt-0.5 h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">{selectedPantry.address}</p>
                        <a
                          href={getDirectionsUrl(selectedPantry)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline"
                        >
                          Get directions
                        </a>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Phone className="h-5 w-5 text-muted-foreground" />
                      <a href={`tel:${selectedPantry.phone}`} className="text-primary hover:underline">
                        {selectedPantry.phone}
                      </a>
                    </div>

                    <div>
                      <h4 className="mb-2 font-medium">Services Offered</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedPantry.services.map((service) => (
                          <Badge key={service} variant="secondary">
                            {service}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {selectedPantry.requirements && selectedPantry.requirements.length > 0 && (
                      <div className="rounded-lg bg-yellow-50 p-4">
                        <h4 className="mb-2 font-medium text-yellow-800">Requirements</h4>
                        <ul className="list-inside list-disc space-y-1 text-sm text-yellow-700">
                          {selectedPantry.requirements.map((req) => (
                            <li key={req}>{req}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="hours">
                    <div className="space-y-2">
                      {dayNames.map((day) => {
                        const hours = selectedPantry.operatingHours[day];
                        const isToday = day === dayNames[new Date().getDay()];
                        return (
                          <div
                            key={day}
                            className={cn(
                              'flex items-center justify-between rounded-lg p-3',
                              isToday ? 'bg-primary/10' : 'bg-muted/50'
                            )}
                          >
                            <span className={cn('capitalize', isToday && 'font-medium')}>
                              {day}
                              {isToday && <Badge className="ml-2" variant="secondary">Today</Badge>}
                            </span>
                            <span className={hours ? 'text-foreground' : 'text-muted-foreground'}>
                              {hours ? `${hours.open} - ${hours.close}` : 'Closed'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </TabsContent>
                </Tabs>

                <div className="mt-4 flex gap-2">
                  <Button className="flex-1" asChild>
                    <a
                      href={getDirectionsUrl(selectedPantry)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Navigation className="mr-2 h-4 w-4" />
                      Get Directions
                    </a>
                  </Button>
                  <Button variant="outline" asChild>
                    <a href={`tel:${selectedPantry.phone}`}>
                      <Phone className="mr-2 h-4 w-4" />
                      Call
                    </a>
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
