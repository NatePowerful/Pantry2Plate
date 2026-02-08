'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import {
  Heart,
  Package,
  Plus,
  CalendarIcon,
  Upload,
  Clock,
  CheckCircle2,
  Loader2,
  AlertCircle,
  MapPin,
  TrendingUp,
  Home,
  X,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { api, type Donation, type FoodCategory } from '@/lib/api';

// Form validation schema
const donationFormSchema = z.object({
  itemName: z.string().min(2, 'Item name must be at least 2 characters'),
  description: z.string().optional(),
  category: z.enum(['produce', 'dairy', 'meat', 'bakery', 'canned', 'frozen', 'dry_goods', 'beverages', 'prepared', 'other'] as const),
  quantity: z.number().min(1, 'Quantity must be at least 1'),
  unit: z.string().min(1, 'Unit is required'),
  weight: z.number().min(0.1, 'Weight must be greater than 0'),
  expirationDate: z.date({ required_error: 'Expiration date is required' }),
  pickupAddress: z.string().min(5, 'Please enter a valid address'),
  notes: z.string().optional(),
});

type DonationFormData = z.infer<typeof donationFormSchema>;

const categories: { value: FoodCategory; label: string }[] = [
  { value: 'produce', label: 'Fresh Produce' },
  { value: 'dairy', label: 'Dairy Products' },
  { value: 'meat', label: 'Meat & Poultry' },
  { value: 'bakery', label: 'Bakery Items' },
  { value: 'canned', label: 'Canned Goods' },
  { value: 'frozen', label: 'Frozen Foods' },
  { value: 'dry_goods', label: 'Dry Goods & Grains' },
  { value: 'beverages', label: 'Beverages' },
  { value: 'prepared', label: 'Prepared Meals' },
  { value: 'other', label: 'Other' },
];

const units = ['lbs', 'kg', 'items', 'loaves', 'cans', 'bottles', 'packages', 'boxes', 'gallons'];

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  accepted: { label: 'Accepted', color: 'bg-blue-100 text-blue-800', icon: CheckCircle2 },
  in_transit: { label: 'In Transit', color: 'bg-purple-100 text-purple-800', icon: Package },
  received: { label: 'Received', color: 'bg-green-100 text-green-800', icon: CheckCircle2 },
  distributed: { label: 'Distributed', color: 'bg-emerald-100 text-emerald-800', icon: Heart },
  cancelled: { label: 'Cancelled', color: 'bg-gray-100 text-gray-800', icon: X },
  expired: { label: 'Expired', color: 'bg-red-100 text-red-800', icon: AlertCircle },
};

export default function DonorDashboard() {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [stats, setStats] = useState<{ totalDonations: number; totalWeight: number; activeDonations: number; impactedFamilies: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const { toast } = useToast();

  const form = useForm<DonationFormData>({
    resolver: zodResolver(donationFormSchema),
    defaultValues: {
      itemName: '',
      description: '',
      category: 'produce',
      quantity: 1,
      unit: 'lbs',
      weight: 1,
      pickupAddress: '',
      notes: '',
    },
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [donationsRes, statsRes] = await Promise.all([
        api.donations.getAll('donor-001'), // Mock donor ID
        api.stats.getDonorStats('donor-001'),
      ]);

      if (donationsRes.success) {
        setDonations(donationsRes.data);
      }
      if (statsRes.success) {
        setStats(statsRes.data);
      }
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

  const onSubmit = async (data: DonationFormData) => {
    setSubmitting(true);
    try {
      const result = await api.donations.create(data, 'donor-001');

      if (result.success) {
        toast({
          title: 'Donation Posted!',
          description: 'Your donation has been posted and is awaiting pickup.',
        });
        setDialogOpen(false);
        form.reset();
        setPhotoPreview(null);
        loadData(); // Refresh the list
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to post donation. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCancel = async (donationId: string) => {
    try {
      const result = await api.donations.cancel(donationId);
      if (result.success) {
        toast({
          title: 'Donation Cancelled',
          description: 'Your donation has been cancelled.',
        });
        loadData();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to cancel donation.',
        variant: 'destructive',
      });
    }
  };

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
            <Badge variant="secondary">Donor</Badge>
          </div>
          <nav className="flex items-center gap-4">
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Donor Dashboard</h1>
          <p className="text-muted-foreground">Post surplus food and track your contributions to the community.</p>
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
                      <p className="text-sm text-muted-foreground">Total Donations</p>
                      <p className="text-2xl font-bold">{stats?.totalDonations || 0}</p>
                    </div>
                    <Heart className="h-8 w-8 text-primary/20" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Food Donated</p>
                      <p className="text-2xl font-bold">{stats?.totalWeight?.toLocaleString() || 0} lbs</p>
                    </div>
                    <Package className="h-8 w-8 text-primary/20" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Active Donations</p>
                      <p className="text-2xl font-bold">{stats?.activeDonations || 0}</p>
                    </div>
                    <Clock className="h-8 w-8 text-primary/20" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Families Helped</p>
                      <p className="text-2xl font-bold">{stats?.impactedFamilies || 0}</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-primary/20" />
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* New Donation Button & Dialog */}
        <div className="mb-6">
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg">
                <Plus className="mr-2 h-5 w-5" />
                Post New Donation
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Post a Food Donation</DialogTitle>
                <DialogDescription>
                  Share your surplus food with the community. Fill in the details below.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Item Name */}
                <div className="space-y-2">
                  <Label htmlFor="itemName">Item Name *</Label>
                  <Input
                    id="itemName"
                    placeholder="e.g., Fresh Apples, Whole Wheat Bread"
                    {...form.register('itemName')}
                  />
                  {form.formState.errors.itemName && (
                    <p className="text-sm text-destructive">{form.formState.errors.itemName.message}</p>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    placeholder="Any additional details about the food..."
                    {...form.register('description')}
                  />
                </div>

                {/* Category */}
                <div className="space-y-2">
                  <Label>Category *</Label>
                  <Select
                    value={form.watch('category')}
                    onValueChange={(value) => form.setValue('category', value as FoodCategory)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Quantity and Unit */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantity *</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min="1"
                      {...form.register('quantity', { valueAsNumber: true })}
                    />
                    {form.formState.errors.quantity && (
                      <p className="text-sm text-destructive">{form.formState.errors.quantity.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Unit *</Label>
                    <Select
                      value={form.watch('unit')}
                      onValueChange={(value) => form.setValue('unit', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select unit" />
                      </SelectTrigger>
                      <SelectContent>
                        {units.map((unit) => (
                          <SelectItem key={unit} value={unit}>
                            {unit}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Weight */}
                <div className="space-y-2">
                  <Label htmlFor="weight">Estimated Weight (lbs) *</Label>
                  <Input
                    id="weight"
                    type="number"
                    min="0.1"
                    step="0.1"
                    {...form.register('weight', { valueAsNumber: true })}
                  />
                  {form.formState.errors.weight && (
                    <p className="text-sm text-destructive">{form.formState.errors.weight.message}</p>
                  )}
                </div>

                {/* Expiration Date */}
                <div className="space-y-2">
                  <Label>Expiration Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          'w-full justify-start text-left font-normal',
                          !form.watch('expirationDate') && 'text-muted-foreground'
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {form.watch('expirationDate') ? (
                          format(form.watch('expirationDate'), 'PPP')
                        ) : (
                          <span>Pick expiration date</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={form.watch('expirationDate')}
                        onSelect={(date) => date && form.setValue('expirationDate', date)}
                        disabled={(date) => date < new Date()}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  {form.formState.errors.expirationDate && (
                    <p className="text-sm text-destructive">{form.formState.errors.expirationDate.message}</p>
                  )}
                </div>

                {/* Photo Upload */}
                <div className="space-y-2">
                  <Label>Photo (Optional)</Label>
                  <div className="flex items-center gap-4">
                    <label
                      htmlFor="photo"
                      className="flex h-32 w-32 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 hover:border-muted-foreground/50"
                    >
                      {photoPreview ? (
                        <img
                          src={photoPreview}
                          alt="Preview"
                          className="h-full w-full rounded-lg object-cover"
                        />
                      ) : (
                        <div className="text-center">
                          <Upload className="mx-auto h-8 w-8 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">Upload</span>
                        </div>
                      )}
                    </label>
                    <input
                      id="photo"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handlePhotoChange}
                    />
                    {photoPreview && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPhotoPreview(null)}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>

                {/* Pickup Address */}
                <div className="space-y-2">
                  <Label htmlFor="pickupAddress">Pickup Address *</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="pickupAddress"
                      placeholder="Enter pickup location"
                      className="pl-9"
                      {...form.register('pickupAddress')}
                    />
                  </div>
                  {form.formState.errors.pickupAddress && (
                    <p className="text-sm text-destructive">{form.formState.errors.pickupAddress.message}</p>
                  )}
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label htmlFor="notes">Pickup Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    placeholder="e.g., Available after 4pm, use back entrance..."
                    {...form.register('notes')}
                  />
                </div>

                {/* Submit Button */}
                <div className="flex gap-2">
                  <Button type="submit" className="flex-1" disabled={submitting}>
                    {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Post Donation
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Donations List */}
        <Card>
          <CardHeader>
            <CardTitle>Your Donations</CardTitle>
            <CardDescription>Track the status of your food donations</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 rounded-lg border p-4">
                    <Skeleton className="h-16 w-16 rounded" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                    <Skeleton className="h-6 w-20" />
                  </div>
                ))}
              </div>
            ) : donations.length === 0 ? (
              <div className="py-12 text-center">
                <Package className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                <h3 className="mb-2 text-lg font-semibold">No donations yet</h3>
                <p className="mb-4 text-muted-foreground">
                  Start sharing your surplus food with the community!
                </p>
                <Button onClick={() => setDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Post Your First Donation
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {donations.map((donation) => {
                  const status = statusConfig[donation.status];
                  const StatusIcon = status.icon;
                  const expirationDate = new Date(donation.expirationDate);
                  const daysUntilExpiration = Math.ceil(
                    (expirationDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                  );

                  return (
                    <div
                      key={donation.id}
                      className="flex flex-col gap-4 rounded-lg border p-4 sm:flex-row sm:items-center"
                    >
                      {/* Photo or Placeholder */}
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-muted">
                        <Package className="h-8 w-8 text-muted-foreground" />
                      </div>

                      {/* Details */}
                      <div className="min-w-0 flex-1">
                        <h4 className="font-semibold">{donation.itemName}</h4>
                        <p className="text-sm text-muted-foreground">
                          {donation.quantity} {donation.unit} ({donation.weight} lbs)
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>Posted {format(new Date(donation.createdAt), 'MMM d, yyyy')}</span>
                          <span>•</span>
                          <span
                            className={cn(
                              daysUntilExpiration <= 2
                                ? 'text-red-600'
                                : daysUntilExpiration <= 5
                                  ? 'text-yellow-600'
                                  : ''
                            )}
                          >
                            Expires {format(expirationDate, 'MMM d')}
                            {daysUntilExpiration <= 0
                              ? ' (expired)'
                              : daysUntilExpiration === 1
                                ? ' (tomorrow)'
                                : ` (${daysUntilExpiration} days)`}
                          </span>
                        </div>
                        {donation.foodBankName && (
                          <p className="mt-1 text-xs text-primary">
                            Accepted by: {donation.foodBankName}
                          </p>
                        )}
                      </div>

                      {/* Status & Actions */}
                      <div className="flex items-center gap-3">
                        <Badge className={cn('gap-1', status.color)} variant="secondary">
                          <StatusIcon className="h-3 w-3" />
                          {status.label}
                        </Badge>
                        {donation.status === 'pending' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleCancel(donation.id)}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
