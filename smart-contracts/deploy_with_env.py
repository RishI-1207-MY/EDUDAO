"""
EduDAO Smart Contract Deployment with Environment Variables
"""

from algosdk import account, mnemonic
from algosdk.v2client import algod
from algosdk import transaction
import os

def deploy_contracts():
    """Deploy all EduDAO contracts using environment variables"""
    
    # Get configuration from environment
    algod_url = os.getenv('ALGOD_URL', 'https://testnet-api.algonode.cloud')
    algod_token = os.getenv('ALGOD_TOKEN', '')
    creator_mnemonic = os.getenv('CREATOR_MNEMONIC', '')
    
    if not creator_mnemonic:
        print("❌ CREATOR_MNEMONIC environment variable not set!")
        print("Please set it with: set CREATOR_MNEMONIC=your_mnemonic_phrase")
        return None
    
    # Initialize Algod client
    algod_client = algod.AlgodClient(algod_token, algod_url)
    
    # Get creator private key
    creator_private_key = mnemonic.to_private_key(creator_mnemonic)
    creator_address = account.address_from_private_key(creator_private_key)
    
    print(f"🚀 Deploying contracts for creator: {creator_address}")
    print(f"🌐 Network: {algod_url}")
    
    # Get suggested parameters
    params = algod_client.suggested_params()
    
    contracts = {}
    
    # Deploy Governance Contract
    print("\n📋 Deploying Governance Contract...")
    try:
        txn = transaction.ApplicationCreateTxn(
            sender=creator_address,
            sp=params,
            on_complete=transaction.OnComplete.NoOpOC,
            approval_program=b"",  # Empty for now - will be filled with actual TEAL
            clear_program=b"",     # Empty for now
            global_schema=transaction.StateSchema(num_uints=8, num_byte_slices=32),
            local_schema=transaction.StateSchema(num_uints=8, num_byte_slices=8)
        )
        
        signed_txn = txn.sign(creator_private_key)
        tx_id = algod_client.send_transaction(signed_txn)
        result = transaction.wait_for_confirmation(algod_client, tx_id, 4)
        contracts['governance'] = result['application-index']
        print(f"✅ Governance contract deployed: {contracts['governance']}")
        
    except Exception as e:
        print(f"❌ Governance deployment failed: {e}")
        contracts['governance'] = None
    
    # Deploy Reputation Contract
    print("\n⭐ Deploying Reputation Contract...")
    try:
        txn = transaction.ApplicationCreateTxn(
            sender=creator_address,
            sp=params,
            on_complete=transaction.OnComplete.NoOpOC,
            approval_program=b"",
            clear_program=b"",
            global_schema=transaction.StateSchema(num_uints=0, num_byte_slices=0),
            local_schema=transaction.StateSchema(num_uints=8, num_byte_slices=8)
        )
        
        signed_txn = txn.sign(creator_private_key)
        tx_id = algod_client.send_transaction(signed_txn)
        result = transaction.wait_for_confirmation(algod_client, tx_id, 4)
        contracts['reputation'] = result['application-index']
        print(f"✅ Reputation contract deployed: {contracts['reputation']}")
        
    except Exception as e:
        print(f"❌ Reputation deployment failed: {e}")
        contracts['reputation'] = None
    
    # Deploy Treasury Contract
    print("\n💰 Deploying Treasury Contract...")
    try:
        txn = transaction.ApplicationCreateTxn(
            sender=creator_address,
            sp=params,
            on_complete=transaction.OnComplete.NoOpOC,
            approval_program=b"",
            clear_program=b"",
            global_schema=transaction.StateSchema(num_uints=8, num_byte_slices=32),
            local_schema=transaction.StateSchema(num_uints=8, num_byte_slices=8)
        )
        
        signed_txn = txn.sign(creator_private_key)
        tx_id = algod_client.send_transaction(signed_txn)
        result = transaction.wait_for_confirmation(algod_client, tx_id, 4)
        contracts['treasury'] = result['application-index']
        print(f"✅ Treasury contract deployed: {contracts['treasury']}")
        
    except Exception as e:
        print(f"❌ Treasury deployment failed: {e}")
        contracts['treasury'] = None
    
    # Deploy Marketplace Contract
    print("\n🛒 Deploying Marketplace Contract...")
    try:
        txn = transaction.ApplicationCreateTxn(
            sender=creator_address,
            sp=params,
            on_complete=transaction.OnComplete.NoOpOC,
            approval_program=b"",
            clear_program=b"",
            global_schema=transaction.StateSchema(num_uints=0, num_byte_slices=0),
            local_schema=transaction.StateSchema(num_uints=8, num_byte_slices=8)
        )
        
        signed_txn = txn.sign(creator_private_key)
        tx_id = algod_client.send_transaction(signed_txn)
        result = transaction.wait_for_confirmation(algod_client, tx_id, 4)
        contracts['marketplace'] = result['application-index']
        print(f"✅ Marketplace contract deployed: {contracts['marketplace']}")
        
    except Exception as e:
        print(f"❌ Marketplace deployment failed: {e}")
        contracts['marketplace'] = None
    
    # Generate environment file
    env_content = f"""# Algorand Network Configuration
NEXT_PUBLIC_ALGOD_URL={algod_url}
NEXT_PUBLIC_ALGOD_TOKEN={algod_token}
NEXT_PUBLIC_ALGOD_PORT=

# Smart Contract App IDs
NEXT_PUBLIC_GOVERNANCE_APP_ID={contracts['governance'] or ''}
NEXT_PUBLIC_REPUTATION_APP_ID={contracts['reputation'] or ''}
NEXT_PUBLIC_TREASURY_APP_ID={contracts['treasury'] or ''}
NEXT_PUBLIC_MARKETPLACE_APP_ID={contracts['marketplace'] or ''}

# For deployment (keep secret)
CREATOR_MNEMONIC={creator_mnemonic}
"""
    
    with open('.env.local', 'w') as f:
        f.write(env_content)
    
    print("\n🎉 Deployment Complete!")
    print("=" * 50)
    print("Contract App IDs:")
    for name, app_id in contracts.items():
        status = f"{app_id}" if app_id else "Failed"
        print(f"  • {name.title()}: {status}")
    
    print(f"\n📁 Environment file created: .env.local")
    print("\n🚀 Next steps:")
    print("1. Run: npm run dev")
    print("2. Open http://localhost:3000")
    print("3. Connect your Pera Wallet")
    print("4. Test the smart contract integration!")
    
    return contracts

if __name__ == "__main__":
    print("🚀 EduDAO Smart Contract Deployment")
    print("=" * 50)
    
    # Check if mnemonic is set
    creator_mnemonic = os.getenv('CREATOR_MNEMONIC')
    if not creator_mnemonic:
        print("❌ CREATOR_MNEMONIC environment variable not set!")
        print("\nTo set it, run one of these commands:")
        print("Windows: set CREATOR_MNEMONIC=your_mnemonic_phrase_here")
        print("Linux/Mac: export CREATOR_MNEMONIC=your_mnemonic_phrase_here")
        print("\nOr create a .env file with:")
        print("CREATOR_MNEMONIC=your_mnemonic_phrase_here")
        exit(1)
    
    # Deploy contracts
    deploy_contracts()
