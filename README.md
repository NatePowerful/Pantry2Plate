# Pantry2Plate

A real-time food distribution platform that connects donors, food banks, and recipients to reduce food waste while fighting hunger. While 47 million Americans face food insecurity, 63 million tons of edible food is wasted annually. This isn't a scarcity problem; it's an information problem. Pantry2Plate creates transparency across the entire food supply chain, transforming coordination chaos into seamless connection.

## Features

### For Food Donors
- **Post Donations**: Easily post surplus food with item details, quantity, expiration date, and photos
- **Track Impact**: View donation history and see how your contributions help the community
- **Status Updates**: Real-time status tracking from posting to distribution
- **Schedule Pickups**: Specify pickup locations and availability windows

### For Food Banks
- **Accept Donations**: Review and accept incoming donations from local donors
- **Inventory Management**: Track all items in stock with storage locations and temperatures
- **Expiration Alerts**: Prominent warnings for items expiring soon to minimize waste
- **Distribution Tracking**: Monitor items distributed and recipients served

### For Recipients
- **Find Nearby Pantries**: Locate food pantries sorted by distance or availability
- **Real-Time Availability**: See what food items are currently available at each location
- **Operating Hours**: View detailed schedules and contact information
- **Get Directions**: One-click navigation to any pantry

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui (Radix UI primitives)
- **Form Handling**: React Hook Form with Zod validation
- **Icons**: Lucide React
- **Date Handling**: date-fns

## Getting Started

### Prerequisites

- Node.js 18.x or later
- npm, yarn, or pnpm

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Pantry2Plate
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   # or
   yarn dev
   # or
   pnpm dev
   ```

4. **Open your browser**
   Navigate to [http://localhost:9002](http://localhost:9002)

## Project Structure

```
src/
├── app/
│   ├── page.tsx              # Landing page
│   ├── layout.tsx            # Root layout
│   ├── globals.css           # Global styles
│   ├── donor/
│   │   ├── page.tsx          # Donor dashboard
│   │   └── layout.tsx
│   ├── foodbank/
│   │   ├── page.tsx          # Food bank dashboard
│   │   └── layout.tsx
│   ├── recipient/
│   │   ├── page.tsx          # Recipient pantry finder
│   │   └── layout.tsx
│   └── (app)/                # Existing admin app routes
│       ├── dashboard/
│       ├── inventory/
│       └── ...
├── components/
│   ├── ui/                   # shadcn/ui components
│   └── layout/               # Layout components
├── lib/
│   ├── api/
│   │   ├── index.ts          # Mock API service layer
│   │   ├── types.ts          # TypeScript types
│   │   └── mock-data.ts      # Sample data
│   ├── utils.ts              # Utility functions
│   └── types.ts              # Shared types
├── hooks/
│   └── use-toast.ts          # Toast notifications hook
└── contexts/
    └── role-context.tsx      # Role management context
```

## Mock API Service

The application uses a mock API service layer (`src/lib/api/`) that simulates backend functionality:

```typescript
import { api } from '@/lib/api';

// Donations
const donations = await api.donations.getAll();
const pending = await api.donations.getPending();
await api.donations.create(formData, donorId);
await api.donations.accept(donationId, foodBankId);

// Inventory
const inventory = await api.inventory.getAll(foodBankId);
const expiring = await api.inventory.getExpiring(foodBankId, 3);

// Pantries (for recipients)
const pantries = await api.pantries.getNearby(lat, lng, radius);
const availability = await api.pantries.getAvailability(pantryId);

// Stats
const stats = await api.stats.getDonorStats(donorId);
```

### Replacing with Real API

When the backend is ready, replace the mock implementations in `src/lib/api/index.ts` with actual fetch calls. The API interface remains the same, requiring minimal changes to components.

Example replacement:
```typescript
// Before (mock)
async getAll(): Promise<ApiResponse<Donation[]>> {
  await delay(500);
  return { data: mockDonations, success: true };
}

// After (real API)
async getAll(): Promise<ApiResponse<Donation[]>> {
  const response = await fetch('/api/donations');
  const data = await response.json();
  return { data, success: response.ok };
}
```

## Available Routes

| Route | Description |
|-------|-------------|
| `/` | Landing page with user type selection |
| `/donor` | Donor dashboard - post and track donations |
| `/foodbank` | Food bank dashboard - manage inventory and accept donations |
| `/recipient` | Recipient page - find pantries and check availability |
| `/dashboard` | Admin dashboard (existing) |
| `/inventory` | Inventory management (existing) |

## Form Validation

The donation form uses Zod schemas for validation:

```typescript
const donationFormSchema = z.object({
  itemName: z.string().min(2, 'Item name must be at least 2 characters'),
  category: z.enum(['produce', 'dairy', 'meat', ...]),
  quantity: z.number().min(1, 'Quantity must be at least 1'),
  weight: z.number().min(0.1, 'Weight must be greater than 0'),
  expirationDate: z.date({ required_error: 'Expiration date is required' }),
  pickupAddress: z.string().min(5, 'Please enter a valid address'),
});
```

## Mobile Responsiveness

The application is fully responsive:
- **Mobile**: Stacked layouts, collapsible menus, touch-friendly buttons
- **Tablet**: Flexible grids, optimized spacing
- **Desktop**: Multi-column layouts, full navigation

## Loading States

All data-fetching components include loading states:
- Skeleton loaders for content
- Spinner indicators for actions
- Disabled buttons during submission

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server (port 9002) |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type checking |

## Environment Variables

Create a `.env.local` file for environment-specific configuration:

```env
# API URL (when backend is ready)
NEXT_PUBLIC_API_URL=http://localhost:3001

# Map integration (optional)
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_api_key
```

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -m 'Add my feature'`
4. Push to branch: `git push origin feature/my-feature`
5. Open a pull request

## Future Enhancements

- [ ] Real map integration (Google Maps / Mapbox)
- [ ] Push notifications for expiration alerts
- [ ] QR code scanning for quick inventory updates
- [ ] Analytics dashboard for impact reporting
- [ ] Multi-language support
- [ ] Offline mode for field workers

## License

This project is licensed under the MIT License.
