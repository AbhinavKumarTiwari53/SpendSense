# SpendSense 🪙

A premium, full-stack personal finance and ledger application built with the MERN stack. SpendSense helps you track expenses, manage balances across multiple accounts, analyze spending habits, and plan your financial future with a beautiful, modern, and responsive UI.

## ✨ Features
- **Dashboard & Analytics:** Real-time insights into your cash flow, income, and expenses.
- **Ledger & People:** Track who owes you and who you owe, with partial settlement support.
- **Planning Tools:** EMI stress tests, goal planner, FIRE (Financial Independence, Retire Early) planning, and safe-to-spend metrics.
- **Premium UI:** Fully responsive dark and light themes with smooth micro-interactions, custom charts, and a sleek sidebar layout.
- **Secure Auth:** JWT-based authentication for secure user sessions.

## 🛠️ Tech Stack
**Frontend:**
- React.js (Vite)
- React Router (Routing)
- Context API (State Management)
- Custom CSS / Inline Styling (Premium Dark/Light Theme)

**Backend:**
- Node.js & Express.js
- MongoDB & Mongoose
- JSON Web Tokens (JWT) for authentication

## 🚀 Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) and [MongoDB](https://www.mongodb.com/) installed on your machine.

### 1. Clone the repository
git clone https://github.com/AbhinavKumarTiwari53/SpendSense.git
cd SpendSense

### 2. Setup the Backend (Server)
cd server
npm install
Create a .env file in the server directory and add your MongoDB URI and JWT Secret:
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_super_secret_key
PORT=5000
Run the backend server:
npm run dev

### 3. Setup the Frontend (Client)
Open a new terminal window:
cd client
npm install
npm run dev
The app will be running at http://localhost:5173.

## 📝 License
This project is for personal use. All rights reserved.
