# Arcade Booking System

A real-time, full-stack reservation system for arcade stations (PlayStation, PC, Pool, PingPong) built with modern system design principles.

## 🚀 Features

- **Real-time Updates**: Instant slot status changes via Socket.IO.
- **Double-Booking Prevention**: Redis distributed locks + DB unique constraints.
- **Payment Queue**: BullMQ with simulated gateway (80% success) and 5-min expiration.
- **Role-Based Access**: Admin (full control), Moderator (manage bookings), User (book/pay).
- **Multi-Location**: Support for multiple arcade branches.
- **Audit Logging**: Comprehensive tracking of all system events.

## 🛠 Tech Stack

- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL (Neon), Drizzle ORM
- **Cache/Locks**: Redis (Upstash)
- **Auth**: Clerk
- **Queue**: BullMQ
- **Real-time**: Socket.IO

## 📦 Setup

1. **Install Dependencies**:
   ```bash
   cd backend
   npm install