# Smart Campus Resource Optimization & Booking Platform

A comprehensive web application for managing and optimizing shared campus resources such as classrooms, labs, seminar halls, and equipment. Built for Tribhuvan University BCA 6th Semester Project II.

## Project Overview

This platform enables intelligent resource management with:
- **Conflict Detection**: Prevents overlapping bookings using interval scheduling algorithms
- **Priority-Based Allocation**: Fair resource allocation based on user roles, purpose, and demand
- **Analytics Dashboard**: Usage insights and optimization recommendations
- **Role-Based Access Control**: Admin, Faculty, and Student roles with appropriate permissions

## Tech Stack

### Backend
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js (NestJS-style architecture)
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcryptjs

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Routing**: React Router v6
- **HTTP Client**: Axios
- **Date Handling**: date-fns

## Architecture

### Backend Structure
```
backend/
├── src/
│   ├── algorithms/          # Core algorithms
│   │   ├── interval-conflict.ts      # Algorithm 1: Conflict Detection
│   │   └── priority-allocation.ts   # Algorithm 2: Priority Allocation
│   ├── auth/                # Authentication module
│   ├── users/               # User management
│   ├── resources/           # Resource CRUD
│   ├── bookings/            # Booking system with algorithm integration
│   ├── analytics/           # Usage analytics
│   ├── prisma/              # Database service
│   └── common/              # Shared utilities, guards, DTOs
└── prisma/
    └── schema.prisma        # Database schema
```

### Frontend Structure
```
frontend/
├── src/
│   ├── components/          # Reusable components
│   ├── pages/               # Page components
│   ├── services/            # API service layer
│   ├── hooks/               # Custom React hooks
│   ├── types/               # TypeScript types
│   └── utils/               # Utility functions
```

## Core Algorithms

### Algorithm 1: Interval Scheduling / Conflict Detection
- **Location**: `backend/src/algorithms/interval-conflict.ts`
- **Purpose**: Detects overlapping time intervals for booking requests
- **Time Complexity**: O(n log n)
- **Usage**: Integrated into booking creation process

### Algorithm 2: Priority-Based Resource Allocation
- **Location**: `backend/src/algorithms/priority-allocation.ts`
- **Purpose**: Assigns priority scores based on role, purpose, demand, and urgency
- **Time Complexity**: O(n log n) for sorting
- **Usage**: Calculates priority scores for all booking requests

## Features

### Authentication & Authorization
- JWT-based authentication
- Role-based access control (Admin, Faculty, Student)
- Password hashing with bcrypt
- Protected routes

### Resource Management
- Create, read, update, deactivate resources
- Resource categories (Classroom, Lab, Seminar Hall, Equipment)
- Capacity tracking
- Availability windows

### Booking System
- Request bookings with time slots
- Automatic conflict detection
- Priority-based allocation
- Admin approval workflow
- Status lifecycle (Pending → Approved/Rejected → Completed)

### Analytics Dashboard
- Most used resources
- Underutilized resources
- Peak usage hours
- Category breakdown
- Resource-specific analytics

## Setup Instructions

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL database
- Git

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your database credentials
```

4. Set up database:
```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate
```

5. Start development server:
```bash
npm run dev
```

Backend will run on `http://localhost:3001`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

Frontend will run on `http://localhost:3000`

## Database Schema

The database includes:
- **Users**: User accounts with roles
- **Resources**: Campus resources (classrooms, labs, equipment)
- **Bookings**: Booking requests with status and priority
- **ResourceUsage**: Analytics tracking (optional)

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Resources
- `GET /api/resources` - List resources
- `GET /api/resources/:id` - Get resource details
- `POST /api/resources` - Create resource (Admin only)
- `PUT /api/resources/:id` - Update resource (Admin only)
- `DELETE /api/resources/:id` - Delete resource (Admin only)

### Bookings
- `GET /api/bookings` - List bookings
- `GET /api/bookings/my` - Get user's bookings
- `GET /api/bookings/pending` - Get pending bookings (Admin)
- `POST /api/bookings` - Create booking request
- `PUT /api/bookings/:id/status` - Update booking status (Admin)
- `PUT /api/bookings/:id/cancel` - Cancel booking

### Analytics
- `GET /api/analytics/dashboard` - Full dashboard data (Admin)
- `GET /api/analytics/most-used` - Most used resources
- `GET /api/analytics/peak-hours` - Peak usage hours
- `GET /api/analytics/resource/:id` - Resource-specific analytics

## OOP Concepts Implemented

1. **Classes and Encapsulation**: All services use class-based architecture
2. **Inheritance**: Common patterns in guards and services
3. **Polymorphism**: Algorithm interfaces allow different implementations
4. **Abstraction**: Service layer abstracts database operations
5. **SOLID Principles**: Single responsibility, dependency injection patterns

## Algorithm Integration

Both algorithms are integrated into the booking creation process:

1. **Conflict Detection**: Automatically checks for time overlaps before creating bookings
2. **Priority Calculation**: Assigns priority scores that influence approval order

## Development Notes

- All code is strictly typed with TypeScript
- No `any` types used
- Proper error handling throughout
- Clean separation of concerns
- Algorithm code is well-commented for documentation

## Future Enhancements

- Email notifications for booking status changes
- Calendar view for bookings
- Recurring bookings
- Resource maintenance scheduling
- Advanced analytics with charts

## License

This project is created for academic purposes as part of BCA 6th Semester Project II.

## Author

Tribhuvan University BCA 6th Semester Student
# finalproject
