/* Tries the sensor simulation locally, with no Sepolia setup
 Deploys the contract to a temporary test network, gets one wheel into the Aging
stage, runs the simulation then checks the result
 Run this with the following command npx hardhat run scripts/sensor/local-demo.js
*/
import { readFileSync } from "node:fs";
import { network } from "hardhat";
import { runSimulation } from "./simulate.js";
import { hashReadings } from "./readings.js";

// this MUST match the Status enum in contracts/Cheese.sol, in the same order
const STATUS = ["Produced", "Aging", "Inspected", "Shipped", "Delivered"];
const LOG_PATH = "readings/wheel-1-readings.json";

const { ethers } = await network.create();
const [, producer, aging] = await ethers.getSigners();

// Setup: deploy, give roles, make a wheel and move it to the aging facility
const cheese = await ethers.deployContract("CheeseProvenance");
await cheese.waitForDeployment();
await (
  await cheese.grantRole(await cheese.PRODUCER_ROLE(), producer.address)
).wait();
await (await cheese.grantRole(await cheese.AGING_ROLE(), aging.address)).wait();
await (
  await cheese.connect(producer).registerCheese(ethers.id("farm-12-batch-1"))
).wait();
await (await cheese.connect(producer).transferCustody(1, aging.address)).wait();

const [holder, status] = await cheese.getCheese(1);
console.log(
  `Wheel 1 is held by ${
    holder === aging.address ? "the aging facility" : holder
  }, status ${STATUS[Number(status)]}\n`,
);

//the simulation: 3 batches of 4 readings, with a cooling failure in batch 2
await runSimulation({
  contract: cheese.connect(aging),
  wheelId: 1,
  batches: 3,
  readingsPerBatch: 4,
  badBatch: 2,
  delayMs: 1500, // for demo recording purposes, pause 1.5 seconds between batches
  logPath: LOG_PATH,
});

// this is  what the contract recorded
console.log("\nOn-chain history of wheel 1:");
const history = await cheese.getHistory(1);
history.forEach((r, i) =>
  console.log(
    `  ${i + 1}. ${STATUS[Number(r.status)].padEnd(9)} | ${r.action}`,
  ),
);

// integrity check: do the saved raw readings match the hashes on-chain?
console.log("\nChecking saved readings against on-chain hashes:");
const saved = JSON.parse(readFileSync(LOG_PATH, "utf8"));
const events = await cheese.queryFilter(
  cheese.filters.SensorReadingRecorded(1),
);
saved.forEach((entry, i) => {
  const onChain = events[i].args.readingsHash;
  const recomputed = hashReadings(entry.readings);
  const ok = onChain === recomputed;
  console.log(
    `  Batch ${entry.batch}: ${
      ok ? "MATCH" : "MISMATCH"
    } (out of range on-chain: ${events[i].args.outOfRange})`,
  );
});
