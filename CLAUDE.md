# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Next.js 15 customer management system (수용가 관리 시스템) built with React 19, TypeScript, and Tailwind CSS. The application is designed for managing and monitoring customer data, financial metrics, and steam supply information for GS포천그린에너지.

## Development Commands

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Run linting
pnpm lint
```

## Architecture

### Tech Stack
- **Framework**: Next.js 15.2.4 with App Router
- **UI**: React 19 with TypeScript
- **Styling**: Tailwind CSS v4 with tailwindcss-animate
- **Components**: Radix UI primitives with custom shadcn/ui components
- **Charts**: Recharts for data visualization
- **Forms**: react-hook-form with zod validation
- **Icons**: lucide-react
- **Fonts**: Inter and Montserrat via next/font/google

### Project Structure
- `/app` - Next.js App Router pages and layouts
  - `layout.tsx` - Root layout with Korean language support
  - `page.tsx` - Main dashboard component with customer list, detail views, and supply monitoring
- `/components` - Reusable components
  - `/ui` - shadcn/ui component library (button, card, dialog, etc.)
  - Business components (customer-detail-modal, dashboard-stats, theme-provider)
- `/lib` - Utility functions (utils.ts for className merging)
- `/hooks` - Custom React hooks (use-toast, use-mobile)
- `/public` - Static assets including logos and placeholder images

### Key Features
1. **Customer Management**: List view with search, filtering by company name, representative, or code
2. **Customer Details**: Financial metrics, credit ratings, and business information
3. **Supply Monitoring**: Real-time steam supply/usage data with hourly and weekly charts
4. **Responsive Design**: Mobile-first approach with responsive layouts
5. **Data Fetching**: CSV data loaded from Vercel Blob Storage

### Data Model
The application works with Korean customer data including:
- Basic info: 수용가 (customer), 대표자 (representative), 코드 (code)
- Financial metrics: 자기자본비율, 부채비율, 총자본순이익율
- Credit ratings: 기업평가등급, Watch등급, 현금흐름등급
- Supply data: Hourly usage patterns and efficiency metrics

### UI Components
All UI components are built on Radix UI primitives and styled with Tailwind CSS. Components follow a consistent pattern using class-variance-authority for variant management and are located in `/components/ui/`.