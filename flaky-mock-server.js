const http = require('http');

// Track attempts per endpoint
const attemptCounts = new Map();

const server = http.createServer((req, res) => {
  const timestamp = new Date().toISOString();
  console.log(`\n[${timestamp}] ${req.method} ${req.url}`);
  
  // Parse URL
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;
  
  // Different behaviors for different paths
  if (path === '/fail-twice-then-succeed') {
    const count = attemptCounts.get(path) || 0;
    attemptCounts.set(path, count + 1);
    
    console.log(`  Attempt #${count + 1}`);
    
    if (count < 2) {
      // Fail first 2 attempts
      console.log(`  → 500 Internal Server Error`);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        error: 'Temporary failure', 
        attempt: count + 1,
        message: 'This endpoint fails the first 2 attempts'
      }));
    } else {
      // Succeed on 3rd+ attempt
      console.log(`  → 200 OK`);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        success: true,
        attempt: count + 1,
        message: 'Success after retries!'
      }));
    }
  } else if (path === '/always-fail') {
    const count = attemptCounts.get(path) || 0;
    attemptCounts.set(path, count + 1);
    
    console.log(`  Attempt #${count + 1}`);
    console.log(`  → 503 Service Unavailable`);
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      error: 'Permanent failure', 
      attempt: count + 1,
      message: 'This endpoint always fails'
    }));
  } else if (path === '/reset-counters') {
    attemptCounts.clear();
    console.log(`  → Counters reset`);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'All attempt counters reset' }));
  } else {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  }
});

server.listen(9998, () => {
  console.log('Flaky Mock Server listening on port 9998');
  console.log('');
  console.log('Endpoints:');
  console.log('  POST /fail-twice-then-succeed  - Fails first 2 attempts, succeeds on 3rd');
  console.log('  POST /always-fail              - Always returns 503');
  console.log('  GET  /reset-counters           - Reset all attempt counters');
});
