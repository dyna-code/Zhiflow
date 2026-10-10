const http = require('http');

const server = http.createServer((req, res) => {
  let body = '';
  
  req.on('data', chunk => {
    body += chunk.toString();
  });
  
  req.on('end', () => {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] ${req.method} ${req.url}`);
    
    if (req.url === '/v1/chat/completions') {
      try {
        const parsed = JSON.parse(body);
        console.log('Request:', JSON.stringify(parsed, null, 2));
        
        // Simulate success
        const response = {
          id: 'mock-' + Date.now(),
          object: 'chat.completion',
          created: Math.floor(Date.now() / 1000),
          model: parsed.model || 'mock-model',
          choices: [{
            index: 0,
            message: {
              role: 'assistant',
              content: `Mock AI response to: ${parsed.messages[parsed.messages.length - 1].content}`
            },
            finish_reason: 'stop'
          }],
          usage: {
            prompt_tokens: 10,
            completion_tokens: 15,
            total_tokens: 25
          }
        };
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(response));
        console.log('✓ Success response sent');
      } catch (e) {
        console.log('✗ Error:', e.message);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { message: 'Invalid request' } }));
      }
    } else {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'Not found' } }));
    }
  });
});

server.listen(8888, () => {
  console.log('Mock LLM Server listening on port 8888');
  console.log('Endpoint: http://localhost:8888/v1/chat/completions');
  console.log('Compatible with OpenAI API format');
});
