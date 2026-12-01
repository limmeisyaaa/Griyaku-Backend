<<<<<<< HEAD
# Event Management Platform (MVP)

A full-stack event management and ticketing platform built with **Express.js**, **TypeScript**, **Node.js**, and **Prisma**. This application allows organizers to create and promote events, while customers can browse, apply vouchers or system coupons, use points, and purchase tickets.

---

## 🚀 Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Language:** TypeScript
- **ORM:** Prisma
- **Database:** PostgreSQL
- **Authentication:** JWT & bcrypt
- **Email Service:** to be confirm

---

## ✨ Core Features

### 1. Event Discovery, Creation, and Promotion
- **Landing Page & Browsing:** Display upcoming events with filtering options by category, location, and price (IDR currency only).
- **Search Bar:** Integrated search bar with **debounce functionality** and handling for empty states.
- **Event Creation & Pricing:** Organizers can create free or paid events with descriptions, ticket types, available seats, start dates, and end dates.
- **Promotions:** Organizers can create limited-time, event-specific voucher promotions with defined start and end dates.

### 2. Event Transactions
- **Purchasing:** Customers can create transactions to buy event tickets.
- **Transaction Statuses:** Supports 6 statuses: `waiting for payment`, `waiting for admin confirmation`, `done`, `rejected`, `expired`, and `canceled`.
- **Payment Proof & Timer:** 2-hour countdown to upload payment proof after checkout.
- **Automatic Status Changes:** Transactions automatically expire if no payment proof is uploaded within 2 hours, and are canceled if the organizer doesn't accept/reject within 3 days.
- **Rollbacks & Seat Restoration:** Points, vouchers, coupons, and available seats are automatically restored if a transaction is canceled, expired, or rejected (implemented using SQL transactions).
- **Point Usage:** Customers can use loyalty points to reduce payment amounts.

### 3. Event Reviews and Ratings
- **Reviews:** Customers can leave reviews and ratings only after attending the event.
- **Organizer Profile:** Display ratings and reviews on the event organizer's profile.

### 4. User Authentication and Authorization
- **Account Creation & Roles:** Role-based access control protecting pages for `customer` and `event organizer` roles.
- **Referral System:** New users registering with a referral code receive a discount coupon, while referrers earn 10,000 points.
- **Expirations:** Points and referral-based discount coupons expire 3 months after being credited.
- **Profile Management:** Users can edit profiles, change passwords, and reset forgotten passwords.

### 5. Event Management Dashboard
- **Dashboard Access:** Organizers can manage events, transactions, and basic statistics.
- **Statistics Visualization:** Display event data in graphical visualizations and reports broken down by year, month, and day.
- **Transaction Management:** Organizers can accept, reject, and view customer payment proofs.
- **Notification Emails:** Email notifications sent to customers upon transaction acceptance or rejection.
- **Attendee List:** Show attendee lists including names, ticket quantities, and total prices paid.
=======
# Property Renting Web App — Backend API 🏠⚡

This repository contains the backend RESTful API services for the Property Renting Web App. Built with Node.js, Express, and PostgreSQL/Prisma, this service manages core business logic including multi-role authentication, dynamic date-based room pricing algorithms, background automated order cancellations, email notifications, payment processing, and tenant sales reporting.

## 🛠 Tech Stack & Tools

* **Runtime:** Node.js (v18+)
* **Framework:** Express.js
* **Programming Language:** Typescript
* **Database:** PostgreSQL
* **ORM:** Prisma
* **Authentication:** JSON Web Tokens (JWT), OAuth 2.0 (Google Social Login), bcrypt password hashing
* **Task Scheduling:** `node-cron` (Hourly payment deadline checks & H-1 check-in reminders)
* **Email Service:** Nodemailer (SMTP)
* **File Storage:** Cloudinary (Multi-part file validation, 2MB size limit)
* **Validation:** Zod (Strict server-side validation)

## ✨ Backend Features & Capabilities

### 1. 🔐 Authentication & Authorization (RBAC)
* **Multi-Role System:** Role-Based Access Control enforcing strict separation between `USER` and `TENANT`.
* **Passwordless Email Registration:** Email token generator for password setting with 1-hour expiration limits.
* **Social Authentication:** Token verification endpoint for Google and Facebook OAuth workflows.
* **Password Reset System:** Single-use tokenized link generation and confirmation endpoints.
* **Profile Management:** Secure user update endpoints with avatar upload validations (`.jpg`, `.jpeg`, `.png`, `.gif` under 1MB).

### 2. 🏢 Property & Room Catalog API
* **Full CRUD Operations:** Manage property categories, property listings, and multi-room configurations.
* **Server-Side Data Operations:** All pagination, multi-column search, category filters, and asc/desc sorting executed directly via database queries.
* **Lowest Available Price Calculation:** Algorithmic calculation of the minimum starting room price per property for listing views.

### 3. 📅 Dynamic Pricing & Availability Engine
* **Peak Season Rate Overrides:** Date-range pricing logic supporting both nominal (fixed amount) and percentage price adjustments.
* **Room Blackout Dates:** Blackout date management preventing double bookings during maintenance or manual holds.
* **Monthly Calendar Price Matrix:** API endpoint serving date-by-date calculated prices across custom date ranges for frontend calendar display.

### 4. 💳 Transaction & Booking Pipeline
* **Reservation Engine:** Validates guest capacity, room availability, calculates dynamic nightly totals, and creates reservations.
* **Payment Deadline Enforcement:** Automated state transitions canceling orders if payment or proof of payment is not received within **2 hours** (or **1 hour** post-upload window).
* **Payment Gateway & Manual Transfer:** Support for payment webhooks and manual transfer proof uploads (`.jpg`, `.png` under 1MB).
* **Order Lifecycle State Machine:** Enforces valid transitions between:
  `WAITING_FOR_PAYMENT` ➔ `WAITING_FOR_CONFIRMATION` ➔ `PROCESSED` ➔ `COMPLETED` / `CANCELLED`.

### 5. 🛡️ Tenant Transaction & Order Desk
* **Payment Approval Desk:** Endpoints for tenants to approve or reject manual payments (rejections automatically revert orders to `WAITING_FOR_PAYMENT`).
* **Automated Email Workflows:**
  * Post-confirmation property guidelines email.
  * Cron-triggered H-1 automated check-in reminder emails sent 24 hours prior to check-in.

### 6. ⭐ Reviews & Analytical Reports
* **One-Time Review System:** Rules enforcing 1 review per completed stay (post check-out date) and a single tenant response.
* **Sales Analytics Aggregation:** Grouped database aggregation queries filtering revenue by property, date ranges, transactions, and users.
* **Property Status Report API:** Endpoint providing calendar availability matrix data for tenant management dashboards.

---

## 📁 Backend Directory Structure

```
server/
├── prisma/                 # Model Schema on Prisma
├── src/
│   ├── config/             # DB client, SMTP setup, Cloudinary configuration
│   ├── controllers/        # Request handlers (HTTP status code formatting & response parsing)
│   ├── errors/             # Error handlers
│   ├── middlewares/        # JWT Auth, Role Guard (USER/TENANT), Multer File Upload & Validations
│   ├── modules/            # Controller, Service and Repository of API's
│   ├── routes/             # API Router modules (/auth, /properties, /orders, /reports, etc.)
│   ├── services/           # Business logic, Dynamic Pricing calculation engine, Email service
│   ├── scheduler/          # Node-cron automated background tasks (Deadline cancellations & Reminders)
│   ├── utils/              # Custom Error Classes, Constants, Date helpers
│   ├── validators/         # Validators request from front-end
│   └── app.ts              # Express app initialization & global middlewares
├── prisma.config.ts        # Database Prisma Config
└── .env.example            # Environment variable template
>>>>>>> 06dc4e04c0888bfb908c2270a9159310cecd9526
