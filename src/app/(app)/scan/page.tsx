'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, QrCode, CheckCircle2, AlertCircle, ScanBarcode } from 'lucide-react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { BarcodeScanner } from '@/components/pantrylink/barcode-scanner';
import { lookupBarcode } from '@/lib/api/openFoodFactsAPI';
import type { ProductDetails } from '@/lib/api/types';

export default function ScanPage() {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [scannedProduct, setScannedProduct] = useState<ProductDetails | null>(null);
  const [scanStatus, setScanStatus] = useState<'idle' | 'found' | 'not-found'>('idle');
  const router = useRouter();
  const { toast } = useToast();

  const handleBarcodeScan = useCallback(async (barcode: string) => {
    setIsLookingUp(true);

    const result = await lookupBarcode(barcode);

    setIsLookingUp(false);
    setScannerOpen(false);

    if (result.found && result.product) {
      setScannedProduct(result.product);
      setScanStatus('found');
      toast({
        title: 'Product Found!',
        description: `${result.product.name} by ${result.product.brand || 'Unknown Brand'}`,
      });
    } else {
      setScannedProduct(null);
      setScanStatus('not-found');
      toast({
        variant: 'destructive',
        title: 'Product Not Found',
        description: result.error || 'Barcode not found in the database.',
      });
    }
  }, [toast]);

  const handleAddToInventory = () => {
    router.push('/inventory/new');
  };

  return (
    <>
      <BarcodeScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcodeScan}
        isLoading={isLookingUp}
      />

      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <QrCode className="h-6 w-6" /> Scan Food Item
          </CardTitle>
          <CardDescription>
            Scan a product barcode to look up its details using the Open Food Facts database, or add it directly to your inventory.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Scan Result */}
          {scanStatus === 'found' && scannedProduct && (
            <Alert className="border-green-500/50 bg-green-50 dark:bg-green-950/20">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-700 dark:text-green-400">Product found!</AlertTitle>
              <AlertDescription className="text-green-600 dark:text-green-300">
                <div className="flex flex-col sm:flex-row gap-4 mt-2">
                  {scannedProduct.imageUrl && (
                    <div className="relative h-28 w-28 flex-shrink-0 rounded-md overflow-hidden border bg-white">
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
                    <p className="font-semibold text-foreground text-lg">{scannedProduct.name}</p>
                    {scannedProduct.brand && (
                      <p className="text-sm">Brand: {scannedProduct.brand}</p>
                    )}
                    <p className="text-sm">Barcode: {scannedProduct.barcode}</p>
                    {scannedProduct.ingredients.length > 0 && (
                      <p className="text-sm">
                        Ingredients: {scannedProduct.ingredients.slice(0, 6).join(', ')}
                        {scannedProduct.ingredients.length > 6 && ` +${scannedProduct.ingredients.length - 6} more`}
                      </p>
                    )}
                    {scannedProduct.allergens.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        <span className="text-sm font-medium">Allergens:</span>
                        {scannedProduct.allergens.map((a) => (
                          <Badge key={a} variant="destructive" className="text-xs">
                            {a}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {scannedProduct.nutrition && (
                      <div className="flex flex-wrap gap-3 mt-2 text-xs">
                        <span className="bg-background/50 px-2 py-0.5 rounded">Calories: {scannedProduct.nutrition.calories}</span>
                        <span className="bg-background/50 px-2 py-0.5 rounded">Protein: {scannedProduct.nutrition.protein}</span>
                        <span className="bg-background/50 px-2 py-0.5 rounded">Carbs: {scannedProduct.nutrition.totalCarbs}</span>
                        <span className="bg-background/50 px-2 py-0.5 rounded">Fat: {scannedProduct.nutrition.totalFat}</span>
                      </div>
                    )}
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {scanStatus === 'not-found' && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Product not found</AlertTitle>
              <AlertDescription>
                The scanned barcode was not found in the Open Food Facts database. You can still add the item manually to your inventory.
              </AlertDescription>
            </Alert>
          )}

          {scanStatus === 'idle' && (
            <div className="flex flex-col items-center justify-center py-12 text-center border rounded-lg bg-muted/30">
              <ScanBarcode className="h-16 w-16 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                Click the button below to scan a product barcode or enter one manually.
              </p>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex-col items-stretch gap-3">
          <Button
            onClick={() => {
              setScannerOpen(true);
              setScanStatus('idle');
              setScannedProduct(null);
            }}
            className="w-full"
            size="lg"
          >
            <Camera className="mr-2 h-5 w-5" />
            {scanStatus === 'idle' ? 'Scan Barcode' : 'Scan Another'}
          </Button>
          {(scanStatus === 'found' || scanStatus === 'not-found') && (
            <Button
              variant="outline"
              onClick={handleAddToInventory}
              className="w-full"
            >
              {scanStatus === 'found' ? 'Add to Inventory' : 'Enter Manually'}
            </Button>
          )}
        </CardFooter>
      </Card>
    </>
  );
}
