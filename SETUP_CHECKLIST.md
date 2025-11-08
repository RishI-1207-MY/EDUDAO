# Setup Checklist

Use this checklist to ensure your environment is properly configured.

## ✅ Pre-Deployment Checklist

- [ ] Node.js 18+ installed
- [ ] npm or yarn installed
- [ ] Project dependencies installed (`npm install`)
- [ ] Algorand testnet account created
- [ ] Testnet ALGO obtained (at least 1-2 ALGO)
- [ ] Pera Wallet installed (optional, for testing)

## ✅ Environment Setup

- [ ] `.env.local` file created
- [ ] `CREATOR_MNEMONIC` added to `.env.local`
- [ ] Algorand network configured (testnet/mainnet)
- [ ] `.env.local` is in `.gitignore` (already done)

## ✅ Smart Contract Deployment

- [ ] Run `npm run deploy:contracts`
- [ ] All 4 contracts deployed successfully
- [ ] App IDs received:
  - [ ] Governance App ID
  - [ ] Reputation App ID
  - [ ] Treasury App ID
  - [ ] Marketplace App ID
- [ ] App IDs added to `.env.local`

## ✅ Verification

- [ ] Contracts visible on [AlgoExplorer](https://testnet.algoexplorer.io/)
- [ ] Development server starts without errors (`npm run dev`)
- [ ] Frontend loads at http://localhost:3000
- [ ] Pera Wallet connects successfully
- [ ] Can create a proposal (Governance page)
- [ ] Transaction appears on AlgoExplorer

## ✅ Testing

- [ ] Create a proposal ✓
- [ ] Vote on a proposal ✓
- [ ] Award reputation points ✓
- [ ] Propose a withdrawal ✓
- [ ] List an ASA item ✓
- [ ] Buy an ASA item ✓

## 📝 Current Configuration

**Network:** ☐ Testnet  ☐ Mainnet

**App IDs:**
- Governance: `_________________`
- Reputation: `_________________`
- Treasury: `_________________`
- Marketplace: `_________________`

**Creator Address:** `_________________`

## 🐛 Issues Encountered

_List any issues you encountered during setup:_

1. 
2. 
3. 

## 📚 Next Steps

- [ ] Test all features
- [ ] Review smart contract code
- [ ] Set up monitoring/analytics
- [ ] Prepare for mainnet deployment
- [ ] Document any customizations

