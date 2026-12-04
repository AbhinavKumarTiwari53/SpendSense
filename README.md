# SpendSense

SpendSense is a full-stack personal finance and ledger management application. It provides users with a centralized dashboard to track cash flow, manage multi-account balances, log shared expenses, and utilize forward-looking financial planning tools.

## Features  

- **Financial Dashboard:** Real-time overview of total available balance, income, expenses, and cash-flow trends.
- **Ledger & People:** Manage contacts to track money lent and borrowed, supporting partial settlements and outstanding balances.
- **Transaction Management:** Quick-add functionality for income and expenses, along with bank statement importing.
- **Planning Tools:** Built-in calculators for EMI stress testing, goal planning, and FIRE (Financial Independence, Retire Early) projections.
- **Theme Support:** Fully responsive interface with native support for both light and dark modes.

## Tech Stack

**Client:**
- React (Vite)
- React Router
- Context API for state management

**Server:**
- Node.js
- Express
- MongoDB / Mongoose
- JSON Web Tokens (JWT) for authentication

## Getting Started

### Prerequisites
Ensure you have Node.js (v16+) and a MongoDB database (local or Atlas) configured.

### Installation

1. **Clone the repository:**
git clone https://github.com/AbhinavKumarTiwari53/SpendSense.git
cd SpendSense

2. **Backend Setup:**
cd server
npm install

Create a .env file in the server directory:
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PORT=5000

Start the server:
npm run dev

3. **Frontend Setup:**
Open a new terminal window:
cd client
npm install
npm run dev

The application will run at http://localhost:5173.

## License
This project is intended for personal use and portfolio demonstration.
