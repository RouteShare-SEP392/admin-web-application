# Admin financial operations

The admin collection and reconciliation view reads persisted finalized fares, platform fees and receipt confirmations per booking. Keep the collection state, confirmed amount, method and timestamp distinct. Missing values remain unavailable and zero amounts remain zero.

Driver withdrawals, payout review and execution, provider balance and provider integration are deferred. A booking receipt records collection from the passenger and does not establish a payout to the driver. The application does not expose payout controls or simulated payout results.
