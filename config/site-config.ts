import {
  BarChart3,
  Calendar,
  FileText,
  Info,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Truck,
  Users
} from 'lucide-react'

export const navData = {
  user: {
    name: 'admin',
    email: 'admin@freshpackaging.com',
    avatar: '/avatars/shadcn.jpg'
  },
  navMain: [
    {
      title: 'ড্যাশবোর্ড',
      url: '/',
      icon: LayoutDashboard
    },
    {
      title: 'ইনভেন্টরি',
      url: '/inventory',
      icon: Package
    },
    {
      title: 'কাগজের ধরন',
      url: '/paper-types',
      icon: FileText
    },
    {
      title: 'ক্রয়',
      url: '/purchases',
      icon: ShoppingCart
    },
    {
      title: 'বিক্রয়',
      url: '/sales',
      icon: Truck
    },
    {
      title: 'গ্রাহক',
      url: '/customers',
      icon: Users
    },
    {
      title: 'সরবরাহকারী',
      url: '/vendors',
      icon: Truck
    },
    {
      title: 'কর্মচারী',
      url: '/employees',
      icon: Users
    },
    {
      title: 'উপস্থিতি',
      url: '/attendance',
      icon: Calendar
    },
    {
      title: 'রিপোর্ট',
      url: '/reports',
      icon: BarChart3
    }
  ],

  navSecondary: [
    {
      title: 'সেটিংস',
      url: '/admin/settings',
      icon: Settings
    },
    {
      title: 'সাইট তথ্য',
      url: '/admin/site-info',
      icon: Info
    }
  ]
}
