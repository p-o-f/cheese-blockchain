import { CID as IpfsCid } from 'multiformats/cid';
import { code as rawCodec } from 'multiformats/codecs/raw';
import { sha256 } from 'multiformats/hashes/sha2';
import { create as createMultihash } from 'multiformats/hashes/digest';

const wheelArchiveApi = 'http://127.0.0.1:5001/api/v0';
const maxWheelRecordBytes = 2 * 1024 * 1024;
const archiveRequestTimeoutMs = 15_000;

export function wheelRecordCidFromDigest(provenanceDigest) {
  if (
    typeof provenanceDigest !== 'string' ||
    !/^0x[0-9a-f]{64}$/i.test(provenanceDigest)
  ) {
    throw new TypeError(
      'A cheese wheel record needs a 32-byte provenance digest in 0x-prefixed hex.'
    );
  }

  const provenanceDigestBytes = Buffer.from(provenanceDigest.slice(2), 'hex');
  const wheelRecordMultihash = createMultihash(sha256.code, provenanceDigestBytes);
  return IpfsCid.createV1(rawCodec, wheelRecordMultihash).toString();
}

export async function pinWheelRecord(wheelRecordBytes) {
  if (!(wheelRecordBytes instanceof Uint8Array) || wheelRecordBytes.length === 0) {
    throw new TypeError(
      'Pass the cheese wheel record as a non-empty Buffer or Uint8Array.'
    );
  }

  if (wheelRecordBytes.length > maxWheelRecordBytes) {
    throw new RangeError('A cheese wheel record must fit in one 2 MiB IPFS block.');
  }

  const wheelRecordDigest = await sha256.digest(wheelRecordBytes);
  const provenanceDigest = `0x${Buffer.from(wheelRecordDigest.digest).toString('hex')}`;
  const wheelRecordCid = wheelRecordCidFromDigest(provenanceDigest);

  const wheelRecordForm = new FormData();
  wheelRecordForm.append('file', new Blob([wheelRecordBytes]), 'cheese-wheel-record');

  const pinOptions = new URLSearchParams({
    'cid-codec': 'raw',
    mhtype: 'sha2-256',
    pin: 'true',
  });

  const pinResponse = await fetch(`${wheelArchiveApi}/block/put?${pinOptions}`, {
    method: 'POST',
    body: wheelRecordForm,
    signal: AbortSignal.timeout(archiveRequestTimeoutMs),
  });

  if (!pinResponse.ok) {
    const kuboError = await pinResponse.text();
    throw new Error(`Wheel record pin failed (HTTP ${pinResponse.status}). ${kuboError}`);
  }

  const { Key: archivedWheelCid } = await pinResponse.json();
  if (!IpfsCid.parse(archivedWheelCid).equals(IpfsCid.parse(wheelRecordCid))) {
    throw new Error('The CID returned by Kubo differs from the CID calculated for the wheel record.');
  }

  return { cid: wheelRecordCid, hash: provenanceDigest };
}

export async function readWheelRecord(provenanceDigest) {
  const wheelRecordCid = wheelRecordCidFromDigest(provenanceDigest);
  const recordLookup = new URLSearchParams({ arg: wheelRecordCid });

  const recordResponse = await fetch(`${wheelArchiveApi}/block/get?${recordLookup}`, {
    method: 'POST',
    signal: AbortSignal.timeout(archiveRequestTimeoutMs),
  });

  if (!recordResponse.ok) {
    const kuboError = await recordResponse.text();
    throw new Error(`Wheel record lookup failed (HTTP ${recordResponse.status}). ${kuboError}`);
  }

  const archivedRecordBytes = Buffer.from(await recordResponse.arrayBuffer());
  const archivedRecordDigest = await sha256.digest(archivedRecordBytes);
  const archivedDigestHex = `0x${Buffer.from(archivedRecordDigest.digest).toString('hex')}`;

  if (archivedDigestHex !== provenanceDigest.toLowerCase()) {
    throw new Error('The archived wheel record differs from the record referenced on-chain.');
  }

  return archivedRecordBytes;
}