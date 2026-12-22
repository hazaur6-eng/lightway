# Lightway hosting

## Production architecture

Lightway is hosted natively on the Internet Computer (ICP):

- **Frontend canister:** serves the built React/Vite application.
- **Backend canister:** runs the Motoko application logic and stores application state.
- **Network:** ICP mainnet. No Render/Railway process, VM, or sleeping free-tier web server is in the request path.

This keeps the existing Motoko backend and frontend together. The frontend calls the backend through the ICP gateway at `https://icp-api.io` in production. Local development explicitly overrides this with the local replica gateway.

## Deploy to mainnet

Mainnet deployment requires an ICP identity that controls the canisters and enough cycles to create, install, and keep them running. Cycles are the application's operating budget; this is not a permanently free hosting plan.

1. Install the ICP CLI and the project build prerequisites described in the repository's build configuration.
2. Configure the deployer identity with `icp identity`.
3. Ensure the identity has ICP/cycles available and that existing canisters (if any) are controlled by that identity.
4. Run:

   ```bash
   bash deploy-mainnet.sh
   ```

The script deploys both canisters to the `ic` environment and prints their IDs. It does not create a wallet, purchase ICP, or fund canisters automatically.

## Local development

Run `./deploy.sh`. It starts a local replica and sets the local backend gateway explicitly. Ctrl+C stops the local network.

## Availability and operating costs

ICP canisters do not sleep like free web-service instances. They remain available while the canister has sufficient cycles and the network is healthy. Monitor canister cycle balances and top them up before they run low. A depleted canister can stop serving requests.

For production, set an appropriate freezing threshold, retain a secure backup controller, and monitor cycles. Do not commit identity seed phrases, PEM keys, or wallet secrets.

## Important

This change prepares the repository for native ICP mainnet deployment. It does **not** deploy to mainnet by itself. Mainnet deployment must be authorized by the canister controller's ICP identity and funded with cycles. A custom domain is a separate DNS and domain-ownership setup.
