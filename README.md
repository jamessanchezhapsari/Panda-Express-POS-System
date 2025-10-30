# Project-3 POS System

A modern Point-of-Sale (POS) system built with React, TypeScript, Vite, and Tailwind CSS. This application provides a full-featured cashier interface and manager dashboard for restaurant operations.

## Tech Stack

- **Frontend Framework**: React 18 with TypeScript
- **Build Tool**: Vite 5
- **Styling**: Tailwind CSS + shadcn/ui components
- **UI Components**: Radix UI primitives
- **Charts**: Recharts
- **Forms**: React Hook Form
- **Notifications**: Sonner (toast notifications)

## Project Structure

```
src/
├── App.tsx                 # Main app with routing logic
├── main.tsx               # React entry point
├── types.ts               # TypeScript type definitions
├── pages/                 # Main application pages
│   ├── LoginPage.tsx      # User authentication
│   ├── CashierPage.tsx    # POS cashier interface
│   └── ManagerPage.tsx    # Manager dashboard
├── components/            # React components
│   ├── ui/               # shadcn/ui components
│   ├── CartSheet.tsx     # Shopping cart sidebar
│   ├── CheckoutForm.tsx  # Order checkout form
│   ├── ComboBuilder.tsx  # Combo meal builder
│   ├── CurrentOrder.tsx  # Current order display
│   ├── ManagerDashboard.tsx  # Manager analytics
│   ├── ProductCard.tsx   # Menu item card
│   └── ...
├── data/                 # Static data
│   └── products.ts       # Product catalog
└── styles/
    └── globals.css       # Global styles
```

## Features

### Cashier Interface
- User login with role-based access
- Browse menu items with product cards
- Add items to cart with quantity selection
- Combo meal builder for customizable orders
- Real-time cart updates and total calculation
- Checkout with customer details form
- Order history tracking

### Manager Dashboard
- View all orders and sales analytics
- Daily sales reporting with charts
- Reset daily sales functionality
- Order management and tracking

## Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/CSCE-331-Fall-25/Project-3-CSCE331.git
cd Project-3-CSCE331
```

2. Navigate to the src directory:
```bash
cd src
```

3. Install dependencies:
```bash
npm install
```

### Development

Run the development server:
```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Build

Build for production:
```bash
npm run build
```

The build output will be in the `dist/` directory.

### Preview Production Build

Preview the production build locally:
```bash
npm run preview
```

## Deployment

### Render Deployment

1. Push your code to the `frontend` branch on GitHub
2. In Render, create a new **Static Site**
3. Connect your GitHub repository: `CSCE-331-Fall-25/Project-3-CSCE331`
4. Select branch: `frontend`
5. Configure build settings:
   - **Build Command**: `cd src && npm install && npm run build`
   - **Publish Directory**: `src/dist`
6. Deploy!

### Alternative: Vercel/Netlify

For Vercel or Netlify:
- **Root Directory**: `src`
- **Build Command**: `npm install && npm run build`
- **Output Directory**: `dist`

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production (runs TypeScript compiler + Vite build)
- `npm run lint` - Run ESLint for code quality
- `npm run preview` - Preview production build locally

## Key Dependencies

- **UI Framework**: React 18 with TypeScript 5
- **Component Library**: Radix UI (accessible primitives)
- **Styling**: Tailwind CSS with custom animations
- **State Management**: React Hooks (useState)
- **Date Handling**: date-fns
- **Charts**: Recharts for analytics visualization
- **Icons**: Lucide React

## Development Notes

- TypeScript strict mode enabled for type safety
- ESLint configured for code quality
- Vite for fast HMR (Hot Module Replacement)
- Path aliases configured (`@/` maps to src root)
- Responsive design with Tailwind breakpoints

## License

This project is part of CSCE 331 coursework.
