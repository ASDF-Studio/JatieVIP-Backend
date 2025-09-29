# Jatie VIP Backend 🚀

> Robust backend infrastructure for Jatie VIP platform - Built with Express.js, Hasura, and GraphQL

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.16-black.svg)](https://expressjs.com/)
[![Hasura](https://img.shields.io/badge/Hasura-GraphQL-purple.svg)](https://hasura.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-blue.svg)](https://www.postgresql.org/)
[![Commercial](https://img.shields.io/badge/License-Commercial-orange.svg)](LICENSE)
[![Docker](https://img.shields.io/badge/Docker-Ready-blue.svg)](https://www.docker.com/)

## 📋 Table of Contents

- [About](#about)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Application](#running-the-application)
- [Project Structure](#project-structure)
- [Available Scripts](#available-scripts)
- [Database](#database)
- [Deployment](#deployment)
- [Security](#security)
- [Team](#team)
- [License](#license)

## 🎯 About

**Jatie VIP Backend** is the core server infrastructure powering the Jatie VIP platform. Built with Express.js and Hasura GraphQL Engine, it provides a scalable, high-performance backend with real-time data synchronization, authentication, payment processing, and comprehensive API endpoints.

Developed by **Airly Studio**, this backend serves all Jatie VIP applications including mobile apps, admin dashboard, and user web platform.

## ✨ Features

- **GraphQL API**: Hasura-powered GraphQL for flexible data queries
- **RESTful Endpoints**: Express.js REST API for custom business logic
- **Real-time Subscriptions**: WebSocket support for live data updates
- **Authentication & Authorization**: JWT-based secure authentication
- **Payment Integration**: Stripe and Apple In-App Purchase support
- **File Upload & Processing**: AWS S3 integration with Sharp image processing
- **Push Notifications**: Firebase Cloud Messaging and Twilio SMS
- **Email Service**: Automated email notifications via Google APIs
- **Database Migrations**: Version-controlled database schema with Hasura
- **API Rate Limiting**: Request throttling and abuse prevention
- **Scheduled Jobs**: Node-schedule for automated tasks
- **Logging & Monitoring**: Comprehensive error tracking
- **Docker Support**: Containerized deployment ready

## 🛠️ Tech Stack

### Core
- **Runtime**: [Node.js](https://nodejs.org/) 18+
- **Framework**: [Express.js](https://expressjs.com/) 4.16.4
- **GraphQL Engine**: [Hasura](https://hasura.io/)
- **Database**: [PostgreSQL](https://www.postgresql.org/) 14+

### Dependencies
- **Authentication**: [JWT](https://www.npmjs.com/package/jsonwebtoken) + [bcryptjs](https://www.npmjs.com/package/bcryptjs)
- **Payment Processing**: [Stripe](https://www.npmjs.com/package/stripe), [node-apple-receipt-verify](https://www.npmjs.com/package/node-apple-receipt-verify)
- **Cloud Services**: [AWS SDK](https://www.npmjs.com/package/aws-sdk), [Firebase Admin](https://www.npmjs.com/package/firebase-admin)
- **Communication**: [Twilio](https://www.npmjs.com/package/twilio), [Google APIs](https://www.npmjs.com/package/googleapis)
- **File Handling**: [Multer](https://www.npmjs.com/package/multer), [Sharp](https://www.npmjs.com/package/sharp)
- **Utilities**: [Lodash](https://www.npmjs.com/package/lodash), [Moment.js](https://www.npmjs.com/package/moment), [dotenv](https://www.npmjs.com/package/dotenv)
- **Security**: [CORS](https://www.npmjs.com/package/cors), [express-rate-limit](https://www.npmjs.com/package/express-rate-limit), [request-ip](https://www.npmjs.com/package/request-ip)
- **Scheduling**: [node-schedule](https://www.npmjs.com/package/node-schedule)
- **Development**: [nodemon](https://www.npmjs.com/package/nodemon), [esm](https://www.npmjs.com/package/esm)

## 📋 Prerequisites

Before getting started, ensure you have:

- **Node.js**: Version 18.0 or higher ([Download](https://nodejs.org/))
- **npm**: Latest version (comes with Node.js)
- **Docker**: Latest version ([Download](https://www.docker.com/))
- **Docker Compose**: Latest version
- **PostgreSQL**: 14+ (or use Docker)
- **Hasura CLI**: Latest version ([Install Guide](https://hasura.io/docs/latest/hasura-cli/install-hasura-cli/))

Required Accounts:
- AWS Account (for S3 storage)
- Firebase Project (for notifications)
- Stripe Account (for payments)
- Twilio Account (for SMS)

## 🚀 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Airly-Studio/Jatie-Vip-Backend.git
   cd Jatie-Vip-Backend
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Configure all required environment variables in `.env` file.

3. **Start Docker services**
   ```bash
   docker-compose up -d
   ```

4. **Apply Hasura migrations**
   ```bash
   cd hasura
   hasura migrate apply
   hasura metadata apply
   cd ..
   ```

5. **Install Express dependencies**
   ```bash
   cd jattie-vip
   npm install
   ```

6. **Start the Express server**
   ```bash
   npm start
   ```

## 🏃 Running the Application

### Development Mode

```bash
# Start all services with Docker
docker-compose up -d

# Apply Hasura migrations
cd hasura
hasura migrate apply
hasura metadata apply
cd ..

# Start Express server with nodemon
cd jattie-vip
npm start
```

### Production Mode

```bash
# Build and start all services
docker-compose -f docker-compose.prod.yml up -d

# Run migrations
cd hasura
hasura migrate apply --endpoint <production-endpoint>
cd ..

# Start Express server
cd jattie-vip
npm start
```

### Access Points

- **Express API**: http://localhost:4000
- **Hasura Console**: http://localhost:8080
- **GraphQL Endpoint**: http://localhost:8080/v1/graphql
- **PostgreSQL**: localhost:5432

## 🏗️ Project Structure

```
├── hasura/                    # Hasura GraphQL Engine
│   ├── migrations/           # Database migrations
│   ├── metadata/             # Hasura metadata
│   ├── seeds/                # Seed data
│   └── config.yaml           # Hasura configuration
├── jattie-vip/               # Express.js application
│   ├── src/
│   │   ├── controllers/      # Route controllers
│   │   ├── middleware/       # Custom middleware
│   │   ├── models/           # Data models
│   │   ├── routes/           # API routes
│   │   ├── services/         # Business logic
│   │   ├── utils/            # Helper functions
│   │   ├── config/           # Configuration files
│   │   └── index.js          # Application entry point
│   ├── package.json
│   └── .env
├── docker-compose.yml        # Docker services configuration
├── Dockerfile                # Express app Docker image
└── README.md
```

## 🛠️ Available Scripts

### Express Application (jattie-vip/)

```bash
npm start              # Start development server with nodemon
npm run build          # Build for production (if applicable)
npm test               # Run tests
```

### Hasura Operations (hasura/)

```bash
hasura console                    # Open Hasura console
hasura migrate apply              # Apply pending migrations
hasura migrate create <name>      # Create new migration
hasura metadata apply             # Apply metadata
hasura metadata export            # Export metadata
hasura seed apply                 # Apply seed data
```

### Docker Commands

```bash
docker-compose up -d              # Start all services
docker-compose down               # Stop all services
docker-compose logs -f            # View logs
docker-compose ps                 # List running services
docker-compose restart            # Restart services
```

## 💾 Database

### PostgreSQL Schema

The database schema is managed through Hasura migrations. All schema changes should be made via Hasura console or migration files.

### Hasura Migrations

```bash
# Create new migration
cd hasura
hasura migrate create <migration_name>

# Apply migrations
hasura migrate apply

# Rollback migration
hasura migrate apply --down 1

# View migration status
hasura migrate status
```


## 🚀 Deployment

### Docker Deployment

```bash
# Build production image
docker build -t jatievip-backend:latest .

# Run production container
docker-compose -f docker-compose.prod.yml up -d
```

### Deployment Checklist

- [ ] Configure all environment variables
- [ ] Set up database connection
- [ ] Configure SSL certificates
- [ ] Set up AWS S3 bucket and credentials
- [ ] Configure Firebase project
- [ ] Set up Stripe webhooks
- [ ] Configure Twilio credentials
- [ ] Set up Google API credentials
- [ ] Enable production logging
- [ ] Configure backup strategy
- [ ] Set up monitoring and alerting

## 🔐 Security

### Security Features

- **Authentication**: JWT-based authentication with bcrypt password hashing
- **Rate Limiting**: Express rate limit for API protection
- **CORS**: Configured Cross-Origin Resource Sharing
- **Input Validation**: Request payload validation
- **Secure Headers**: Security best practices implementation
- **IP Tracking**: Request IP logging with request-ip
- **Environment Variables**: Sensitive data protection

### Best Practices

1. Never commit `.env` files to version control
2. Use strong secrets for JWT and API keys
3. Enable HTTPS in production
4. Regularly update dependencies
5. Implement proper error handling
6. Monitor API usage and logs
7. Use database connection pooling
8. Enable rate limiting on all endpoints

## 📊 Monitoring & Logging

### Health Monitoring

System health checks and monitoring are implemented to ensure uptime and performance.

### Scheduled Tasks

Node-schedule is used for automated tasks:
- Subscription status checks
- Payment processing
- Data cleanup
- Report generation

## 🧪 Testing

Testing infrastructure is in place for:
- Unit tests
- Integration tests
- API endpoint tests

Run tests using:
```bash
npm test
```

## 📄 License

This project is proprietary software owned by **Airly Studio**. All rights reserved.

**© 2024 Airly Studio.**

This software and its documentation are proprietary to Airly Studio and are protected by copyright law. Unauthorized copying, distribution, or modification is strictly prohibited.

## 👥 Team

**Developed by Airly Studio**

- **[Dorjsuren Enkhbold](https://github.com/dorjsurend)** - *Lead Developer & Architect*
- **[Meraj Kazi](https://github.com/Meraj-Kazi)** - *Senior Backend Developer*
- **[Taraqul Islam Rony](https://github.com/TIRony)** - *Full Stack Developer*

## 🙏 Acknowledgments

- Node.js and Express.js communities
- Hasura team for GraphQL engine
- PostgreSQL community
- AWS, Firebase, Stripe, and Twilio for services
- Open source contributors

## 📞 Support & Contact

- **Company**: [Airly Studio](https://airlystudio.com)
- **Email**: hello@airlystudio.com

For backend support, technical assistance, or critical issues, contact our development team.

---

⭐ **Powering the Jatie VIP Platform | Built with precision by Airly Studio**
