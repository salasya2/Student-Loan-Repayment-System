# 🎓 Student Loan Repayment System (SRS)

> A comprehensive web application designed to help employees pay off student loans faster through employer matching programs with AI-powered insights and secure data management.

[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

## 📋 Table of Contents

- [🚀 Features](#-features)
- [🏗 Architecture](#-architecture)
- [📋 Prerequisites](#-prerequisites)
- [🛠 Installation](#-installation)
- [🚀 Quick Start](#-quick-start)
- [📊 Database Schema](#-database-schema)
- [🔐 Security Features](#-security-features)
- [🧪 API Documentation](#-api-documentation)
- [🎯 Key Features](#-key-features)
- [📁 Project Structure](#-project-structure)
- [🐛 Troubleshooting](#-troubleshooting)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)

## 🚀 Features

### 👨‍💼 For Administrators
- **📊 Analytics Dashboard**: Real-time participation rates, contribution metrics, and engagement statistics
- **📁 CSV Data Management**: Bulk upload with intelligent duplicate handling and data validation
- **👥 Employee Management**: Track enrollment status, contributions, and program participation
- **🔒 Secure File Sharing**: End-to-end encrypted file transfer with role-based access
- **📈 AI-Powered Insights**: Generate actionable recommendations and program performance analysis
- **📊 Interactive Charts**: Visualize data with dynamic charts and real-time updates

### 👤 For Employees
- **🤖 AI Loan Calculator**: Interactive chatbot for personalized loan calculations and savings projections
- **💰 Savings Calculator**: Calculate potential savings with employer matching scenarios
- **📝 Program Enrollment**: Streamlined opt-in/opt-out functionality with real-time updates
- **📊 Contribution Tracking**: Monitor personal contributions, employer matches, and progress
- **🏛️ Tax Optimization**: State-specific tax calculations and optimization recommendations
- **💬 Chat Interface**: Natural language interaction for loan planning and questions

## 🏗 Architecture

### Backend Stack
```
FastAPI + MongoDB + AI/ML
├── FastAPI 0.115.0          # Modern, fast web framework
├── MongoDB Atlas            # Cloud NoSQL database
├── Motor 3.3.0              # Async MongoDB driver
├── Pydantic 2.9.2           # Data validation & serialization
├── LangChain 0.1.0          # AI/ML integration
├── OpenAI GPT-4              # Advanced language model
└── Presidio 2.2.36          # Data privacy & anonymization
```

### Frontend Stack
```
React 19 + Vite + Tailwind CSS
├── React 19.1.1             # Latest React with concurrent features
├── Vite 6.0.1               # Fast build tool & dev server
├── Tailwind CSS 4.1.14      # Utility-first CSS framework
├── React Router 7.9.3       # Client-side routing
├── Recharts 3.2.1           # Data visualization
├── Radix UI                 # Accessible component primitives
└── Crypto-JS 4.2.0         # Client-side encryption
```

## 📋 Prerequisites

### System Requirements
- **Python**: 3.8+ (recommended: 3.11+)
- **Node.js**: 18+ (recommended: 20+)
- **MongoDB**: Atlas account or local MongoDB 6.0+
- **Memory**: 4GB+ RAM recommended
- **Storage**: 2GB+ free space

### API Keys Required
- **OpenAI API Key**: For AI-powered features and loan calculations
- **MongoDB Atlas**: Database connection string
- **Optional**: AWS Cognito for advanced authentication

## 🛠 Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd SRS
```

### 2. Backend Setup

#### Install Python Dependencies
```bash
cd backend
pip install -r requirements.txt
```

#### Configure Database Credentials

**Option A: JSON Configuration (Recommended)**
Create `backend/db_config.json`:
```json
{
  "mongodb_url": "mongodb+srv://username:<db_password>@cluster.mongodb.net/",
  "mongodb_password": "your_mongodb_password",
  "mongodb_database": "employee_loan_db"
}
```

**Option B: Environment Variables**
```bash
export MONGODB_URL="mongodb+srv://username:password@cluster.mongodb.net/"
export MONGODB_PASSWORD="your_password"
export MONGODB_DATABASE="employee_loan_db"
export OPENAI_API_KEY="your_openai_api_key"
```

### 3. Frontend Setup
```bash
cd frontend
npm install
```

### 4. Environment Configuration

Create `.env` files for both backend and frontend:

**Backend `.env`:**
```env
MONGODB_URL=mongodb+srv://username:password@cluster.mongodb.net/
MONGODB_DATABASE=employee_loan_db
OPENAI_API_KEY=your_openai_api_key
```

**Frontend `.env`:**
```env
VITE_API_URL=http://localhost:8000
VITE_APP_NAME=Student Loan Repayment System
```

## 🚀 Quick Start

### Start the Backend Server
```bash
cd backend
python main.py
# Alternative: uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
Backend available at: http://localhost:8000

### Start the Frontend Development Server
```bash
cd frontend
npm run dev
```
Frontend available at: http://localhost:5173

### Access the Application
- **Admin Dashboard**: http://localhost:5173/admin
- **Employee Portal**: http://localhost:5173/employee
- **API Documentation**: http://localhost:8000/docs

## 📊 Database Schema

### Employee Model
```javascript
{
  _id: ObjectId,
  name: String,                    // Employee full name
  email: String,                   // Unique email identifier
  salary: Number,                  // Annual salary
  hasLoan: Boolean,               // Whether employee has student loans
  loanAmount: Number,             // Total loan amount
  yearsToPayoff: Number,          // Estimated years to payoff
  optedIn: Boolean,               // Program participation status
  annualContribution: Number,     // Employee annual contribution
  employerMatch: Number,            // Employer matching amount
  createdAt: Date,                // Record creation timestamp
  updatedAt: Date                 // Last update timestamp
}
```

### Analytics Collections
- **Participation Metrics**: Real-time enrollment statistics
- **Contribution Tracking**: Employee and employer contribution history
- **Engagement Data**: User interaction and feature usage analytics

## 🔐 Security Features

### Data Protection
- **🔒 SSL/TLS Encryption**: Secure MongoDB connections with certificate handling
- **🛡️ Data Anonymization**: Presidio integration for PII protection and GDPR compliance
- **🔐 End-to-End Encryption**: Secure file sharing with client-side encryption
- **🔑 Role-Based Access**: Admin/Employee permission separation

### Authentication & Authorization
- **👤 User Authentication**: Secure login with session management
- **🔐 API Security**: JWT tokens and request validation
- **🛡️ Input Sanitization**: Comprehensive data validation and XSS protection
- **🔒 CORS Protection**: Configured cross-origin resource sharing

## 🧪 API Documentation

### Employee Management
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/employees` | List all employees with pagination |
| `POST` | `/employees/upload` | Upload CSV data with duplicate handling |
| `GET` | `/employees/{email}` | Get employee by email |
| `PUT` | `/employees/{email}/opt-in` | Employee opt-in/opt-out |

### Analytics & Insights
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/insights` | Generate AI-powered insights |
| `GET` | `/analytics/participation` | Participation statistics |
| `GET` | `/analytics/contributions` | Contribution metrics |
| `GET` | `/analytics/engagement` | Employee engagement data |

### AI Features
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/chat` | Interactive AI assistant |
| `POST` | `/ai/calculate` | AI-powered loan calculations |

## 🎯 Key Features

### 📁 CSV Upload with Intelligent Processing
- **🔄 Duplicate Detection**: Smart handling based on email and name matching
- **📊 Data Validation**: Comprehensive validation of loan amounts, salaries, and contributions
- **🔄 Upsert Operations**: Updates existing records or creates new ones
- **📈 Progress Tracking**: Real-time upload progress and error reporting

### 🤖 AI-Powered Loan Calculator
- **💬 Interactive Chatbot**: Natural language interaction for data collection
- **🧮 Advanced Calculations**: State-specific tax optimization and matching scenarios
- **📊 Savings Projections**: Long-term financial impact analysis
- **🎯 Personalized Recommendations**: AI-generated insights and optimization suggestions

### 📊 Real-time Analytics Dashboard
- **📈 Participation Rates**: Live tracking of program enrollment
- **💰 Contribution Metrics**: Real-time monitoring of employer and employee contributions
- **📊 Engagement Analytics**: User interaction and feature usage statistics
- **🎯 ROI Calculations**: Financial impact projections and program effectiveness

## 📁 Project Structure

```
SRS/
├── 📁 backend/                    # FastAPI Backend
│   ├── 📁 app/                    # Application modules
│   │   ├── 📄 database.py         # MongoDB connection & models
│   │   ├── 📄 db_credentials.py  # Secure credential management
│   │   ├── 📄 db_config.json     # Database configuration
│   │   ├── 📄 main.py            # FastAPI application entry point
│   │   └── 📄 models.py          # Pydantic data models
│   ├── 📄 employee_service.py    # Business logic layer
│   ├── 📄 requirements.txt       # Python dependencies
│   └── 📄 run.py                 # Application runner
├── 📁 frontend/                   # React Frontend
│   ├── 📁 src/
│   │   ├── 📁 components/         # React components
│   │   │   ├── 📄 AdminDashboard.jsx
│   │   │   ├── 📄 EmployeeDashboard.jsx
│   │   │   ├── 📄 AICalculator.jsx
│   │   │   └── 📄 SecureFileShare.jsx
│   │   ├── 📁 services/           # API services
│   │   │   └── 📄 client.js       # API client
│   │   ├── 📁 styles/             # CSS styles
│   │   │   ├── 📄 figma.css       # Main stylesheet
│   │   │   └── 📄 global.css      # Global styles
│   │   └── 📁 utils/              # Utility functions
│   ├── 📄 package.json           # Node.js dependencies
│   └── 📄 vite.config.ts         # Vite configuration
├── 📄 requirements.txt            # Root Python dependencies
├── 📄 README.md                   # This file
└── 📄 .gitignore                  # Git ignore rules
```

## 🐛 Troubleshooting

### Common Issues & Solutions

#### MongoDB Connection Issues
```bash
# SSL Certificate Errors (macOS)
export SSL_CERT_FILE=/etc/ssl/cert.pem

# Connection String Format
mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority
```

#### Port Conflicts
```bash
# Backend (change in main.py)
uvicorn main:app --reload --host 0.0.0.0 --port 8001

# Frontend (change in vite.config.ts)
npm run dev -- --port 5174
```

#### CORS Issues
- Backend includes CORS middleware for frontend communication
- Check `allow_origins` configuration in `main.py`
- Verify frontend URL in CORS settings

#### Database Connection Fallback
- Application includes fallback mode when database is unavailable
- Check MongoDB Atlas network access settings
- Verify IP whitelist in MongoDB Atlas dashboard

### Debug Mode
```bash
# Backend debug mode
cd backend
python -m uvicorn main:app --reload --log-level debug

# Frontend debug mode
cd frontend
npm run dev -- --debug
```

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. **🍴 Fork the repository**
2. **🌿 Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **💻 Make your changes**: Follow the coding standards
4. **🧪 Test thoroughly**: Ensure all tests pass
5. **📝 Commit your changes**: `git commit -m 'Add amazing feature'`
6. **📤 Push to the branch**: `git push origin feature/amazing-feature`
7. **🔄 Open a Pull Request**: Describe your changes clearly

### Development Guidelines
- Follow PEP 8 for Python code
- Use ESLint for JavaScript/React code
- Write comprehensive tests for new features
- Update documentation for API changes
- Follow semantic versioning for releases

## 📄 License

This project is part of a hackathon submission and is intended for demonstration purposes. 

**License**: MIT License - see [LICENSE](LICENSE) file for details.

## 🆘 Support

### Getting Help
1. **📖 Check the documentation** above
2. **🐛 Review the troubleshooting** section
3. **🔍 Search existing issues** in the repository
4. **💬 Create a new issue** with detailed information

<!-- ### Contact Information
- **📧 Email**: [Your Email]
- **💬 Discord**: [Your Discord]
- **🐦 Twitter**: [Your Twitter] -->

---

<div align="center">

**Built with ❤️ for the hackathon community**

[⬆ Back to Top](#-student-loan-repayment-system-srs)

</div>






