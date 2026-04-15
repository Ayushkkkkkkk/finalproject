# Setup Guide

## Quick Start

### 1. Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE smart_campus;
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your database URL:
# DATABASE_URL="postgresql://user:password@localhost:5432/smart_campus?schema=public"
# JWT_SECRET="your-secret-key-here"
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

## Creating First Admin User

After setting up the database, you can create an admin user through the registration endpoint:

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@campus.edu",
    "password": "admin123",
    "firstName": "Admin",
    "lastName": "User",
    "role": "ADMIN"
  }'
```

Or register through the frontend and manually update the role in the database:

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'your-email@example.com';
```

## Testing the Application

1. Register/Login as a user
2. As Admin: Create resources
3. As Faculty/Student: Create booking requests
4. As Admin: Approve/reject bookings
5. View analytics dashboard

## Algorithm Testing

The algorithms are automatically used when:
- Creating a booking (conflict detection)
- Calculating priority scores (priority allocation)

You can test conflict detection by trying to book the same resource at overlapping times.

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running
- Check DATABASE_URL in .env
- Ensure database exists

### Prisma Issues
- Run `npm run prisma:generate` after schema changes
- Run `npm run prisma:migrate` to apply migrations

### Port Conflicts
- Backend default: 3001
- Frontend default: 3000
- Change in package.json scripts or vite.config.ts
