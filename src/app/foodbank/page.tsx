'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { format, differenceInDays } from 'date-fns';
import {
  Warehouse,
  Package,
  Clock,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  Home,
  RefreshCw,
  Users,
  Thermometer,
  X,
  Check,
  Eye,
  ScanLine,
  Camera,
  Plus,
  Info,
  ShoppingCart,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { api, type Donation, type InventoryItem, type ProductDetails } from '@/lib/api';
import { lookupBarcode } from '@/lib/api/openFoodFactsAPI';
import { BarcodeScanner } from '@/components/pantrylink/barcode-scanner';
import Image from 'next/image';

const FOOD_BANK_ID = 'fb-001';

const categoryIcons: Record<string, string> = {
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

const storageTempConfig = {
  ambient: { label: 'Ambient', color: 'bg-gray-100 text-gray-700', icon: '🌡️' },
  refrigerated: { label: 'Refrigerated', color: 'bg-blue-100 text-blue-700', icon: '❄️' },
  frozen: { label: 'Frozen', color: 'bg-cyan-100 text-cyan-700', icon: '🧊' },
};

const storageLocations = [
  'Cold Storage A',
  'Cold Storage B',
  'Freezer 1',
  'Freezer 2',
  'Dry Storage A',
  'Dry Storage B',
  'Receiving Area',
];

export default function FoodBankDashboard() {
  const [pendingDonations, setPendingDonations] = useState<Donation[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [expiringItems, setExpiringItems] = useState<InventoryItem[]>([]);
  const [stats, setStats] = useState<{
    totalInventory: number;
    expiringToday: number;
    expiringSoon: number;
    pendingDonations: number;
    distributedThisMonth: number;
    recipientsServed: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [selectedDonation, setSelectedDonation] = useState<Donation | null>(null);
  const [selectedInventoryItem, setSelectedInventoryItem] = useState<InventoryItem | null>(null);

  // Barcode scanning state
  const [scanDialogOpen, setScanDialogOpen] = useState(false);
  const [cameraScannerOpen, setCameraScannerOpen] = useState(false);
  const [cameraLookingUp, setCameraLookingUp] = useState(false);
  const [barcode, setBarcode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scannedProduct, setScannedProduct] = useState<ProductDetails | null>(null);
  const [scanStep, setScanStep] = useState<'scan' | 'details' | 'confirm'>('scan');
  const [scanFormData, setScanFormData] = useState({
    quantity: 1,
    unit: 'items',
    expirationDate: undefined as Date | undefined,
    storageLocation: '',
    maxPerRecipient: 5,
  });

  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [donationsRes, inventoryRes, expiringRes, statsRes] = await Promise.all([
        api.donations.getPending(),
        api.inventory.getAll(FOOD_BANK_ID),
        api.inventory.getExpiring(FOOD_BANK_ID, 3),
        api.stats.getFoodBankStats(FOOD_BANK_ID),
      ]);

      if (donationsRes.success) setPendingDonations(donationsRes.data);
      if (inventoryRes.success) setInventory(inventoryRes.data);
      if (expiringRes.success) setExpiringItems(expiringRes.data);
      if (statsRes.success) setStats(statsRes.data);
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

  const handleAcceptDonation = async (donation: Donation) => {
    setAcceptingId(donation.id);
    try {
      const result = await api.donations.accept(donation.id, FOOD_BANK_ID);
      if (result.success) {
        await api.inventory.addFromDonation(donation, FOOD_BANK_ID);
        toast({
          title: 'Donation Accepted',
          description: `${donation.itemName} has been added to your inventory.`,
        });
        loadData();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to accept donation.',
        variant: 'destructive',
      });
    } finally {
      setAcceptingId(null);
    }
  };

  const handleBarcodeScan = async () => {
    if (!barcode.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a barcode',
        variant: 'destructive',
      });
      return;
    }

    setScanning(true);
    try {
      const result = await lookupBarcode(barcode.trim());
      if (result.found && result.product) {
        setScannedProduct(result.product);
        setScanStep('details');
        toast({
          title: 'Product Found!',
          description: `${result.product.brand || 'Unknown'} - ${result.product.name}`,
        });
      } else {
        toast({
          title: 'Product Not Found',
          description: result.error || 'Please enter details manually or try another barcode.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Scan Error',
        description: 'Failed to lookup barcode. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setScanning(false);
    }
  };

  const handleCameraBarcodeScan = async (scannedBarcode: string) => {
    setCameraLookingUp(true);
    try {
      const result = await lookupBarcode(scannedBarcode);
      setCameraLookingUp(false);
      setCameraScannerOpen(false);

      if (result.found && result.product) {
        setBarcode(scannedBarcode);
        setScannedProduct(result.product);
        setScanStep('details');
        toast({
          title: 'Product Found!',
          description: `${result.product.brand || 'Unknown'} - ${result.product.name}`,
        });
      } else {
        setBarcode(scannedBarcode);
        toast({
          title: 'Product Not Found',
          description: result.error || 'Barcode not found. You can try entering a different barcode.',
          variant: 'destructive',
        });
      }
    } catch {
      setCameraLookingUp(false);
      setCameraScannerOpen(false);
      toast({
        title: 'Scan Error',
        description: 'Failed to lookup barcode. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleAddScannedItem = async () => {
    if (!scanFormData.expirationDate || !scanFormData.storageLocation) {
      toast({
        title: 'Missing Information',
        description: 'Please fill in all required fields.',
        variant: 'destructive',
      });
      return;
    }

    setScanning(true);
    try {
      const result = await api.barcode.scanAndAdd(barcode, FOOD_BANK_ID, {
        quantity: scanFormData.quantity,
        unit: scanFormData.unit,
        expirationDate: scanFormData.expirationDate.toISOString(),
        storageLocation: scanFormData.storageLocation,
        maxPerRecipient: scanFormData.maxPerRecipient,
      });

      if (result.success) {
        toast({
          title: 'Item Added!',
          description: `${result.data.itemName} has been added to inventory.`,
        });
        resetScanDialog();
        loadData();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add item to inventory.',
        variant: 'destructive',
      });
    } finally {
      setScanning(false);
    }
  };

  const resetScanDialog = () => {
    setScanDialogOpen(false);
    setBarcode('');
    setScannedProduct(null);
    setScanStep('scan');
    setScanFormData({
      quantity: 1,
      unit: 'items',
      expirationDate: undefined,
      storageLocation: '',
      maxPerRecipient: 5,
    });
  };

  const getExpirationStatus = (expirationDate: string) => {
    const days = differenceInDays(new Date(expirationDate), new Date());
    if (days < 0) return { label: 'Expired', color: 'bg-red-500 text-white', urgent: true };
    if (days === 0) return { label: 'Today', color: 'bg-red-100 text-red-800', urgent: true };
    if (days <= 2) return { label: `${days}d`, color: 'bg-orange-100 text-orange-800', urgent: true };
    if (days <= 7) return { label: `${days}d`, color: 'bg-yellow-100 text-yellow-800', urgent: false };
    return { label: `${days}d`, color: 'bg-green-100 text-green-800', urgent: false };
  };

  const capacityPercentage = stats ? (stats.totalInventory / 50000) * 100 : 0;

  // Real barcodes from Open Food Facts for testing
  const demoBarcodes = [
    { code: '3017620422003', name: 'Nutella' },
    { code: '5000159484695', name: 'Heinz Beans' },
    { code: '7622210449283', name: 'Oreo' },
    { code: '8410076472526', name: 'Coca-Cola' },
  ];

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
            <Badge variant="secondary" className="bg-blue-100 text-blue-800">Food Bank</Badge>
          </div>
          <nav className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={loadData}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
            <Link href="/">
              <Button variant="ghost" size="sm">
                <Home className="mr-2 h-4 w-4" />
                Home
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Food Bank Dashboard</h1>
            <p className="text-muted-foreground">City Harvest Food Bank - Manage donations and inventory</p>
          </div>
          <Button size="lg" onClick={() => setScanDialogOpen(true)}>
            <ScanLine className="mr-2 h-5 w-5" />
            Scan Product
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="mb-2 h-4 w-24" />
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))
          ) : (
            <>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Inventory</p>
                      <p className="text-2xl font-bold">{stats?.totalInventory?.toLocaleString() || 0} lbs</p>
                    </div>
                    <Warehouse className="h-8 w-8 text-primary/20" />
                  </div>
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-xs">
                      <span>Capacity</span>
                      <span>{capacityPercentage.toFixed(0)}%</span>
                    </div>
                    <Progress value={capacityPercentage} className="h-2" />
                  </div>
                </CardContent>
              </Card>
              <Card className={stats?.expiringToday && stats.expiringToday > 0 ? 'border-red-200 bg-red-50' : ''}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Expiring Today</p>
                      <p className="text-2xl font-bold text-red-600">{stats?.expiringToday || 0}</p>
                    </div>
                    <AlertTriangle className={cn('h-8 w-8', stats?.expiringToday ? 'text-red-500' : 'text-muted-foreground/20')} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {stats?.expiringSoon || 0} expiring this week
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Pending Donations</p>
                      <p className="text-2xl font-bold">{pendingDonations.length}</p>
                    </div>
                    <Clock className="h-8 w-8 text-primary/20" />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">Awaiting acceptance</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Recipients Served</p>
                      <p className="text-2xl font-bold">{stats?.recipientsServed || 0}</p>
                    </div>
                    <Users className="h-8 w-8 text-primary/20" />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">This month</p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="inventory" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-flex">
            <TabsTrigger value="inventory" className="gap-2">
              <Package className="h-4 w-4" />
              <span className="hidden sm:inline">Inventory</span>
            </TabsTrigger>
            <TabsTrigger value="pending" className="gap-2">
              <Clock className="h-4 w-4" />
              <span className="hidden sm:inline">Pending</span>
              {pendingDonations.length > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 w-5 rounded-full p-0 text-xs">
                  {pendingDonations.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="expiring" className="gap-2">
              <AlertTriangle className="h-4 w-4" />
              <span className="hidden sm:inline">Expiring</span>
              {expiringItems.length > 0 && (
                <Badge variant="destructive" className="ml-1 h-5 w-5 rounded-full p-0 text-xs">
                  {expiringItems.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Inventory Tab */}
          <TabsContent value="inventory">
            <Card>
              <CardHeader>
                <CardTitle>Current Inventory</CardTitle>
                <CardDescription>All items in stock with product details and reservation status</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-64 w-full" />
                ) : inventory.length === 0 ? (
                  <div className="py-12 text-center">
                    <Package className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                    <h3 className="mb-2 text-lg font-semibold">No inventory</h3>
                    <p className="mb-4 text-muted-foreground">Scan products or accept donations to add items.</p>
                    <Button onClick={() => setScanDialogOpen(true)}>
                      <ScanLine className="mr-2 h-4 w-4" />
                      Scan Product
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Item</TableHead>
                          <TableHead className="hidden sm:table-cell">Brand</TableHead>
                          <TableHead>Available</TableHead>
                          <TableHead className="hidden md:table-cell">Reserved</TableHead>
                          <TableHead>Expires</TableHead>
                          <TableHead className="hidden lg:table-cell">Storage</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {inventory.map((item) => {
                          const expStatus = getExpirationStatus(item.expirationDate);
                          const available = item.quantity - (item.reservedQuantity || 0);
                          return (
                            <TableRow key={item.id}>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <span className="text-lg">{categoryIcons[item.category]}</span>
                                  <div>
                                    <span className="font-medium">{item.itemName}</span>
                                    {item.barcode && (
                                      <p className="text-xs text-muted-foreground">#{item.barcode}</p>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="hidden sm:table-cell">
                                {item.brand || '-'}
                              </TableCell>
                              <TableCell>
                                <div>
                                  <span className="font-medium">{available}</span>
                                  <span className="text-muted-foreground"> {item.unit}</span>
                                </div>
                              </TableCell>
                              <TableCell className="hidden md:table-cell">
                                {(item.reservedQuantity || 0) > 0 ? (
                                  <Badge variant="secondary" className="bg-purple-100 text-purple-800">
                                    <ShoppingCart className="mr-1 h-3 w-3" />
                                    {item.reservedQuantity}
                                  </Badge>
                                ) : (
                                  <span className="text-muted-foreground">-</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <Badge className={expStatus.color}>
                                  {expStatus.urgent && '⚠️ '}{format(new Date(item.expirationDate), 'MMM d')}
                                </Badge>
                              </TableCell>
                              <TableCell className="hidden lg:table-cell">
                                {item.storageLocation}
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSelectedInventoryItem(item)}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Pending Donations Tab */}
          <TabsContent value="pending">
            <Card>
              <CardHeader>
                <CardTitle>Available Donations</CardTitle>
                <CardDescription>Review and accept donations from local donors</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-24 w-full" />
                    ))}
                  </div>
                ) : pendingDonations.length === 0 ? (
                  <div className="py-12 text-center">
                    <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-green-500" />
                    <h3 className="mb-2 text-lg font-semibold">All caught up!</h3>
                    <p className="text-muted-foreground">No pending donations at this time.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingDonations.map((donation) => {
                      const expStatus = getExpirationStatus(donation.expirationDate);
                      return (
                        <div
                          key={donation.id}
                          className="flex flex-col gap-4 rounded-lg border p-4 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center"
                        >
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-muted text-2xl">
                            {categoryIcons[donation.category] || '📦'}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between">
                              <h4 className="font-semibold">{donation.itemName}</h4>
                              <Badge className={cn('shrink-0', expStatus.color)}>
                                Exp: {expStatus.label}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {donation.quantity} {donation.unit} ({donation.weight} lbs) • {donation.donorName}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              📍 {donation.pickupAddress}
                            </p>
                          </div>
                          <div className="flex gap-2 sm:flex-col">
                            <Button
                              size="sm"
                              onClick={() => handleAcceptDonation(donation)}
                              disabled={acceptingId === donation.id}
                            >
                              {acceptingId === donation.id ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              ) : (
                                <Check className="mr-2 h-4 w-4" />
                              )}
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedDonation(donation)}
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              Details
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Expiring Items Tab */}
          <TabsContent value="expiring">
            <Card className="border-orange-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-orange-500" />
                  Expiration Warnings
                </CardTitle>
                <CardDescription>Items expiring within the next 3 days that need attention</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-48 w-full" />
                ) : expiringItems.length === 0 ? (
                  <div className="py-12 text-center">
                    <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-green-500" />
                    <h3 className="mb-2 text-lg font-semibold">Looking good!</h3>
                    <p className="text-muted-foreground">No items expiring soon.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {expiringItems.map((item) => {
                      const daysLeft = differenceInDays(new Date(item.expirationDate), new Date());
                      return (
                        <div
                          key={item.id}
                          className={cn(
                            'flex items-center justify-between rounded-lg border p-4',
                            daysLeft <= 0 ? 'border-red-300 bg-red-50' :
                            daysLeft <= 1 ? 'border-orange-300 bg-orange-50' :
                            'border-yellow-300 bg-yellow-50'
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">{categoryIcons[item.category]}</span>
                            <div>
                              <h4 className="font-semibold">{item.itemName}</h4>
                              <p className="text-sm text-muted-foreground">
                                {item.quantity} {item.unit} • {item.storageLocation}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge className={daysLeft <= 0 ? 'bg-red-500 text-white' : daysLeft <= 1 ? 'bg-orange-500 text-white' : 'bg-yellow-500 text-white'}>
                              {daysLeft < 0 ? 'Expired!' :
                               daysLeft === 0 ? 'Expires Today!' :
                               daysLeft === 1 ? 'Expires Tomorrow' :
                               `${daysLeft} days left`}
                            </Badge>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {format(new Date(item.expirationDate), 'MMM d, yyyy')}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Camera Barcode Scanner */}
        <BarcodeScanner
          open={cameraScannerOpen}
          onClose={() => setCameraScannerOpen(false)}
          onScan={handleCameraBarcodeScan}
          isLoading={cameraLookingUp}
        />

        {/* Barcode Scan Dialog */}
        <Dialog open={scanDialogOpen} onOpenChange={(open) => !open && resetScanDialog()}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ScanLine className="h-5 w-5" />
                {scanStep === 'scan' ? 'Scan Product Barcode' :
                 scanStep === 'details' ? 'Product Details' : 'Confirm & Add'}
              </DialogTitle>
              <DialogDescription>
                {scanStep === 'scan' ? 'Enter or scan the product barcode to auto-fill details' :
                 scanStep === 'details' ? 'Review product information and add inventory details' :
                 'Confirm the details before adding to inventory'}
              </DialogDescription>
            </DialogHeader>

            {scanStep === 'scan' && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label>Barcode Number</Label>
                  <div className="flex gap-2">
                    <Input
                      ref={barcodeInputRef}
                      placeholder="Enter barcode (e.g., 012345678901)"
                      value={barcode}
                      onChange={(e) => setBarcode(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleBarcodeScan()}
                    />
                    <Button onClick={handleBarcodeScan} disabled={scanning}>
                      {scanning ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ScanLine className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setCameraScannerOpen(true)}
                >
                  <Camera className="mr-2 h-4 w-4" />
                  Scan with Camera
                </Button>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Demo barcodes to try:</p>
                  <div className="flex flex-wrap gap-2">
                    {demoBarcodes.map((demo) => (
                      <Button
                        key={demo.code}
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setBarcode(demo.code);
                          barcodeInputRef.current?.focus();
                        }}
                      >
                        {demo.name}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {scanStep === 'details' && scannedProduct && (
              <div className="space-y-6">
                {/* Product Info */}
                <div className="flex items-start gap-4 rounded-lg bg-muted p-4">
                  {scannedProduct.imageUrl ? (
                    <div className="relative h-16 w-16 flex-shrink-0 rounded-lg overflow-hidden bg-white">
                      <Image
                        src={scannedProduct.imageUrl}
                        alt={scannedProduct.name}
                        fill
                        className="object-contain"
                        unoptimized
                      />
                    </div>
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-white text-3xl">
                      {categoryIcons[scannedProduct.category]}
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-muted-foreground">{scannedProduct.brand}</p>
                    <h3 className="font-semibold">{scannedProduct.name}</h3>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {scannedProduct.allergens.map((allergen) => (
                        <Badge key={allergen} variant="destructive" className="text-xs">
                          {allergen}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Nutrition Preview */}
                <div className="rounded-lg border p-4">
                  <h4 className="mb-2 text-sm font-medium">Nutrition Facts</h4>
                  <div className="grid grid-cols-3 gap-2 text-center text-sm">
                    <div className="rounded bg-muted p-2">
                      <p className="font-bold">{scannedProduct.nutrition.calories}</p>
                      <p className="text-xs text-muted-foreground">Calories</p>
                    </div>
                    <div className="rounded bg-muted p-2">
                      <p className="font-bold">{scannedProduct.nutrition.protein}</p>
                      <p className="text-xs text-muted-foreground">Protein</p>
                    </div>
                    <div className="rounded bg-muted p-2">
                      <p className="font-bold">{scannedProduct.nutrition.totalCarbs}</p>
                      <p className="text-xs text-muted-foreground">Carbs</p>
                    </div>
                  </div>
                </div>

                {/* Inventory Details Form */}
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Quantity *</Label>
                      <Input
                        type="number"
                        min="1"
                        value={scanFormData.quantity}
                        onChange={(e) => setScanFormData({ ...scanFormData, quantity: parseInt(e.target.value) || 1 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Unit</Label>
                      <Select
                        value={scanFormData.unit}
                        onValueChange={(v) => setScanFormData({ ...scanFormData, unit: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="items">Items</SelectItem>
                          <SelectItem value="cans">Cans</SelectItem>
                          <SelectItem value="bottles">Bottles</SelectItem>
                          <SelectItem value="packages">Packages</SelectItem>
                          <SelectItem value="lbs">Pounds</SelectItem>
                          <SelectItem value="gallons">Gallons</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Expiration Date *</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            'w-full justify-start text-left font-normal',
                            !scanFormData.expirationDate && 'text-muted-foreground'
                          )}
                        >
                          {scanFormData.expirationDate
                            ? format(scanFormData.expirationDate, 'PPP')
                            : 'Select expiration date'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={scanFormData.expirationDate}
                          onSelect={(date) => setScanFormData({ ...scanFormData, expirationDate: date })}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <Label>Storage Location *</Label>
                    <Select
                      value={scanFormData.storageLocation}
                      onValueChange={(v) => setScanFormData({ ...scanFormData, storageLocation: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select location" />
                      </SelectTrigger>
                      <SelectContent>
                        {storageLocations.map((loc) => (
                          <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Max Per Recipient</Label>
                    <Input
                      type="number"
                      min="1"
                      value={scanFormData.maxPerRecipient}
                      onChange={(e) => setScanFormData({ ...scanFormData, maxPerRecipient: parseInt(e.target.value) || 5 })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Limits how many each recipient can reserve
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setScanStep('scan')}>
                    Back
                  </Button>
                  <Button className="flex-1" onClick={handleAddScannedItem} disabled={scanning}>
                    {scanning && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Add to Inventory
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Donation Details Dialog */}
        <Dialog open={!!selectedDonation} onOpenChange={() => setSelectedDonation(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Donation Details</DialogTitle>
            </DialogHeader>
            {selectedDonation && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{categoryIcons[selectedDonation.category]}</span>
                  <div>
                    <h3 className="text-lg font-semibold">{selectedDonation.itemName}</h3>
                    <p className="text-sm text-muted-foreground">from {selectedDonation.donorName}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 rounded-lg bg-muted p-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Quantity</p>
                    <p className="font-medium">{selectedDonation.quantity} {selectedDonation.unit}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Weight</p>
                    <p className="font-medium">{selectedDonation.weight} lbs</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Category</p>
                    <p className="font-medium capitalize">{selectedDonation.category.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Expires</p>
                    <p className="font-medium">{format(new Date(selectedDonation.expirationDate), 'MMM d, yyyy')}</p>
                  </div>
                </div>
                {selectedDonation.description && (
                  <div>
                    <p className="text-xs text-muted-foreground">Description</p>
                    <p className="text-sm">{selectedDonation.description}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-muted-foreground">Pickup Address</p>
                  <p className="text-sm">{selectedDonation.pickupAddress}</p>
                </div>
                <div className="flex gap-2 pt-4">
                  <Button
                    className="flex-1"
                    onClick={() => {
                      handleAcceptDonation(selectedDonation);
                      setSelectedDonation(null);
                    }}
                  >
                    <Check className="mr-2 h-4 w-4" />
                    Accept Donation
                  </Button>
                  <Button variant="outline" onClick={() => setSelectedDonation(null)}>
                    Close
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Inventory Item Details Dialog */}
        <Dialog open={!!selectedInventoryItem} onOpenChange={() => setSelectedInventoryItem(null)}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Product Details</DialogTitle>
            </DialogHeader>
            {selectedInventoryItem && (
              <div className="space-y-6">
                {/* Product Header */}
                <div className="flex items-start gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-muted text-3xl">
                    {categoryIcons[selectedInventoryItem.category]}
                  </div>
                  <div className="flex-1">
                    {selectedInventoryItem.brand && (
                      <p className="text-sm text-muted-foreground">{selectedInventoryItem.brand}</p>
                    )}
                    <h3 className="text-lg font-semibold">{selectedInventoryItem.itemName}</h3>
                    {selectedInventoryItem.barcode && (
                      <p className="text-xs text-muted-foreground">Barcode: {selectedInventoryItem.barcode}</p>
                    )}
                  </div>
                </div>

                {/* Stock Info */}
                <div className="grid grid-cols-3 gap-4 rounded-lg bg-muted p-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold">{selectedInventoryItem.quantity - (selectedInventoryItem.reservedQuantity || 0)}</p>
                    <p className="text-xs text-muted-foreground">Available</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-purple-600">{selectedInventoryItem.reservedQuantity || 0}</p>
                    <p className="text-xs text-muted-foreground">Reserved</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold">{selectedInventoryItem.maxPerRecipient || 5}</p>
                    <p className="text-xs text-muted-foreground">Max/Person</p>
                  </div>
                </div>

                {/* Allergens */}
                {selectedInventoryItem.allergens && selectedInventoryItem.allergens.length > 0 && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                    <h4 className="mb-2 flex items-center gap-2 font-medium text-red-800">
                      <AlertTriangle className="h-4 w-4" />
                      Allergen Warning
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedInventoryItem.allergens.map((allergen) => (
                        <Badge key={allergen} variant="destructive">
                          {allergen}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Ingredients */}
                {selectedInventoryItem.ingredients && selectedInventoryItem.ingredients.length > 0 && (
                  <div>
                    <h4 className="mb-2 font-medium">Ingredients</h4>
                    <p className="text-sm text-muted-foreground">
                      {selectedInventoryItem.ingredients.join(', ')}
                    </p>
                  </div>
                )}

                {/* Nutrition Facts */}
                {selectedInventoryItem.nutrition && (
                  <div className="rounded-lg border p-4">
                    <h4 className="mb-3 font-medium">Nutrition Facts</h4>
                    <p className="mb-2 text-sm text-muted-foreground">
                      Serving Size: {selectedInventoryItem.nutrition.servingSize}
                    </p>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between border-b pb-1">
                        <span className="font-bold">Calories</span>
                        <span className="font-bold">{selectedInventoryItem.nutrition.calories}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Fat</span>
                        <span>{selectedInventoryItem.nutrition.totalFat}</span>
                      </div>
                      <div className="flex justify-between pl-4 text-muted-foreground">
                        <span>Saturated Fat</span>
                        <span>{selectedInventoryItem.nutrition.saturatedFat}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Cholesterol</span>
                        <span>{selectedInventoryItem.nutrition.cholesterol}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Sodium</span>
                        <span>{selectedInventoryItem.nutrition.sodium}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Carbohydrates</span>
                        <span>{selectedInventoryItem.nutrition.totalCarbs}</span>
                      </div>
                      <div className="flex justify-between pl-4 text-muted-foreground">
                        <span>Dietary Fiber</span>
                        <span>{selectedInventoryItem.nutrition.dietaryFiber}</span>
                      </div>
                      <div className="flex justify-between pl-4 text-muted-foreground">
                        <span>Sugars</span>
                        <span>{selectedInventoryItem.nutrition.sugars}</span>
                      </div>
                      <div className="flex justify-between border-t pt-1">
                        <span className="font-bold">Protein</span>
                        <span className="font-bold">{selectedInventoryItem.nutrition.protein}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Storage Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Storage Location</p>
                    <p className="font-medium">{selectedInventoryItem.storageLocation}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Temperature</p>
                    <Badge className={storageTempConfig[selectedInventoryItem.storageTemp].color}>
                      {storageTempConfig[selectedInventoryItem.storageTemp].icon} {storageTempConfig[selectedInventoryItem.storageTemp].label}
                    </Badge>
                  </div>
                </div>

                {/* Reservations */}
                {selectedInventoryItem.reservations && selectedInventoryItem.reservations.length > 0 && (
                  <div>
                    <h4 className="mb-2 font-medium">Active Reservations</h4>
                    <div className="space-y-2">
                      {selectedInventoryItem.reservations.map((res) => (
                        <div key={res.id} className="flex items-center justify-between rounded-lg bg-muted p-3">
                          <div>
                            <p className="font-medium">{res.recipientName}</p>
                            <p className="text-xs text-muted-foreground">
                              {res.quantity} {selectedInventoryItem.unit} • Reserved {format(new Date(res.reservedAt), 'MMM d')}
                            </p>
                          </div>
                          <Badge variant={res.status === 'confirmed' ? 'default' : 'secondary'}>
                            {res.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Button className="w-full" variant="outline" onClick={() => setSelectedInventoryItem(null)}>
                  Close
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
