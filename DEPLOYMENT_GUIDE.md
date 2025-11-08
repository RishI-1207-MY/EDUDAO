# EduDAO Smart Contract Integration Guide

## Prerequisites

1. **Algorand Wallet**: Install [Pera Wallet](https://perawallet.app/) browser extension
2. **Testnet ALGO**: Get testnet ALGO from [Algorand Faucet](https://testnet.algoexplorer.io/dispenser)
3. **Node.js**: Version 18 or higher

## Environment Setup

Create a `.env.local` file in the project root with the following variables:

```bash
# Algorand Network Configuration
NEXT_PUBLIC_ALGOD_URL=https://testnet-api.algonode.cloud
NEXT_PUBLIC_ALGOD_TOKEN=
NEXT_PUBLIC_ALGOD_PORT=

# Smart Contract App IDs (set these after deploying your contracts)
NEXT_PUBLIC_GOVERNANCE_APP_ID=
NEXT_PUBLIC_REPUTATION_APP_ID=
NEXT_PUBLIC_TREASURY_APP_ID=
NEXT_PUBLIC_MARKETPLACE_APP_ID=

# For deployment (keep secret)
CREATOR_MNEMONIC=your_mnemonic_phrase_here
```

## Deploying Smart Contracts

### 1. Compile the Contracts

```bash
cd "smart contract"
python SmartContracts.py
```

This will generate:
- `governance_approval.teal` and `governance_clear.teal`
- `reputation_approval.teal` and `reputation_clear.teal`
- `treasury_approval.teal` and `treasury_clear.teal`
- `marketplace_approval.teal` and `marketplace_clear.teal`

### 2. Deploy Using Algorand CLI

Install Algorand CLI tools and deploy each contract:

```bash
# Deploy Governance Contract
goal app create --creator YOUR_ADDRESS --approval-prog governance_approval.teal --clear-prog governance_clear.teal --global-byteslices 32 --global-ints 8 --local-byteslices 8 --local-ints 8

# Deploy Reputation Contract
goal app create --creator YOUR_ADDRESS --approval-prog reputation_approval.teal --clear-prog reputation_clear.teal --global-byteslices 0 --global-ints 0 --local-byteslices 8 --local-ints 8

# Deploy Treasury Contract
goal app create --creator YOUR_ADDRESS --approval-prog treasury_approval.teal --clear-prog treasury_clear.teal --global-byteslices 32 --global-ints 8 --local-byteslices 8 --local-ints 8

# Deploy Marketplace Contract
goal app create --creator YOUR_ADDRESS --approval-prog marketplace_approval.teal --clear-prog marketplace_clear.teal --global-byteslices 0 --global-ints 0 --local-byteslices 8 --local-ints 8
```

### 3. Update Environment Variables

Copy the App IDs from the deployment output and update your `.env.local` file.

## Running the Frontend

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

## Testing the Integration

1. **Connect Wallet**: Click "Connect Wallet" and approve the connection in Pera Wallet
2. **Governance**: Create proposals and vote (requires governance contract)
3. **Roles**: Award reputation points to addresses (requires reputation contract)
4. **Treasury**: Propose and approve withdrawals (requires treasury contract)
5. **Marketplace**: List and buy ASAs (requires marketplace contract)

## Troubleshooting

### Wallet Connection Issues
- Ensure Pera Wallet is installed and unlocked
- Check that you're on the correct network (Testnet)
- Clear browser cache and try again

### Smart Contract Errors
- Verify all App IDs are correctly set in `.env.local`
- Ensure contracts are deployed and active
- Check that you have sufficient ALGO for transaction fees

### Data Not Loading
- Check browser console for errors
- Verify network connectivity to Algorand testnet
- Ensure contracts are properly deployed

## Next Steps

1. Deploy contracts to mainnet for production use
2. Add comprehensive error handling
3. Implement proper user authentication
4. Add transaction history and analytics
5. Create mobile-responsive design
