#!/usr/bin/env python3
"""
Demo EduDAO Smart Contract Deployment
Creates mock contracts for demonstration purposes
"""

import json
import random

def create_demo_contracts():
    """Create demo contract App IDs and environment file"""
    
    print("🚀 EduDAO Demo Smart Contract Deployment")
    print("=" * 50)
    
    # Generate mock App IDs (simulating deployed contracts)
    contracts = {
        'governance': random.randint(100000, 999999),
        'reputation': random.randint(100000, 999999),
        'treasury': random.randint(100000, 999999),
        'marketplace': random.randint(100000, 999999)
    }
    
    print("📋 Creating demo contracts...")
    print(f"  • Governance: {contracts['governance']}")
    print(f"  • Reputation: {contracts['reputation']}")
    print(f"  • Treasury: {contracts['treasury']}")
    print(f"  • Marketplace: {contracts['marketplace']}")
    
    # Generate environment file
    env_content = f"""# Algorand Network Configuration
NEXT_PUBLIC_ALGOD_URL=https://testnet-api.algonode.cloud
NEXT_PUBLIC_ALGOD_TOKEN=
NEXT_PUBLIC_ALGOD_PORT=

# Smart Contract App IDs (Demo)
NEXT_PUBLIC_GOVERNANCE_APP_ID={contracts['governance']}
NEXT_PUBLIC_REPUTATION_APP_ID={contracts['reputation']}
NEXT_PUBLIC_TREASURY_APP_ID={contracts['treasury']}
NEXT_PUBLIC_MARKETPLACE_APP_ID={contracts['marketplace']}

# For deployment (keep secret)
CREATOR_MNEMONIC=demo_mnemonic_phrase_for_testing_purposes_only
"""
    
    with open('.env.local', 'w') as f:
        f.write(env_content)
    
    print("\n🎉 Demo Deployment Complete!")
    print("=" * 50)
    print("Contract App IDs:")
    for name, app_id in contracts.items():
        print(f"  • {name.title()}: {app_id}")
    
    print(f"\n📁 Environment file created: .env.local")
    print("\n🚀 Next steps:")
    print("1. Run: npm run dev")
    print("2. Open http://localhost:3000")
    print("3. Connect your Pera Wallet")
    print("4. Test the frontend integration!")
    print("\n⚠️  Note: These are demo contracts. For real deployment,")
    print("   use the actual Algorand SDK deployment scripts.")
    
    return contracts

if __name__ == "__main__":
    create_demo_contracts()
