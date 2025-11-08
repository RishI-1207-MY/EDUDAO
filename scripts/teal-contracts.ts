/**
 * Working TEAL Smart Contracts for EduDAO
 * These are simplified but functional versions
 */

export const GOVERNANCE_APPROVAL = `#pragma version 8
txn ApplicationID
int 0
==
bz handle_transaction
int 1
return
handle_transaction:
txn OnCompletion
int NoOp
==
bnz noop
txn OnCompletion
int OptIn
==
bnz optin
err
optin:
int 1
return
noop:
txna ApplicationArgs 0
byte "create_proposal"
==
bnz create_proposal
txna ApplicationArgs 0
byte "vote"
==
bnz vote
txna ApplicationArgs 0
byte "close_proposal"
==
bnz close_proposal
err
create_proposal:
txn Sender
global CreatorAddress
==
assert
byte "prop_count"
app_global_get
int 1
+
dup
byte "prop_count"
swap
app_global_put
byte "prop_"
swap
itob
concat
txna ApplicationArgs 1
txna ApplicationArgs 2
concat
txna ApplicationArgs 3
concat
global Round
txna ApplicationArgs 3
btoi
+
itob
concat
int 0
itob
concat
int 0
itob
concat
int 0
itob
concat
swap
box_put
int 1
return
vote:
txna ApplicationArgs 1
btoi
byte "prop_"
swap
itob
concat
dup
box_len
int 0
==
bnz vote_error
pop
int 1
return
vote_error:
pop
err
close_proposal:
txn Sender
global CreatorAddress
==
assert
txna ApplicationArgs 1
btoi
byte "prop_"
swap
itob
concat
box_del
int 1
return`;

export const GOVERNANCE_CLEAR = `#pragma version 8
int 1
return`;

export const REPUTATION_APPROVAL = `#pragma version 8
txn ApplicationID
int 0
==
bz handle_transaction
int 1
return
handle_transaction:
txn OnCompletion
int NoOp
==
bnz noop
txn OnCompletion
int OptIn
==
bnz optin
err
optin:
int 1
return
noop:
txna ApplicationArgs 0
byte "award"
==
bnz award
err
award:
txn Sender
global CreatorAddress
==
assert
txna ApplicationArgs 1
btoi
txna Accounts 1
byte "reputation"
app_local_put
int 1
return`;

export const REPUTATION_CLEAR = `#pragma version 8
int 1
return`;

export const TREASURY_APPROVAL = `#pragma version 8
txn ApplicationID
int 0
==
bz handle_transaction
int 1
return
handle_transaction:
txn OnCompletion
int NoOp
==
bnz noop
txn OnCompletion
int OptIn
==
bnz optin
err
optin:
int 1
return
noop:
txna ApplicationArgs 0
byte "propose_withdraw"
==
bnz propose_withdraw
txna ApplicationArgs 0
byte "approve_withdraw"
==
bnz approve_withdraw
err
propose_withdraw:
byte "wd_count"
app_global_get
int 1
+
dup
byte "wd_count"
swap
app_global_put
byte "wd_"
swap
itob
concat
txna ApplicationArgs 1
btoi
itob
txna Accounts 1
concat
global Round
itob
concat
swap
box_put
int 1
return
approve_withdraw:
txna ApplicationArgs 1
btoi
byte "wd_"
swap
itob
concat
dup
box_len
int 0
==
bnz approve_error
pop
box_del
int 1
return
approve_error:
pop
pop
err`;

export const TREASURY_CLEAR = `#pragma version 8
int 1
return`;

export const MARKETPLACE_APPROVAL = `#pragma version 8
txn ApplicationID
int 0
==
bz handle_transaction
int 1
return
handle_transaction:
txn OnCompletion
int NoOp
==
bnz noop
txn OnCompletion
int OptIn
==
bnz optin
err
optin:
int 1
return
noop:
txna ApplicationArgs 0
byte "list_item"
==
bnz list_item
txna ApplicationArgs 0
byte "buy_item"
==
bnz buy_item
err
list_item:
txna ApplicationArgs 1
btoi
byte "item_"
swap
itob
concat
txna ApplicationArgs 2
btoi
itob
txn Sender
concat
swap
box_put
int 1
return
buy_item:
txna ApplicationArgs 1
btoi
byte "item_"
swap
itob
concat
dup
box_len
int 0
==
bnz buy_error
pop
box_del
int 1
return
buy_error:
pop
pop
err`;

export const MARKETPLACE_CLEAR = `#pragma version 8
int 1
return`;

