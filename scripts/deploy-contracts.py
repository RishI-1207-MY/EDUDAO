#!/usr/bin/env python3
"""
Deploy EduDAO Smart Contracts to Algorand Testnet

This script compiles and deploys all smart contracts using the Algorand CLI.
Make sure you have goal installed and configured for testnet.
"""

import subprocess
import sys
import os
from pathlib import Path

def run_command(cmd, description):
    """Run a command and handle errors"""
    print(f"\n🔄 {description}...")
    try:
        result = subprocess.run(cmd, shell=True, check=True, capture_output=True, text=True)
        print(f"✅ {description} completed successfully")
        return result.stdout.strip()
    except subprocess.CalledProcessError as e:
        print(f"❌ {description} failed:")
        print(f"Error: {e.stderr}")
        return None

def main():
    # Change to smart contract directory
    script_dir = Path(__file__).parent
    project_root = script_dir.parent
    smart_contract_dir = project_root / "smart contract"
    
    if not smart_contract_dir.exists():
        print("❌ Smart contract directory not found!")
        sys.exit(1)
    
    os.chdir(smart_contract_dir)
    print(f"📁 Working in: {smart_contract_dir}")
    
    # Step 1: Compile contracts
    print("\n" + "="*50)
    print("📦 COMPILING SMART CONTRACTS")
    print("="*50)
    
    compile_result = run_command("python SmartContracts.py", "Compiling PyTEAL contracts")
    if not compile_result:
        sys.exit(1)
    
    # Step 2: Check if goal is available
    print("\n" + "="*50)
    print("🔧 CHECKING ALGORAND CLI")
    print("="*50)
    
    goal_check = run_command("goal version", "Checking Algorand CLI")
    if not goal_check:
        print("❌ Algorand CLI (goal) not found. Please install it first.")
        print("   Visit: https://developer.algorand.org/docs/get-details/artifacts/")
        sys.exit(1)
    
    # Step 3: Get creator address
    print("\n" + "="*50)
    print("👤 WALLET SETUP")
    print("="*50)
    
    creator = input("Enter your Algorand address (creator): ").strip()
    if not creator:
        print("❌ Creator address is required!")
        sys.exit(1)
    
    # Step 4: Deploy contracts
    print("\n" + "="*50)
    print("🚀 DEPLOYING CONTRACTS")
    print("="*50)
    
    contracts = [
        ("governance", "Governance Contract"),
        ("reputation", "Reputation Contract"), 
        ("treasury", "Treasury Contract"),
        ("marketplace", "Marketplace Contract")
    ]
    
    app_ids = {}
    
    for contract_name, description in contracts:
        approval_file = f"{contract_name}_approval.teal"
        clear_file = f"{contract_name}_clear.teal"
        
        if not Path(approval_file).exists() or not Path(clear_file).exists():
            print(f"❌ {description} files not found!")
            continue
        
        # Deploy the contract
        deploy_cmd = f"""goal app create --creator {creator} --approval-prog {approval_file} --clear-prog {clear_file} --global-byteslices 32 --global-ints 8 --local-byteslices 8 --local-ints 8"""
        
        result = run_command(deploy_cmd, f"Deploying {description}")
        if result:
            # Extract app ID from output
            lines = result.split('\n')
            for line in lines:
                if 'Created app with app index' in line:
                    app_id = line.split()[-1]
                    app_ids[contract_name] = app_id
                    print(f"📋 {description} deployed with App ID: {app_id}")
                    break
    
    # Step 5: Generate environment file
    print("\n" + "="*50)
    print("📝 GENERATING ENVIRONMENT FILE")
    print("="*50)
    
    env_content = f"""# Algorand Network Configuration
NEXT_PUBLIC_ALGOD_URL=https://testnet-api.algonode.cloud
NEXT_PUBLIC_ALGOD_TOKEN=
NEXT_PUBLIC_ALGOD_PORT=

# Smart Contract App IDs
NEXT_PUBLIC_GOVERNANCE_APP_ID={app_ids.get('governance', '')}
NEXT_PUBLIC_REPUTATION_APP_ID={app_ids.get('reputation', '')}
NEXT_PUBLIC_TREASURY_APP_ID={app_ids.get('treasury', '')}
NEXT_PUBLIC_MARKETPLACE_APP_ID={app_ids.get('marketplace', '')}

# For deployment (keep secret)
CREATOR_MNEMONIC=
"""
    
    env_file = project_root / ".env.local"
    with open(env_file, 'w') as f:
        f.write(env_content)
    
    print(f"✅ Environment file created: {env_file}")
    
    # Step 6: Summary
    print("\n" + "="*50)
    print("🎉 DEPLOYMENT SUMMARY")
    print("="*50)
    
    print("Deployed contracts:")
    for contract_name, app_id in app_ids.items():
        print(f"  • {contract_name.title()}: {app_id}")
    
    print(f"\n📁 Environment file: {env_file}")
    print("\n🚀 Next steps:")
    print("1. Copy the .env.local file to your project root")
    print("2. Run: npm run dev")
    print("3. Open http://localhost:3000")
    print("4. Connect your Pera Wallet")
    print("5. Test the smart contract integration!")

if __name__ == "__main__":
    main()
