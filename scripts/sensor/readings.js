// Reading generator aka the "fake thermometer"
// Pure functions, this has no blockchain code, so they are easy to test on their own

import { keccak256, toUtf8Bytes } from "ethers";

// Acceptable aging-room range, the contract does not check these limits..
// the script decides whether a batch is out of range and sends that flag, which the contract records

/* 
Aging-room limits are simulation assumptions for a generic cave-aged cheese, not
regulatory standards. They were chosen to are cosnsitent with the ranges reported by:

1) ice.edu blog, "What is Affinage" (describes Murray's Cheese aging caves):
    48-57 F (about 9-14 C), humidity 88-98%
    https://ice.edu/blog/what-is-affinage

2) Cheese Grotto, "Best Temperature for Aging Cheese" (retailer guide):
    cave-aged cheeses ripen at about 45-70 F depending on style, many at 50-55 F
    (10-13 C), with relative humidity of 70-99% at those temperatures
    https://cheesegrotto.com/blogs/journal/best-temperature-for-aging-cheese

Both limits (10-14 C and 88-95%) fall inside the ranges in 1) and 2)
*/
export const LIMITS = {
  tempC: { min: 10, max: 14 },
  humidityPct: { min: 88, max: 95 },
};

const round1 = (x) => Math.round(x * 10) / 10;
const between = (min, max) => min + Math.random() * (max - min);

// One sensor reading, normally inside the limit,
// but With forceOutOfRange, the temperature spikes, like a  simulated cooling failure
export function generateReading({
  time = new Date(),
  forceOutOfRange = false,
} = {}) {
  const tempC = forceOutOfRange
    ? round1(between(15.5, 18))
    : round1(between(11, 13));
  const humidityPct = round1(between(90, 94));
  return {
    timestamp: time.toISOString(),
    room: "Aging Room 1",
    sensorId: "SENSOR-01",
    tempC,
    humidityPct,
  };
}

// The out-of-range case, this is true if either value is outside the limits
export function isOutOfRange(reading) {
  return (
    reading.tempC < LIMITS.tempC.min ||
    reading.tempC > LIMITS.tempC.max ||
    reading.humidityPct < LIMITS.humidityPct.min ||
    reading.humidityPct > LIMITS.humidityPct.max
  );
}

// The bytes32 value stored on-chain for a batch of readings
// The raw readings stay off-chain (saved to a log file); only this fingerprint goes on-chain
export function hashReadings(readings) {
  return keccak256(toUtf8Bytes(JSON.stringify(readings)));
}
