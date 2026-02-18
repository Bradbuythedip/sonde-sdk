import crypto from 'crypto';
import * as nacl from 'tweetnacl';
import bs58 from 'bs58';

export function generateDeviceId(): string {
  const random = nacl.randomBytes(32);
  return bs58.encode(random);
}

export function generateBundleId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 15);
  return `${timestamp}-${random}`;
}

export function hashString(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function generateNonce(): string {
  return bs58.encode(nacl.randomBytes(16));
}

export async function signData(data: any, privateKey: Uint8Array): Promise<string> {
  const message = JSON.stringify(data);
  const messageBytes = Buffer.from(message);
  const signature = nacl.sign.detached(messageBytes, privateKey);
  return bs58.encode(signature);
}

export async function verifySignature(
  data: any,
  signature: string,
  publicKey: Uint8Array
): Promise<boolean> {
  const message = JSON.stringify(data);
  const messageBytes = Buffer.from(message);
  const signatureBytes = bs58.decode(signature);
  return nacl.sign.detached.verify(messageBytes, signatureBytes, publicKey);
}
