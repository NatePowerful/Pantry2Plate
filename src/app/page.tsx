'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Heart,
  Warehouse,
  Users,
  ArrowRight,
  ChefHat,
  Package,
  MapPin,
  TrendingUp,
  Menu,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const stats = [
  { value: '125,000+', label: 'Pounds of Food Rescued', icon: Package },
  { value: '312,500+', label: 'Meals Provided', icon: ChefHat },
  { value: '2,350+', label: 'Families Served', icon: Users },
  { value: '156', label: 'Active Donors', icon: Heart },
];

const userTypes = [
  {
    title: 'Food Donors',
    description: 'Restaurants, grocery stores, farms, and individuals with surplus food to share.',
    icon: Heart,
    href: '/donor',
    color: 'bg-green-500',
    features: ['Post surplus food donations', 'Track donation impact', 'Schedule pickups', 'View donation history'],
  },
  {
    title: 'Food Banks',
    description: 'Organizations that collect, store, and distribute food to those in need.',
    icon: Warehouse,
    href: '/foodbank',
    color: 'bg-blue-500',
    features: ['Accept incoming donations', 'Manage inventory', 'Track expirations', 'Coordinate distribution'],
  },
  {
    title: 'Recipients',
    description: 'Individuals and families seeking food assistance in their community.',
    icon: Users,
    href: '/recipient',
    color: 'bg-amber-500',
    features: ['Find nearby pantries', 'Check food availability', 'View operating hours', 'Get directions'],
  },
];

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary">
              <Package className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-primary">Pantry2Plate</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-6 md:flex">
            <Link href="#how-it-works" className="text-sm font-medium text-muted-foreground hover:text-foreground">
              How It Works
            </Link>
            <Link href="#get-started" className="text-sm font-medium text-muted-foreground hover:text-foreground">
              Get Started
            </Link>
            <Link href="/donor">
              <Button variant="outline" size="sm">Donor Login</Button>
            </Link>
            <Link href="/foodbank">
              <Button variant="outline" size="sm">Food Bank Login</Button>
            </Link>
            <Link href="/recipient">
              <Button size="sm">Find Food</Button>
            </Link>
          </nav>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="border-t bg-background md:hidden">
            <nav className="container mx-auto flex flex-col gap-4 p-4">
              <Link
                href="#how-it-works"
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
                onClick={() => setMobileMenuOpen(false)}
              >
                How It Works
              </Link>
              <Link
                href="#get-started"
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
                onClick={() => setMobileMenuOpen(false)}
              >
                Get Started
              </Link>
              <div className="flex flex-col gap-2 pt-2">
                <Link href="/donor">
                  <Button variant="outline" size="sm" className="w-full">Donor Login</Button>
                </Link>
                <Link href="/foodbank">
                  <Button variant="outline" size="sm" className="w-full">Food Bank Login</Button>
                </Link>
                <Link href="/recipient">
                  <Button size="sm" className="w-full">Find Food</Button>
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary/5 to-background py-20 lg:py-32">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="mb-6 text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Connecting Surplus Food with
              <span className="text-primary"> Those Who Need It</span>
            </h1>
            <p className="mb-8 text-lg text-muted-foreground sm:text-xl">
              Pantry2Plate bridges the gap between food donors and recipients,
              reducing waste while fighting hunger in our communities.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/donor">
                <Button size="lg" className="w-full sm:w-auto">
                  <Heart className="mr-2 h-5 w-5" />
                  Donate Food
                </Button>
              </Link>
              <Link href="/recipient">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  <MapPin className="mr-2 h-5 w-5" />
                  Find Food Near Me
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="border-y bg-muted/30 py-12">
        <div className="container mx-auto px-4">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <stat.icon className="h-6 w-6 text-primary" />
                </div>
                <div className="text-3xl font-bold text-foreground">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20">
        <div className="container mx-auto px-4">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold text-foreground sm:text-4xl">How It Works</h2>
            <p className="mx-auto max-w-2xl text-muted-foreground">
              Our platform makes it easy to donate, manage, and access food resources in three simple steps.
            </p>
          </div>

          <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-3">
            <div className="relative text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-2xl font-bold text-green-600">
                1
              </div>
              <h3 className="mb-2 text-xl font-semibold">Donors Post</h3>
              <p className="text-muted-foreground">
                Food donors list their surplus items with details about quantity, expiration, and pickup location.
              </p>
              <div className="absolute right-0 top-8 hidden h-0.5 w-full translate-x-1/2 bg-border md:block" />
            </div>

            <div className="relative text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-600">
                2
              </div>
              <h3 className="mb-2 text-xl font-semibold">Food Banks Accept</h3>
              <p className="text-muted-foreground">
                Local food banks review and accept donations, arranging pickup and adding items to their inventory.
              </p>
              <div className="absolute right-0 top-8 hidden h-0.5 w-full translate-x-1/2 bg-border md:block" />
            </div>

            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-2xl font-bold text-amber-600">
                3
              </div>
              <h3 className="mb-2 text-xl font-semibold">Recipients Receive</h3>
              <p className="text-muted-foreground">
                Community members find nearby pantries and access available food based on real-time inventory.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* User Type Cards */}
      <section id="get-started" className="bg-muted/30 py-20">
        <div className="container mx-auto px-4">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold text-foreground sm:text-4xl">Get Started Today</h2>
            <p className="mx-auto max-w-2xl text-muted-foreground">
              Choose your role and join our network of donors, food banks, and community members working together to reduce food waste.
            </p>
          </div>

          <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
            {userTypes.map((userType) => (
              <Card key={userType.title} className="relative overflow-hidden transition-shadow hover:shadow-lg">
                <div className={`absolute left-0 top-0 h-1 w-full ${userType.color}`} />
                <CardHeader>
                  <div className={`mb-2 flex h-12 w-12 items-center justify-center rounded-lg ${userType.color}`}>
                    <userType.icon className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="text-xl">{userType.title}</CardTitle>
                  <CardDescription>{userType.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="mb-6 space-y-2">
                    {userType.features.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <TrendingUp className="h-4 w-4 text-primary" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Link href={userType.href}>
                    <Button className="w-full" variant={userType.title === 'Recipients' ? 'default' : 'outline'}>
                      {userType.title === 'Recipients' ? 'Find Food Now' : 'Get Started'}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-3xl rounded-2xl bg-primary p-8 text-center text-primary-foreground md:p-12">
            <h2 className="mb-4 text-3xl font-bold">Ready to Make a Difference?</h2>
            <p className="mb-8 text-primary-foreground/90">
              Whether you have food to share or need assistance, we&apos;re here to help connect your community.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/donor">
                <Button size="lg" variant="secondary">
                  Start Donating
                </Button>
              </Link>
              <Link href="/recipient">
                <Button size="lg" variant="outline" className="border-primary-foreground bg-transparent text-primary-foreground hover:bg-primary-foreground hover:text-primary">
                  Find Resources
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-muted/30 py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary">
                <Package className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-primary">Pantry2Plate</span>
            </div>
            <p className="text-center text-sm text-muted-foreground">
              Connecting surplus food with those who need it most.
            </p>
            <div className="flex gap-4">
              <Link href="/donor" className="text-sm text-muted-foreground hover:text-foreground">
                Donors
              </Link>
              <Link href="/foodbank" className="text-sm text-muted-foreground hover:text-foreground">
                Food Banks
              </Link>
              <Link href="/recipient" className="text-sm text-muted-foreground hover:text-foreground">
                Recipients
              </Link>
            </div>
          </div>
          <div className="mt-8 text-center text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Pantry2Plate. Built with care for our community.
          </div>
        </div>
      </footer>
    </div>
  );
}
