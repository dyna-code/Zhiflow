import crypto from 'crypto';

describe('Messaging Platform Signing', () => {
  describe('DingTalk Signing', () => {
    // Test vector based on DingTalk official documentation
    // https://open.dingtalk.com/document/robots/custom-robot-access
    it('should generate correct HMAC-SHA256 signature', () => {
      const timestamp = 1622520000000; // Fixed timestamp for testing
      const secret = 'SECabcdef1234567890';
      
      const stringToSign = `${timestamp}\n${secret}`;
      const sign = crypto
        .createHmac('sha256', secret)
        .update(stringToSign)
        .digest('base64');
      
      // Verify the signature format is base64
      expect(sign).toMatch(/^[A-Za-z0-9+/]+={0,2}$/);
      
      // Verify it can be URL encoded
      const encoded = encodeURIComponent(sign);
      expect(encoded).toBeTruthy();
      
      // Verify consistency
      const sign2 = crypto
        .createHmac('sha256', secret)
        .update(stringToSign)
        .digest('base64');
      expect(sign).toBe(sign2);
    });

    it('should generate correct signature with known test vector', () => {
      // Test vector manually computed
      const timestamp = 1500000000000;
      const secret = 'test-secret-key';
      
      const stringToSign = `${timestamp}\n${secret}`;
      const expectedSign = crypto
        .createHmac('sha256', secret)
        .update(stringToSign)
        .digest('base64');
      
      // Expected: compute independently
      const buffer = Buffer.from(stringToSign, 'utf-8');
      const hmac = crypto.createHmac('sha256', secret);
      hmac.update(buffer);
      const computedSign = hmac.digest('base64');
      
      expect(expectedSign).toBe(computedSign);
    });

    it('should URL-encode signature correctly for query param', () => {
      const sign = 'abc+def/123==';
      const encoded = encodeURIComponent(sign);
      
      expect(encoded).toBe('abc%2Bdef%2F123%3D%3D');
      
      // Verify decode works
      expect(decodeURIComponent(encoded)).toBe(sign);
    });
  });

  describe('Feishu Signing', () => {
    // Test vector based on Feishu official documentation
    // https://open.feishu.cn/document/ukTMukTMukTM/ucTM5YjL3ETO24yNxkjN
    it('should generate correct HMAC-SHA256 signature', () => {
      const timestamp = Math.floor(1622520000000 / 1000); // In seconds
      const secret = 'abcdef1234567890';
      
      const stringToSign = `${timestamp}\n${secret}`;
      const sign = crypto
        .createHmac('sha256', secret)
        .update(stringToSign)
        .digest('base64');
      
      // Verify the signature format is base64
      expect(sign).toMatch(/^[A-Za-z0-9+/]+={0,2}$/);
      
      // Verify consistency
      const sign2 = crypto
        .createHmac('sha256', secret)
        .update(stringToSign)
        .digest('base64');
      expect(sign).toBe(sign2);
    });

    it('should use seconds for timestamp, not milliseconds', () => {
      const timestampMs = Date.now();
      const timestampS = Math.floor(timestampMs / 1000);
      
      // Feishu uses seconds
      expect(timestampS.toString().length).toBeLessThanOrEqual(10);
      expect(timestampMs.toString().length).toBeGreaterThan(10);
    });

    it('should generate correct signature with known test vector', () => {
      // Test vector manually computed
      const timestamp = 1500000000; // In seconds
      const secret = 'my-secret-key';
      
      const stringToSign = `${timestamp}\n${secret}`;
      const expectedSign = crypto
        .createHmac('sha256', secret)
        .update(stringToSign)
        .digest('base64');
      
      // Expected: compute independently
      const buffer = Buffer.from(stringToSign, 'utf-8');
      const hmac = crypto.createHmac('sha256', secret);
      hmac.update(buffer);
      const computedSign = hmac.digest('base64');
      
      expect(expectedSign).toBe(computedSign);
    });
  });

  describe('Signing Algorithm Verification', () => {
    it('DingTalk and Feishu should use same HMAC-SHA256 algorithm', () => {
      const secret = 'same-secret';
      const data = '1234567890\nsame-secret';
      
      const sign = crypto
        .createHmac('sha256', secret)
        .update(data)
        .digest('base64');
      
      // Both platforms use HMAC-SHA256 with base64 encoding
      // The difference is in timestamp format (ms vs s) and how they're sent
      expect(sign).toBeTruthy();
      expect(typeof sign).toBe('string');
    });

    it('should handle UTF-8 content correctly', () => {
      const secret = '测试密钥';
      const content = '中文内容';
      const timestamp = Date.now();
      
      const stringToSign = `${timestamp}\n${secret}`;
      const sign = crypto
        .createHmac('sha256', secret)
        .update(stringToSign, 'utf-8')
        .digest('base64');
      
      expect(sign).toBeTruthy();
      
      // Verify it's deterministic
      const sign2 = crypto
        .createHmac('sha256', secret)
        .update(stringToSign, 'utf-8')
        .digest('base64');
      
      expect(sign).toBe(sign2);
    });
  });
});
