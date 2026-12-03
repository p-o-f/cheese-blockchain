/* Simulation loop: collect a batch of readings, summarize it, send it to the contract

Takes an already-connected contract object, so the same code works on a local
test network or on Sepolia

The contract must be connected to the AGING FACILITY
wallet, because submitSensorReading only accepts that role, and only while the
aging facility holds the wheel and its status is Aging
*/
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { generateReading, isOutOfRange, hashReadings } from "./readings.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function runSimulation({
  contract, // CheeseProvenance, connected to the aging facility wallet
  wheelId,
  batches = 3, // how many on-chain submissions to make
  readingsPerBatch = 4, // sensor readings summarized into each submission
  intervalMinutes = 10, // simulated time between readings
  badBatch = null, // batch number that should contain a bad (out of range) reading
  delayMs = 0, // real pause between submissions
  logPath = null, // where to save the raw readings (these stay off-chain)
}) {
  const log = [];
  let clock = Date.now();

  for (let b = 1; b <= batches; b++) {
    // step 1, A real sensor would send these, but we generate them insted
    const readings = [];
    for (let i = 0; i < readingsPerBatch; i++) {
      readings.push(
        generateReading({
          time: new Date(clock),
          forceOutOfRange: b === badBatch && i === 0,
        }),
      );
      clock += intervalMinutes * 60_000;
    }

    // step 2 Summarize the batch for the chain, one flag and one fingerprint
    const outOfRange = readings.some(isOutOfRange);
    const hash = hashReadings(readings);

    // step 3, Send it, This is the call into the smart contract
    const tx = await contract.submitSensorReading(wheelId, hash, outOfRange);
    const receipt = await tx.wait();

    console.log(
      `Batch ${b}: ${readings.length} readings, ${
        outOfRange ? "OUT OF RANGE" : "in range"
      }, ` + `hash ${hash.slice(0, 12)}..., gas ${receipt.gasUsed}`,
    );
    log.push({
      batch: b,
      outOfRange,
      hash,
      txHash: tx.hash,
      gasUsed: receipt.gasUsed.toString(),
      readings,
    });

    if (delayMs) await sleep(delayMs);
  }

  // step 4, Keep the raw readings off-chain so anyone can re-hash them and compare
  if (logPath) {
    mkdirSync(dirname(logPath), { recursive: true });
    writeFileSync(logPath, JSON.stringify(log, null, 2) + "\n");
    console.log(`Raw readings saved to ${logPath}`);
  }
  return log;
}
