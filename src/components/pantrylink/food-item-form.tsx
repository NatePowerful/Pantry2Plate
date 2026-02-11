'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { CalendarIcon, Loader2, ScanBarcode, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { format } from 'date-fns';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Image from 'next/image';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { BarcodeScanner } from './barcode-scanner';
import { lookupBarcode } from '@/lib/api/openFoodFactsAPI';
import type { ProductDetails, FoodCategory } from '@/lib/api/types';

const formSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  category: z.string().min(1, { message: 'Please select a category.' }),
  weight: z.coerce
    .number()
    .positive({ message: 'Weight must be a positive number.' }),
  condition: z.string().min(1, { message: 'Please select a condition.' }),
  expirationDate: z.date({ required_error: 'An expiration date is required.' }),
  storageTemp: z
    .string()
    .min(1, { message: 'Please select a storage temperature.' }),
  allergens: z.string().optional(),
  dietaryTags: z.string().optional(),
  pickupAddress: z.string().min(5, { message: 'Pickup address is required.' }),
});

const CATEGORY_MAP: Record<FoodCategory, string> = {
  produce: 'Produce',
  dairy: 'Dairy',
  meat: 'Meat',
  canned: 'Canned Goods',
  bakery: 'Bakery',
  dry_goods: 'Dry Goods',
  frozen: 'Dry Goods',
  beverages: 'Dry Goods',
  prepared: 'Dry Goods',
  other: 'Dry Goods',
};

export function FoodItemForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [scannedProduct, setScannedProduct] = useState<ProductDetails | null>(null);
  const [scanStatus, setScanStatus] = useState<'idle' | 'found' | 'not-found'>('idle');

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      category: '',
      weight: undefined,
      condition: '',
      storageTemp: '',
      allergens: '',
      dietaryTags: '',
      pickupAddress: '',
    },
  });

  const handleBarcodeScan = async (barcode: string) => {
    setIsLookingUp(true);

    const result = await lookupBarcode(barcode);

    setIsLookingUp(false);
    setScannerOpen(false);

    if (result.found && result.product) {
      const product = result.product;
      setScannedProduct(product);
      setScanStatus('found');

      // Auto-fill form fields
      form.setValue('name', product.brand ? `${product.brand} - ${product.name}` : product.name, { shouldValidate: true });

      const mappedCategory = CATEGORY_MAP[product.category];
      if (mappedCategory) {
        form.setValue('category', mappedCategory, { shouldValidate: true });
      }

      if (product.allergens.length > 0) {
        form.setValue('allergens', product.allergens.join(', '), { shouldValidate: true });
      }

      // Set condition based on category
      if (product.category === 'frozen') {
        form.setValue('condition', 'frozen', { shouldValidate: true });
        form.setValue('storageTemp', 'frozen', { shouldValidate: true });
      } else if (['dairy', 'meat', 'produce'].includes(product.category)) {
        form.setValue('condition', 'fresh', { shouldValidate: true });
        form.setValue('storageTemp', 'refrigerated', { shouldValidate: true });
      } else if (['canned', 'dry_goods'].includes(product.category)) {
        form.setValue('condition', 'packaged', { shouldValidate: true });
        form.setValue('storageTemp', 'ambient', { shouldValidate: true });
      }

      toast({
        title: 'Product Found!',
        description: `${product.name} by ${product.brand || 'Unknown Brand'}. Review and complete the remaining fields.`,
      });
    } else {
      setScannedProduct(null);
      setScanStatus('not-found');

      toast({
        variant: 'destructive',
        title: 'Product Not Found',
        description: result.error || 'This barcode was not found in the database. Please enter the details manually.',
      });
    }
  };

  const clearScanData = () => {
    setScannedProduct(null);
    setScanStatus('idle');
    form.reset();
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    console.log('Form submitted:', values);
    console.log('Scanned product data:', scannedProduct);

    // Simulate server action
    await new Promise((resolve) => setTimeout(resolve, 1500));

    toast({
      title: 'Item Created Successfully',
      description: `${values.name} has been added to the inventory.`,
    });

    setIsSubmitting(false);
    router.push('/inventory');
    router.refresh();
  }

  return (
    <>
      <BarcodeScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcodeScan}
        isLoading={isLookingUp}
      />

      <div className="space-y-6">
        {/* Scan Barcode Button */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full sm:w-auto"
            onClick={() => {
              setScannerOpen(true);
              setScanStatus('idle');
            }}
          >
            <ScanBarcode className="mr-2 h-5 w-5" />
            Scan Barcode
          </Button>
          <p className="text-sm text-muted-foreground">
            Scan a product barcode to auto-fill details, or enter them manually below.
          </p>
        </div>

        {/* Scan Status Alerts */}
        {scanStatus === 'found' && scannedProduct && (
          <Alert className="border-green-500/50 bg-green-50 dark:bg-green-950/20">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertTitle className="text-green-700 dark:text-green-400">Product found!</AlertTitle>
            <AlertDescription className="text-green-600 dark:text-green-300">
              <div className="flex flex-col sm:flex-row gap-4 mt-2">
                {scannedProduct.imageUrl && (
                  <div className="relative h-24 w-24 flex-shrink-0 rounded-md overflow-hidden border bg-white">
                    <Image
                      src={scannedProduct.imageUrl}
                      alt={scannedProduct.name}
                      fill
                      className="object-contain"
                      unoptimized
                    />
                  </div>
                )}
                <div className="flex-1 space-y-1.5">
                  <p className="font-medium text-foreground">{scannedProduct.name}</p>
                  {scannedProduct.brand && (
                    <p className="text-sm">Brand: {scannedProduct.brand}</p>
                  )}
                  {scannedProduct.ingredients.length > 0 && (
                    <p className="text-sm">
                      Ingredients: {scannedProduct.ingredients.slice(0, 5).join(', ')}
                      {scannedProduct.ingredients.length > 5 && ` +${scannedProduct.ingredients.length - 5} more`}
                    </p>
                  )}
                  {scannedProduct.allergens.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {scannedProduct.allergens.map((a) => (
                        <Badge key={a} variant="destructive" className="text-xs">
                          {a}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {scannedProduct.nutrition && (
                    <div className="flex flex-wrap gap-2 mt-1 text-xs">
                      <span>Calories: {scannedProduct.nutrition.calories}</span>
                      <span>Protein: {scannedProduct.nutrition.protein}</span>
                      <span>Carbs: {scannedProduct.nutrition.totalCarbs}</span>
                      <span>Fat: {scannedProduct.nutrition.totalFat}</span>
                    </div>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="flex-shrink-0 self-start"
                  onClick={clearScanData}
                >
                  <X className="h-4 w-4" />
                  <span className="sr-only">Clear scan data</span>
                </Button>
              </div>
              <p className="text-xs mt-3 text-green-600/80 dark:text-green-400/80">
                Form fields have been auto-filled. Please review and complete quantity, expiration date, and storage location.
              </p>
            </AlertDescription>
          </Alert>
        )}

        {scanStatus === 'not-found' && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Product not found</AlertTitle>
            <AlertDescription>
              The scanned barcode was not found in the database. Please fill in the details manually or try scanning again.
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => {
                  setScannerOpen(true);
                  setScanStatus('idle');
                }}
              >
                <ScanBarcode className="mr-2 h-4 w-4" />
                Try Again
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Form */}
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="grid gap-6 md:grid-cols-2"
          >
            <div className="md:col-span-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Item Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Fresh Apples" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Produce">Produce</SelectItem>
                      <SelectItem value="Dairy">Dairy</SelectItem>
                      <SelectItem value="Meat">Meat</SelectItem>
                      <SelectItem value="Canned Goods">Canned Goods</SelectItem>
                      <SelectItem value="Bakery">Bakery</SelectItem>
                      <SelectItem value="Dry Goods">Dry Goods</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="weight"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Weight (kg)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="20" {...field} />
                  </FormControl>
                  <FormDescription>
                    Enter the weight manually.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="expirationDate"
              render={({ field }) => (
                <FormItem className="flex flex-col pt-2">
                  <FormLabel>Expiration Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={'outline'}
                          className={cn(
                            'w-full pl-3 text-left font-normal',
                            !field.value && 'text-muted-foreground'
                          )}
                        >
                          {field.value ? (
                            format(field.value, 'PPP')
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) => date < new Date()}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormDescription>
                    Check the product packaging for the expiration date.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="condition"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Condition</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a condition" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="fresh">Fresh</SelectItem>
                      <SelectItem value="frozen">Frozen</SelectItem>
                      <SelectItem value="dry">Dry</SelectItem>
                      <SelectItem value="packaged">Packaged</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="storageTemp"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Storage Temperature</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select storage temp" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="ambient">Ambient</SelectItem>
                      <SelectItem value="refrigerated">Refrigerated</SelectItem>
                      <SelectItem value="frozen">Frozen</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="pickupAddress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pickup Address</FormLabel>
                  <FormControl>
                    <Input placeholder="123 Main St, Anytown, USA" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="md:col-span-2 space-y-2">
              <FormField
                control={form.control}
                name="dietaryTags"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dietary Tags</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., vegetarian, gluten-free" {...field} />
                    </FormControl>
                    <FormDescription>
                      Comma-separated list of dietary tags.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="md:col-span-2">
              <FormField
                control={form.control}
                name="allergens"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Allergens</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g., nuts, dairy, soy" {...field} />
                    </FormControl>
                    <FormDescription>
                      {scannedProduct?.allergens?.length
                        ? 'Auto-filled from barcode scan. You can edit if needed.'
                        : 'Comma-separated list of potential allergens.'}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="md:col-span-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Creating...' : 'Create Item'}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </>
  );
}
