# EduDAO Smart Contract Deployment Guide

This guide shows you how to deploy the EduDAO smart contracts using the Algorand Python SDK and TypeScript integration.

## Prerequisites

1. **Python 3.8+** installed
2. **Node.js 18+** installed
3. **Pera Wallet** browser extension
4. **Testnet ALGO** from [Algorand Faucet](https://testnet.algoexplorer.io/dispenser)

## Quick Start

### 1. Install Python Dependencies

```bash
pip install -r requirements.txt
```

### 2. Deploy Smart Contracts

```bash
python scripts/deploy.py
```

This will:
- Prompt for your creator mnemonic phrase
- Deploy all 4 contracts (Governance, Reputation, Treasury, Marketplace)
- Generate a `.env.local` file with the contract App IDs

### 3. Start the Frontend

```bash
npm install
npm run dev
```

### 4. Test the Integration

1. Open http://localhost:3000
2. Connect your Pera Wallet
3. Navigate to different dashboard pages to test contract interactions

## Contract Architecture

### Governance Contract
- **Purpose**: Manage DAO proposals and voting
- **Methods**: `create_proposal`, `vote`, `close_proposal`, `get_proposal`
- **Storage**: Global state for proposal count, local state for votes

### Reputation Contract
- **Purpose**: Track member reputation points
- **Methods**: `award`, `get_reputation`
- **Storage**: Local state per account

### Treasury Contract
- **Purpose**: Manage multi-signature withdrawals
- **Methods**: `propose_withdraw`, `approve_withdraw`
- **Storage**: Global state for requests, boxes for approval tracking

### Marketplace Contract
- **Purpose**: List and trade ASAs
- **Methods**: `list_item`, `buy_item`
- **Storage**: Boxes for item listings

## TypeScript Integration

The contracts are integrated with TypeScript through the `src/lib/contracts.ts` file:

```typescript
import { getContracts } from '@/lib/algorand';

// Get contract instance
const contracts = getContracts();

// Create a proposal
const txId = await contracts.createProposal(
  governanceAppId,
  "My Proposal",
  "This is a test proposal",
  3600 // 1 hour
);

// Vote on a proposal
await contracts.vote(governanceAppId, 1, 1); // 1 = for, 0 = against, 2 = abstain
```

## Environment Variables

After deployment, your `.env.local` file will contain:

```bash
NEXT_PUBLIC_ALGOD_URL=https://testnet-api.algonode.cloud
NEXT_PUBLIC_ALGOD_TOKEN=
NEXT_PUBLIC_ALGOD_PORT=

NEXT_PUBLIC_GOVERNANCE_APP_ID=123
NEXT_PUBLIC_REPUTATION_APP_ID=124
NEXT_PUBLIC_TREASURY_APP_ID=125
NEXT_PUBLIC_MARKETPLACE_APP_ID=126

CREATOR_MNEMONIC=your_mnemonic_phrase_here
```

## Customization

### Adding New Contract Methods

1. **Python SDK** (`smart-contracts/governance.py`):
```python
def new_method(self, param1, param2):
    # Implementation
    pass
```

2. **TypeScript SDK** (`src/lib/contracts.ts`):
```typescript
async newMethod(param1: string, param2: number): Promise<string> {
    // Implementation
}
```

3. **Frontend Integration** (`src/lib/algorand.ts`):
```typescript
export async function newMethod(param1: string, param2: number): Promise<string> {
    const contracts = getContracts();
    return await contracts.newMethod(param1, param2);
}
```

### Deploying to Mainnet

1. Update `ALGOD_URL` to mainnet endpoint
2. Use mainnet ALGO for deployment
3. Update environment variables
4. Test thoroughly before going live

## Troubleshooting

### Common Issues

1. **"No connected wallet"**: Make sure Pera Wallet is installed and connected
2. **"Contract not deployed"**: Check that App IDs are set in environment variables
3. **Transaction failed**: Ensure you have sufficient ALGO for transaction fees
4. **Invalid mnemonic**: Double-check your mnemonic phrase

### Debug Mode

Enable debug logging by setting:
```bash
NEXT_PUBLIC_DEBUG=true
```

## Security Notes

- Never commit your `.env.local` file to version control
- Keep your creator mnemonic phrase secure
- Test on testnet before mainnet deployment
- Consider using a hardware wallet for production

## Next Steps

1. **Add more contract methods** as needed
2. **Implement proper error handling** in the frontend
3. **Add transaction history** and analytics
4. **Create mobile app** using the same contract SDK
5. **Deploy to mainnet** when ready for production

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the Algorand documentation
3. Open an issue in the repository
