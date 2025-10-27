# Smart Contract Integration Guide

This guide explains how to integrate the Algorand smart contracts with the EDUDAO frontend application.

## Overview

The EDUDAO application includes four main smart contracts:

1. **Governance Contract** - Manages proposals and voting
2. **Reputation Contract** - Tracks member reputation points
3. **Treasury Contract** - Handles fund withdrawals and approvals
4. **Marketplace Contract** - Manages ASA (Algorand Standard Asset) trading

## Prerequisites

- Node.js 18+ and npm/yarn
- Algorand wallet (Pera Wallet recommended)
- Algorand testnet account with some ALGO for transaction fees
- Basic understanding of Algorand blockchain

## Setup Instructions

### 1. Environment Configuration

Create a `.env.local` file in the project root with the following variables:

```env
# Algorand Network Configuration
NEXT_PUBLIC_ALGOD_URL=https://testnet-api.algonode.cloud
NEXT_PUBLIC_ALGOD_TOKEN=
NEXT_PUBLIC_ALGOD_PORT=

# Smart Contract App IDs (set after deployment)
NEXT_PUBLIC_GOVERNANCE_APP_ID=
NEXT_PUBLIC_REPUTATION_APP_ID=
NEXT_PUBLIC_TREASURY_APP_ID=
NEXT_PUBLIC_MARKETPLACE_APP_ID=

# Creator Configuration (for deployment)
CREATOR_MNEMONIC=your_25_word_mnemonic_phrase_here
```

### 2. Deploy Smart Contracts

Run the deployment script to deploy all smart contracts:

```bash
# Install dependencies
npm install

# Deploy smart contracts
npx tsx scripts/deploy.ts
```

The deployment script will:
- Compile all TEAL smart contracts
- Deploy them to the Algorand testnet
- Output the application IDs
- Provide instructions for updating environment variables

### 3. Update Environment Variables

After deployment, copy the application IDs to your `.env.local` file:

```env
NEXT_PUBLIC_GOVERNANCE_APP_ID=123456
NEXT_PUBLIC_REPUTATION_APP_ID=123457
NEXT_PUBLIC_TREASURY_APP_ID=123458
NEXT_PUBLIC_MARKETPLACE_APP_ID=123459
```

### 4. Start the Application

```bash
npm run dev
```

## Smart Contract Features

### Governance Contract

**Functions:**
- `create_proposal(title, description, duration)` - Create a new proposal
- `vote(proposal_id, vote_value)` - Cast a vote (1=for, 0=against, 2=abstain)
- `close_proposal(proposal_id)` - Close a proposal (creator only)

**Frontend Integration:**
- Real-time proposal loading from blockchain
- Voting functionality with transaction confirmation
- Proposal creation with duration settings
- Status tracking (active/closed/pending)

### Reputation Contract

**Functions:**
- `award(target_address, points)` - Award reputation points to a member
- Local state storage for member reputation scores

**Frontend Integration:**
- Reputation leaderboard
- Award points interface
- Member reputation tracking
- Integration with governance voting power

### Treasury Contract

**Functions:**
- `propose_withdraw(amount, to_address)` - Propose a withdrawal
- `approve_withdraw(request_id)` - Approve a withdrawal request
- Box storage for withdrawal requests

**Frontend Integration:**
- Withdrawal proposal interface
- Approval workflow
- Transaction history
- Multi-signature support

### Marketplace Contract

**Functions:**
- `list_item(asa_id, price)` - List an ASA for sale
- `buy_item(asa_id)` - Purchase a listed ASA
- Box storage for marketplace listings

**Frontend Integration:**
- ASA listing interface
- Marketplace browsing
- Purchase functionality
- Price management

## Frontend Components

### Key Files

- `src/lib/algorand.ts` - Core Algorand integration functions
- `src/lib/config.ts` - Configuration management
- `src/app/dashboard/governance/page.tsx` - Governance interface
- `src/app/dashboard/treasury/page.tsx` - Treasury management
- `src/app/dashboard/marketplace/page.tsx` - Marketplace interface
- `src/app/dashboard/reputation/page.tsx` - Reputation system

### Wallet Integration

The application uses Pera Wallet for Algorand wallet integration:

- Automatic wallet detection
- Connection/disconnection handling
- Transaction signing
- Account management

### Error Handling

- Smart contract deployment status checking
- Transaction failure handling
- Network connectivity issues
- Wallet connection errors

## Development Workflow

### 1. Local Development

```bash
# Start development server
npm run dev

# The app will use mock data if smart contracts aren't deployed
# Deploy contracts to test real functionality
```

### 2. Testing Smart Contracts

```bash
# Deploy to testnet
npx tsx scripts/deploy.ts

# Test individual functions
# Use the frontend interface to interact with contracts
```

### 3. Production Deployment

```bash
# Build for production
npm run build

# Deploy to mainnet (update environment variables)
# Use mainnet Algorand node
```

## Troubleshooting

### Common Issues

1. **"Smart Contract Not Deployed" Warning**
   - Deploy contracts using the deployment script
   - Update environment variables with correct app IDs

2. **Wallet Connection Issues**
   - Ensure Pera Wallet is installed
   - Check browser permissions
   - Verify network connectivity

3. **Transaction Failures**
   - Check account balance for transaction fees
   - Verify smart contract parameters
   - Check network status

4. **Environment Variable Issues**
   - Ensure all required variables are set
   - Check variable names and values
   - Restart development server after changes

### Debug Mode

Enable debug logging by setting:

```env
NODE_ENV=development
```

This will show detailed transaction information and error messages.

## Security Considerations

1. **Private Key Management**
   - Never commit private keys or mnemonics to version control
   - Use environment variables for sensitive data
   - Consider using hardware wallets for production

2. **Smart Contract Security**
   - Review TEAL code before deployment
   - Test thoroughly on testnet
   - Consider professional audits for production

3. **Frontend Security**
   - Validate all user inputs
   - Implement proper error handling
   - Use HTTPS in production

## API Reference

### Core Functions

```typescript
// Wallet Management
connectWallet(): Promise<string[]>
disconnectWallet(): Promise<void>
getActiveAddress(): string | null

// Smart Contract Interactions
createProposal(appId: number, title: string, desc: string, duration: number): Promise<string>
vote(appId: number, proposalId: number, value: number): Promise<string>
awardReputation(appId: number, targetAddress: string, points: number): Promise<string>
proposeWithdraw(appId: number, amount: number, toAddress: string): Promise<string>
listItem(appId: number, asaId: number, price: number): Promise<string>

// Data Fetching
getAllProposals(appId: number): Promise<Proposal[]>
getAllTreasuryRequests(appId: number): Promise<TreasuryRequest[]>
getUserReputation(appId: number, address: string): Promise<number>
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Support

For issues and questions:
- Check the troubleshooting section
- Review Algorand documentation
- Open an issue on GitHub
- Contact the development team

## License

This project is licensed under the MIT License - see the LICENSE file for details.
