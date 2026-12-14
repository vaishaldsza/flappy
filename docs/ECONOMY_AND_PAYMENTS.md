# PokéFly Economy, Pass & Payment Integration Guide

## 1. Architecture Overview
- **Single Currency:** Existing `coins` field in `PlayerSaveData` serves as **PokéCoins** (zero duplicate currency systems).
- **Data-Driven Config:** `src/data/economy.ts` defines:
  - Cosmetic & accessory catalog (9 categories, rarity, prices, equip slots, bundles)
  - 7-day Daily Login Rewards + 30-day Monthly Login Calendar
  - 50-level Seasonal Pokémon Pass (`ACTIVE_SEASON`) with Free & Premium tracks
  - Weekly, Monthly, and Premium Missions
  - Configurable real-money PokéCoin packages (`INR` / `USD`)
- **Pure State Engine:** `src/state/economyReducer.ts` handles atomic rewards, duplicate-claim prevention, idempotent order tracking (`processedOrderIds`), retroactive Premium Pass claims, and wallet transaction history.

## 2. Database Setup (Supabase)
Apply the migrations in order in your Supabase SQL Editor or via CLI:
1. `supabase/migrations/001_init.sql`
2. `supabase/migrations/002_trainer_profile.sql`
3. `supabase/migrations/003_economy_rewards_pass.sql`

> Note: `wallet_transactions`, `payment_orders`, `payment_transactions`, and `reward_claims` allow `SELECT` only for owners. All production balance mutations and webhook grants must run inside a **Supabase Edge Function** using `SUPABASE_SERVICE_ROLE_KEY`.

## 3. Payment Provider Integration Status (Test Mode)
The client UI in `ShopScreen` (`PokéCoin Store` tab) and `PassScreen` operates in **test mode** using idempotent `orderId` tracking (`processedOrderIds`) and requires an authenticated account (`authUser`).

To enable **production** real-money payments:
- **Web (India):** [Razorpay](https://razorpay.com/docs/payments/server-integration/) — create orders via Edge Function, verify `HMAC-SHA256` signature (`razorpay_order_id|razorpay_payment_id`) server-side, and verify webhooks via `X-Razorpay-Signature`.
- **Web (Global):** [Stripe Checkout](https://docs.stripe.com/payments/checkout) — create Checkout Sessions server-side and verify `checkout.session.completed` webhooks with `STRIPE_WEBHOOK_SECRET`.
- **Android / iOS native apps:** Use **Google Play Billing** / **Apple In-App Purchase** as required by store policies.

### Required Server-Side Environment Variables (Edge Functions ONLY — never `VITE_*`)
- `SUPABASE_SERVICE_ROLE_KEY`
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` (for India)
- OR `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` (for global)

## 4. Security Guarantees
- Zero payment card details are ever stored or handled by PokéFly.
- Unverified frontend callbacks are never trusted for production coin grants.
- Duplicate `provider_payment_id` / `orderId` webhooks are rejected idempotently.
- No paid random loot boxes or pay-to-win advantages — all Premium Pass and cosmetic items are strictly visual.
