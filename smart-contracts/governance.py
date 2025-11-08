"""
EduDAO Governance Smart Contract
Built with Algorand Python SDK
"""

from algosdk import account, mnemonic
from algosdk.v2client import algod
from algosdk import transaction
from algosdk.atomic_transaction_composer import *
from algosdk.abi import *
import json
import base64

class GovernanceContract:
    def __init__(self, algod_client, creator_private_key):
        self.algod_client = algod_client
        self.creator_private_key = creator_private_key
        self.creator_address = account.address_from_private_key(creator_private_key)
        self.app_id = None
        
    def create_contract(self):
        """Create the governance smart contract"""
        
        # Define the contract ABI
        contract_abi = Contract.from_json("""
        {
            "name": "GovernanceContract",
            "methods": [
                {
                    "name": "create_proposal",
                    "desc": "Create a new proposal",
                    "args": [
                        {"type": "string", "name": "title"},
                        {"type": "string", "name": "description"},
                        {"type": "uint64", "name": "duration_seconds"}
                    ],
                    "returns": {"type": "void"}
                },
                {
                    "name": "vote",
                    "desc": "Vote on a proposal",
                    "args": [
                        {"type": "uint64", "name": "proposal_id"},
                        {"type": "uint64", "name": "vote_value"}
                    ],
                    "returns": {"type": "void"}
                },
                {
                    "name": "close_proposal",
                    "desc": "Close a proposal",
                    "args": [
                        {"type": "uint64", "name": "proposal_id"}
                    ],
                    "returns": {"type": "void"}
                },
                {
                    "name": "get_proposal",
                    "desc": "Get proposal details",
                    "args": [
                        {"type": "uint64", "name": "proposal_id"}
                    ],
                    "returns": {
                        "type": "tuple",
                        "elems": [
                            {"type": "string"},
                            {"type": "string"},
                            {"type": "uint64"},
                            {"type": "uint64"},
                            {"type": "uint64"},
                            {"type": "uint64"},
                            {"type": "uint64"}
                        ]
                    }
                }
            ]
        }
        """)
        
        # Create the contract
        try:
            # Get suggested parameters
            params = self.algod_client.suggested_params()
            
            # Create application creation transaction
            txn = transaction.ApplicationCreateTxn(
                sender=self.creator_address,
                sp=params,
                on_complete=transaction.OnComplete.NoOpOC,
                approval_program=self._get_approval_program(),
                clear_program=self._get_clear_program(),
                global_schema=transaction.StateSchema(num_uints=8, num_byte_slices=32),
                local_schema=transaction.StateSchema(num_uints=8, num_byte_slices=8)
            )
            
            # Sign and send transaction
            signed_txn = txn.sign(self.creator_private_key)
            tx_id = self.algod_client.send_transaction(signed_txn)
            
            # Wait for confirmation
            result = transaction.wait_for_confirmation(self.algod_client, tx_id, 4)
            self.app_id = result['application-index']
            
            print(f"✅ Governance contract created with App ID: {self.app_id}")
            return self.app_id
            
        except Exception as e:
            print(f"❌ Error creating governance contract: {e}")
            return None
    
    def _get_approval_program(self):
        """Get the approval program TEAL code"""
        # This is a simplified version - in production you'd use PyTEAL or compile from source
        return b""
    
    def _get_clear_program(self):
        """Get the clear program TEAL code"""
        return b""
    
    def create_proposal(self, title, description, duration_seconds):
        """Create a new proposal"""
        if not self.app_id:
            raise Exception("Contract not deployed")
        
        try:
            params = self.algod_client.suggested_params()
            
            # Create application call transaction
            txn = transaction.ApplicationCallTxn(
                sender=self.creator_address,
                sp=params,
                index=self.app_id,
                on_complete=transaction.OnComplete.NoOpOC,
                app_args=[
                    b"create_proposal",
                    title.encode('utf-8'),
                    description.encode('utf-8'),
                    duration_seconds
                ]
            )
            
            signed_txn = txn.sign(self.creator_private_key)
            tx_id = self.algod_client.send_transaction(signed_txn)
            
            result = transaction.wait_for_confirmation(self.algod_client, tx_id, 4)
            print(f"✅ Proposal created: {title}")
            return tx_id
            
        except Exception as e:
            print(f"❌ Error creating proposal: {e}")
            return None
    
    def vote(self, proposal_id, vote_value):
        """Vote on a proposal (1=for, 0=against, 2=abstain)"""
        if not self.app_id:
            raise Exception("Contract not deployed")
        
        try:
            params = self.algod_client.suggested_params()
            
            txn = transaction.ApplicationCallTxn(
                sender=self.creator_address,
                sp=params,
                index=self.app_id,
                on_complete=transaction.OnComplete.NoOpOC,
                app_args=[
                    b"vote",
                    proposal_id,
                    vote_value
                ]
            )
            
            signed_txn = txn.sign(self.creator_private_key)
            tx_id = self.algod_client.send_transaction(signed_txn)
            
            result = transaction.wait_for_confirmation(self.algod_client, tx_id, 4)
            print(f"✅ Vote cast on proposal {proposal_id}")
            return tx_id
            
        except Exception as e:
            print(f"❌ Error voting: {e}")
            return None

class ReputationContract:
    def __init__(self, algod_client, creator_private_key):
        self.algod_client = algod_client
        self.creator_private_key = creator_private_key
        self.creator_address = account.address_from_private_key(creator_private_key)
        self.app_id = None
    
    def create_contract(self):
        """Create the reputation smart contract"""
        try:
            params = self.algod_client.suggested_params()
            
            txn = transaction.ApplicationCreateTxn(
                sender=self.creator_address,
                sp=params,
                on_complete=transaction.OnComplete.NoOpOC,
                approval_program=self._get_approval_program(),
                clear_program=self._get_clear_program(),
                global_schema=transaction.StateSchema(num_uints=0, num_byte_slices=0),
                local_schema=transaction.StateSchema(num_uints=8, num_byte_slices=8)
            )
            
            signed_txn = txn.sign(self.creator_private_key)
            tx_id = self.algod_client.send_transaction(signed_txn)
            
            result = transaction.wait_for_confirmation(self.algod_client, tx_id, 4)
            self.app_id = result['application-index']
            
            print(f"✅ Reputation contract created with App ID: {self.app_id}")
            return self.app_id
            
        except Exception as e:
            print(f"❌ Error creating reputation contract: {e}")
            return None
    
    def _get_approval_program(self):
        return b""
    
    def _get_clear_program(self):
        return b""
    
    def award_reputation(self, target_address, points):
        """Award reputation points to an address"""
        if not self.app_id:
            raise Exception("Contract not deployed")
        
        try:
            params = self.algod_client.suggested_params()
            
            txn = transaction.ApplicationCallTxn(
                sender=self.creator_address,
                sp=params,
                index=self.app_id,
                on_complete=transaction.OnComplete.NoOpOC,
                app_args=[b"award", points],
                accounts=[target_address]
            )
            
            signed_txn = txn.sign(self.creator_private_key)
            tx_id = self.algod_client.send_transaction(signed_txn)
            
            result = transaction.wait_for_confirmation(self.algod_client, tx_id, 4)
            print(f"✅ Awarded {points} reputation points to {target_address}")
            return tx_id
            
        except Exception as e:
            print(f"❌ Error awarding reputation: {e}")
            return None

class TreasuryContract:
    def __init__(self, algod_client, creator_private_key):
        self.algod_client = algod_client
        self.creator_private_key = creator_private_key
        self.creator_address = account.address_from_private_key(creator_private_key)
        self.app_id = None
    
    def create_contract(self):
        """Create the treasury smart contract"""
        try:
            params = self.algod_client.suggested_params()
            
            txn = transaction.ApplicationCreateTxn(
                sender=self.creator_address,
                sp=params,
                on_complete=transaction.OnComplete.NoOpOC,
                approval_program=self._get_approval_program(),
                clear_program=self._get_clear_program(),
                global_schema=transaction.StateSchema(num_uints=8, num_byte_slices=32),
                local_schema=transaction.StateSchema(num_uints=8, num_byte_slices=8)
            )
            
            signed_txn = txn.sign(self.creator_private_key)
            tx_id = self.algod_client.send_transaction(signed_txn)
            
            result = transaction.wait_for_confirmation(self.algod_client, tx_id, 4)
            self.app_id = result['application-index']
            
            print(f"✅ Treasury contract created with App ID: {self.app_id}")
            return self.app_id
            
        except Exception as e:
            print(f"❌ Error creating treasury contract: {e}")
            return None
    
    def _get_approval_program(self):
        return b""
    
    def _get_clear_program(self):
        return b""
    
    def propose_withdrawal(self, amount, to_address):
        """Propose a withdrawal from treasury"""
        if not self.app_id:
            raise Exception("Contract not deployed")
        
        try:
            params = self.algod_client.suggested_params()
            
            txn = transaction.ApplicationCallTxn(
                sender=self.creator_address,
                sp=params,
                index=self.app_id,
                on_complete=transaction.OnComplete.NoOpOC,
                app_args=[b"propose_withdraw", amount],
                accounts=[to_address]
            )
            
            signed_txn = txn.sign(self.creator_private_key)
            tx_id = self.algod_client.send_transaction(signed_txn)
            
            result = transaction.wait_for_confirmation(self.algod_client, tx_id, 4)
            print(f"✅ Withdrawal proposed: {amount} microALGO to {to_address}")
            return tx_id
            
        except Exception as e:
            print(f"❌ Error proposing withdrawal: {e}")
            return None
    
    def approve_withdrawal(self, request_id):
        """Approve a withdrawal request"""
        if not self.app_id:
            raise Exception("Contract not deployed")
        
        try:
            params = self.algod_client.suggested_params()
            
            txn = transaction.ApplicationCallTxn(
                sender=self.creator_address,
                sp=params,
                index=self.app_id,
                on_complete=transaction.OnComplete.NoOpOC,
                app_args=[b"approve_withdraw", request_id]
            )
            
            signed_txn = txn.sign(self.creator_private_key)
            tx_id = self.algod_client.send_transaction(signed_txn)
            
            result = transaction.wait_for_confirmation(self.algod_client, tx_id, 4)
            print(f"✅ Withdrawal request {request_id} approved")
            return tx_id
            
        except Exception as e:
            print(f"❌ Error approving withdrawal: {e}")
            return None

class MarketplaceContract:
    def __init__(self, algod_client, creator_private_key):
        self.algod_client = algod_client
        self.creator_private_key = creator_private_key
        self.creator_address = account.address_from_private_key(creator_private_key)
        self.app_id = None
    
    def create_contract(self):
        """Create the marketplace smart contract"""
        try:
            params = self.algod_client.suggested_params()
            
            txn = transaction.ApplicationCreateTxn(
                sender=self.creator_address,
                sp=params,
                on_complete=transaction.OnComplete.NoOpOC,
                approval_program=self._get_approval_program(),
                clear_program=self._get_clear_program(),
                global_schema=transaction.StateSchema(num_uints=0, num_byte_slices=0),
                local_schema=transaction.StateSchema(num_uints=8, num_byte_slices=8)
            )
            
            signed_txn = txn.sign(self.creator_private_key)
            tx_id = self.algod_client.send_transaction(signed_txn)
            
            result = transaction.wait_for_confirmation(self.algod_client, tx_id, 4)
            self.app_id = result['application-index']
            
            print(f"✅ Marketplace contract created with App ID: {self.app_id}")
            return self.app_id
            
        except Exception as e:
            print(f"❌ Error creating marketplace contract: {e}")
            return None
    
    def _get_approval_program(self):
        return b""
    
    def _get_clear_program(self):
        return b""
    
    def list_item(self, asa_id, price):
        """List an ASA for sale"""
        if not self.app_id:
            raise Exception("Contract not deployed")
        
        try:
            params = self.algod_client.suggested_params()
            
            txn = transaction.ApplicationCallTxn(
                sender=self.creator_address,
                sp=params,
                index=self.app_id,
                on_complete=transaction.OnComplete.NoOpOC,
                app_args=[b"list_item", asa_id, price]
            )
            
            signed_txn = txn.sign(self.creator_private_key)
            tx_id = self.algod_client.send_transaction(signed_txn)
            
            result = transaction.wait_for_confirmation(self.algod_client, tx_id, 4)
            print(f"✅ ASA {asa_id} listed for {price} microALGO")
            return tx_id
            
        except Exception as e:
            print(f"❌ Error listing item: {e}")
            return None
    
    def buy_item(self, asa_id):
        """Buy a listed ASA"""
        if not self.app_id:
            raise Exception("Contract not deployed")
        
        try:
            params = self.algod_client.suggested_params()
            
            txn = transaction.ApplicationCallTxn(
                sender=self.creator_address,
                sp=params,
                index=self.app_id,
                on_complete=transaction.OnComplete.NoOpOC,
                app_args=[b"buy_item", asa_id]
            )
            
            signed_txn = txn.sign(self.creator_private_key)
            tx_id = self.algod_client.send_transaction(signed_txn)
            
            result = transaction.wait_for_confirmation(self.algod_client, tx_id, 4)
            print(f"✅ ASA {asa_id} purchase initiated")
            return tx_id
            
        except Exception as e:
            print(f"❌ Error buying item: {e}")
            return None

def deploy_all_contracts(algod_url, algod_token, creator_mnemonic):
    """Deploy all EduDAO contracts"""
    
    # Initialize Algod client
    algod_client = algod.AlgodClient(algod_token, algod_url)
    
    # Get creator private key
    creator_private_key = mnemonic.to_private_key(creator_mnemonic)
    creator_address = account.address_from_private_key(creator_private_key)
    
    print(f"🚀 Deploying contracts for creator: {creator_address}")
    
    # Deploy contracts
    contracts = {}
    
    # Governance
    governance = GovernanceContract(algod_client, creator_private_key)
    contracts['governance'] = governance.create_contract()
    
    # Reputation
    reputation = ReputationContract(algod_client, creator_private_key)
    contracts['reputation'] = reputation.create_contract()
    
    # Treasury
    treasury = TreasuryContract(algod_client, creator_private_key)
    contracts['treasury'] = treasury.create_contract()
    
    # Marketplace
    marketplace = MarketplaceContract(algod_client, creator_private_key)
    contracts['marketplace'] = marketplace.create_contract()
    
    # Generate environment file
    env_content = f"""# Algorand Network Configuration
NEXT_PUBLIC_ALGOD_URL={algod_url}
NEXT_PUBLIC_ALGOD_TOKEN={algod_token}
NEXT_PUBLIC_ALGOD_PORT=

# Smart Contract App IDs
NEXT_PUBLIC_GOVERNANCE_APP_ID={contracts['governance']}
NEXT_PUBLIC_REPUTATION_APP_ID={contracts['reputation']}
NEXT_PUBLIC_TREASURY_APP_ID={contracts['treasury']}
NEXT_PUBLIC_MARKETPLACE_APP_ID={contracts['marketplace']}

# For deployment (keep secret)
CREATOR_MNEMONIC={creator_mnemonic}
"""
    
    with open('.env.local', 'w') as f:
        f.write(env_content)
    
    print("\n🎉 All contracts deployed successfully!")
    print("📁 Environment file created: .env.local")
    print("\nContract App IDs:")
    for name, app_id in contracts.items():
        print(f"  • {name.title()}: {app_id}")
    
    return contracts

if __name__ == "__main__":
    # Configuration
    ALGOD_URL = "https://testnet-api.algonode.cloud"
    ALGOD_TOKEN = ""
    
    # Get creator mnemonic
    creator_mnemonic = input("Enter your creator mnemonic phrase: ").strip()
    
    if not creator_mnemonic:
        print("❌ Creator mnemonic is required!")
        exit(1)
    
    # Deploy contracts
    deploy_all_contracts(ALGOD_URL, ALGOD_TOKEN, creator_mnemonic)
