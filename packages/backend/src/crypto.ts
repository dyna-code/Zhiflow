import CryptoJS from 'crypto-js';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';

export function encryptCredential(data: any): string {
  const json = JSON.stringify(data);
  return CryptoJS.AES.encrypt(json, ENCRYPTION_KEY).toString();
}

export function decryptCredential(encrypted: string): any {
  const decrypted = CryptoJS.AES.decrypt(encrypted, ENCRYPTION_KEY);
  const json = decrypted.toString(CryptoJS.enc.Utf8);
  return JSON.parse(json);
}
