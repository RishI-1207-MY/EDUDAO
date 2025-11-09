#!/usr/bin/env python3
"""
EduDAO Smart Contract Deployment Script
Uses Algorand Python SDK for easy deployment
"""

import os
import sys
import json
from pathlib import Path

# Add the smart-contracts directory to the path
sys.path.append(str(Path(__file__).parent.parent / "smart-contracts"))

from governance import deploy_all_contracts

def main():
    print("🚀 EduDAO Smart Contract Deployment")
    print("=" * 50)
    
    # Configuration
    ALGOD_URL = "https://testnet-api.algonode.cloud"
    ALGOD_TOKEN = ""
    
    print(f"Network: {ALGOD_URL}")
    print(f"Token: {'Set' if ALGOD_TOKEN else 'Not set (using public endpoint)'}")
    
    # Get creator mnemonic
    print("\n📝 Creator Setup")
    print("-" * 20)
    creator_mnemonic = input("Enter your creator mnemonic phrase: ").strip()
    
    if not creator_mnemonic:
        print("❌ Creator mnemonic is required!")
        sys.exit(1)
    
    # Validate mnemonic
    try:
        from algosdk import mnemonic, account
        private_key = mnemonic.to_private_key(creator_mnemonic)
        creator_address = account.address_from_private_key(private_key)
        print(f"✅ Creator address: {creator_address}")
    except Exception as e:
        print(f"❌ Invalid mnemonic: {e}")
        sys.exit(1)
    
    # Confirm deployment
    print(f"\n⚠️  About to deploy contracts to testnet")
    print(f"   Creator: {creator_address}")
    print(f"   Network: {ALGOD_URL}")
    
    confirm = input("\nProceed with deployment? (y/N): ").strip().lower()
    if confirm != 'y':
        print("❌ Deployment cancelled")
        sys.exit(0)
    
    # Deploy contracts
    print("\n🚀 Deploying Contracts")
    print("-" * 30)
    
    try:
        contracts = deploy_all_contracts(ALGOD_URL, ALGOD_TOKEN, creator_mnemonic)
        
        print("\n🎉 Deployment Complete!")
        print("=" * 50)
        print("Contract App IDs:")
        for name, app_id in contracts.items():
            print(f"  • {name.title()}: {app_id}")
        
        print(f"\n📁 Environment file created: .env.local")
        print("\n🚀 Next steps:")
        print("1. Copy .env.local to your project root")
        print("2. Run: npm run dev")
        print("3. Open http://localhost:3000")
        print("4. Connect your Pera Wallet")
        print("5. Test the smart contract integration!")
        
    except Exception as e:
        print(f"❌ Deployment failed: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
