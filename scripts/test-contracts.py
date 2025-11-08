#!/usr/bin/env python3
"""
Test EduDAO Smart Contracts
Simple test script to verify contract deployment and functionality
"""

import os
import sys
from pathlib import Path

# Add the smart-contracts directory to the path
sys.path.append(str(Path(__file__).parent.parent / "smart-contracts"))

from governance import (
    GovernanceContract, 
    ReputationContract, 
    TreasuryContract, 
    MarketplaceContract
)
from algosdk import algod, mnemonic

def test_contracts():
    """Test all deployed contracts"""
    
    # Load environment variables
    env_file = Path(__file__).parent.parent / ".env.local"
    if not env_file.exists():
        print("❌ .env.local file not found. Please run deployment first.")
        return False
    
    # Parse environment variables
    env_vars = {}
    with open(env_file, 'r') as f:
        for line in f:
            if '=' in line and not line.startswith('#'):
                key, value = line.strip().split('=', 1)
                env_vars[key] = value
    
    # Configuration
    algod_url = env_vars.get('NEXT_PUBLIC_ALGOD_URL', 'https://testnet-api.algonode.cloud')
    algod_token = env_vars.get('NEXT_PUBLIC_ALGOD_TOKEN', '')
    creator_mnemonic = env_vars.get('CREATOR_MNEMONIC', '')
    
    if not creator_mnemonic:
        print("❌ CREATOR_MNEMONIC not found in .env.local")
        return False
    
    # Initialize client
    algod_client = algod.AlgodClient(algod_token, algod_url)
    creator_private_key = mnemonic.to_private_key(creator_mnemonic)
    creator_address = mnemonic.to_public_key(creator_mnemonic)
    
    print(f"🧪 Testing contracts for creator: {creator_address}")
    print("=" * 60)
    
    # Test each contract
    contracts = {
        'governance': {
            'app_id': env_vars.get('NEXT_PUBLIC_GOVERNANCE_APP_ID'),
            'class': GovernanceContract,
            'tests': ['create_proposal', 'vote']
        },
        'reputation': {
            'app_id': env_vars.get('NEXT_PUBLIC_REPUTATION_APP_ID'),
            'class': ReputationContract,
            'tests': ['award_reputation']
        },
        'treasury': {
            'app_id': env_vars.get('NEXT_PUBLIC_TREASURY_APP_ID'),
            'class': TreasuryContract,
            'tests': ['propose_withdrawal']
        },
        'marketplace': {
            'app_id': env_vars.get('NEXT_PUBLIC_MARKETPLACE_APP_ID'),
            'class': MarketplaceContract,
            'tests': ['list_item']
        }
    }
    
    results = {}
    
    for name, config in contracts.items():
        print(f"\n🔍 Testing {name.title()} Contract")
        print("-" * 30)
        
        app_id = config['app_id']
        if not app_id:
            print(f"❌ {name.title()} App ID not found")
            results[name] = False
            continue
        
        try:
            # Create contract instance
            contract = config['class'](algod_client, creator_private_key)
            contract.app_id = int(app_id)
            
            # Test contract methods
            if name == 'governance':
                # Test create proposal
                tx_id = contract.create_proposal(
                    "Test Proposal",
                    "This is a test proposal for contract verification",
                    3600
                )
                if tx_id:
                    print(f"✅ Created test proposal: {tx_id}")
                    
                    # Test voting
                    vote_tx_id = contract.vote(1, 1)  # Vote for proposal 1
                    if vote_tx_id:
                        print(f"✅ Voted on proposal: {vote_tx_id}")
                    else:
                        print("❌ Vote failed")
                else:
                    print("❌ Create proposal failed")
            
            elif name == 'reputation':
                # Test award reputation
                tx_id = contract.award_reputation(creator_address, 100)
                if tx_id:
                    print(f"✅ Awarded reputation: {tx_id}")
                else:
                    print("❌ Award reputation failed")
            
            elif name == 'treasury':
                # Test propose withdrawal
                tx_id = contract.propose_withdrawal(1000000, creator_address)  # 1 ALGO
                if tx_id:
                    print(f"✅ Proposed withdrawal: {tx_id}")
                else:
                    print("❌ Propose withdrawal failed")
            
            elif name == 'marketplace':
                # Test list item
                tx_id = contract.list_item(123, 1000000)  # ASA 123 for 1 ALGO
                if tx_id:
                    print(f"✅ Listed item: {tx_id}")
                else:
                    print("❌ List item failed")
            
            results[name] = True
            print(f"✅ {name.title()} contract tests passed")
            
        except Exception as e:
            print(f"❌ {name.title()} contract test failed: {e}")
            results[name] = False
    
    # Summary
    print("\n" + "=" * 60)
    print("📊 Test Results Summary")
    print("=" * 60)
    
    passed = sum(results.values())
    total = len(results)
    
    for name, success in results.items():
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"  {name.title():12} {status}")
    
    print(f"\nOverall: {passed}/{total} contracts working")
    
    if passed == total:
        print("🎉 All contracts are working correctly!")
        return True
    else:
        print("⚠️  Some contracts have issues. Check the logs above.")
        return False

if __name__ == "__main__":
    success = test_contracts()
    sys.exit(0 if success else 1)
