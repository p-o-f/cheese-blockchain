import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pinWheelRecord,
  readWheelRecord,
  wheelRecordCidFromDigest,
} from './cheese-ipfs.mjs';

test('opens wheel 1’s inspection record using its on-chain digest', async () => {
  const wheelInspection = {
    wheelId: 1,
    approved: true,
    notes: 'Rind intact. Wheel cleared for shipment.',
  };
  const inspectionBytes = Buffer.from(JSON.stringify(wheelInspection));

  const { cid: inspectionCid, hash: provenanceDigest } =
    await pinWheelRecord(inspectionBytes);

  assert.match(provenanceDigest, /^0x[0-9a-f]{64}$/);
  assert.equal(wheelRecordCidFromDigest(provenanceDigest), inspectionCid);
  assert.deepEqual(await readWheelRecord(provenanceDigest), inspectionBytes);

  console.log('Wheel 1 inspection CID:', inspectionCid);
  console.log('Wheel 1 on-chain digest:', provenanceDigest);
});

test('rejects a wheel record lookup with a truncated provenance digest', () => {
  assert.throws(() => wheelRecordCidFromDigest('0x1234'), TypeError);
});