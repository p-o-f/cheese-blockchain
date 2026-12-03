/* Real run: send simulated aging-room readings for one wheel to a deployed contract

Run with:
npx hardhat run scripts/sensor/sensor-sim.js --network sepolia

env variables:
CHEESE_ADDRESS    address of the deployed CheeseProvenance contract
WHEEL_ID          the wheel to report on (it must be held by the aging facility, status Aging)
AGING_PRIVATE_KEY private key of the AGING FACILITY test wallet (never a wallet with real money), do not commit this
Optional: BATCHES, READINGS_PER_BATCH, BAD_BATCH, DELAY_MS


TODO (Eeman): this can't run on Sepolia until the contract is deployed

Need from Eeman:
1) CHEESE_ADDRESS
2) AGING_PRIVATE_KEY (this wallet needs some Sepolia ETH to pay for gas)
3) WHEEL_ID (a wheel that is registered and currently held by the aging facility)

The deployed contract must match contracts/Cheese.sol on main
Also needed: SEPOLIA_RPC_URL 

*/
import { network } from "hardhat";
import { runSimulation } from "./simulate.js";

const { ethers } = await network.create();

// TODO (Eeman), these three values come from the Sepolia deployment, see the note at the top
const required = ["CHEESE_ADDRESS", "WHEEL_ID", "AGING_PRIVATE_KEY"];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Set these environment variables first: ${missing.join(", ")}`);
  process.exit(1);
}

const wheelId = Number(process.env.WHEEL_ID);
const agingWallet = new ethers.Wallet(
  process.env.AGING_PRIVATE_KEY,
  ethers.provider,
);
const cheese = await ethers.getContractAt(
  "CheeseProvenance",
  process.env.CHEESE_ADDRESS,
  agingWallet,
);

console.log(`Sending readings for wheel ${wheelId} as ${agingWallet.address}`);

await runSimulation({
  contract: cheese,
  wheelId,
  batches: Number(process.env.BATCHES ?? 3),
  readingsPerBatch: Number(process.env.READINGS_PER_BATCH ?? 4),
  badBatch: process.env.BAD_BATCH ? Number(process.env.BAD_BATCH) : null,
  delayMs: Number(process.env.DELAY_MS ?? 0),
  logPath: `readings/sepolia-wheel-${wheelId}-readings.json`,
});
