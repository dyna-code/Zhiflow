const http = require('http');

const server = http.createServer((req, res) => {
  let body = '';
  
  req.on('data', chunk => {
    body += chunk.toString();
  });
  
  req.on('end', () => {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] ${req.method} ${req.url}`);
    console.log('Headers:', JSON.stringify(req.headers, null, 2));
    console.log('Body:', body);
    
    try {
      const parsed = JSON.parse(body);
      console.log('Parsed JSON:', JSON.stringify(parsed, null, 2));
      
      // Verify format matches platform expectations
      if (parsed.msgtype === 'text' && parsed.text) {
        console.log('✓ Valid WeCom/DingTalk format');
      } else if (parsed.msg_type === 'text' && parsed.content) {
        console.log('✓ Valid Feishu format');
      }
    } catch (e) {
      console.log('Body is not JSON');
    }
    
    // Return success response
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ errcode: 0, errmsg: 'ok' }));
  });
});

server.listen(9999, () => {
  console.log('Mock webhook server listening on port 9999');
  console.log('Endpoints:');
  console.log('  - http://localhost:9999/wecom');
  console.log('  - http://localhost:9999/dingtalk');
  console.log('  - http://localhost:9999/feishu');
});
