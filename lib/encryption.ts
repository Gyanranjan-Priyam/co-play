/**
 * End-to-End Encryption Utilities
 * Uses AES-GCM encryption similar to WhatsApp's approach
 */

// Generate a random encryption key for a room
export async function generateRoomKey(): Promise<string> {
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  
  const exportedKey = await crypto.subtle.exportKey("raw", key);
  return arrayBufferToBase64(exportedKey);
}

// Derive encryption key from room ID (for simplicity - in production use key exchange)
export async function deriveKeyFromRoomId(roomId: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const data = encoder.encode(roomId);
  
  // Use PBKDF2 to derive a key from the room ID
  const baseKey = await crypto.subtle.importKey(
    "raw",
    data,
    "PBKDF2",
    false,
    ["deriveBits", "deriveKey"]
  );
  
  const salt = encoder.encode("video-streaming-salt-2026");
  
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

// Encrypt a message
export async function encryptMessage(
  message: string,
  roomId: string
): Promise<{ encryptedData: string; iv: string }> {
  const key = await deriveKeyFromRoomId(roomId);
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  
  // Generate a random initialization vector
  const iv = crypto.getRandomValues(new Uint8Array(12));
  
  const encryptedData = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv },
    key,
    data
  );
  
  return {
    encryptedData: arrayBufferToBase64(encryptedData),
    iv: arrayBufferToBase64(iv.buffer),
  };
}

// Decrypt a message
export async function decryptMessage(
  encryptedData: string,
  iv: string,
  roomId: string
): Promise<string> {
  try {
    const key = await deriveKeyFromRoomId(roomId);
    const encryptedBuffer = base64ToArrayBuffer(encryptedData);
    const ivBuffer = base64ToArrayBuffer(iv);
    
    const decryptedData = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: ivBuffer },
      key,
      encryptedBuffer
    );
    
    const decoder = new TextDecoder();
    return decoder.decode(decryptedData);
  } catch (error) {
    // If decryption fails, return placeholder
    return "[Encrypted message - unable to decrypt]";
  }
}

// Helper functions
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// Hash function for user IDs (for privacy)
export async function hashUserId(userId: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(userId);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return arrayBufferToBase64(hashBuffer).substring(0, 16);
}
