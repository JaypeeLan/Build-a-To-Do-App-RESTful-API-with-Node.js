const http = require('http');
const { URL } = require('url');

let tasks = [];
let currentId = 1;

const PORT = 3001;

// Helper: send JSON response
function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// Helper: parse body
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';

    req.on('data', chunk => {
      body += chunk.toString();
    });

    req.on('end', () => {
      try {
        const parsed = body ? JSON.parse(body) : {};
        resolve(parsed);
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  const path = urlObj.pathname;
  const method = req.method;

  // ROUTE: GET /tasks
  if (method === 'GET' && path === '/tasks') {
    return sendJSON(res, 200, tasks);
  }

  // ROUTE: GET /tasks/:id
  if (method === 'GET' && path.startsWith('/tasks/')) {
    const id = parseInt(path.split('/')[2]);
    const task = tasks.find(t => t.id === id);

    if (!task) {
      return sendJSON(res, 404, { error: 'Task not found' });
    }

    return sendJSON(res, 200, task);
  }

  // ROUTE: POST /tasks
  if (method === 'POST' && path === '/tasks') {
    try {
      const body = await parseBody(req);

      if (!body.title || typeof body.title !== 'string') {
        return sendJSON(res, 400, { error: 'Title is required' });
      }

      const newTask = {
        id: currentId++,
        title: body.title,
        completed: body.completed ?? false
      };

      tasks.push(newTask);
      return sendJSON(res, 201, newTask);

    } catch {
      return sendJSON(res, 400, { error: 'Invalid JSON body' });
    }
  }

  // ROUTE: PUT /tasks/:id
  if (method === 'PUT' && path.startsWith('/tasks/')) {
    try {
      const id = parseInt(path.split('/')[2]);
      const task = tasks.find(t => t.id === id);

      if (!task) {
        return sendJSON(res, 404, { error: 'Task not found' });
      }

      const body = await parseBody(req);

      if (body.title !== undefined) {
        if (typeof body.title !== 'string') {
          return sendJSON(res, 400, { error: 'Title must be a string' });
        }
        task.title = body.title;
      }

      if (body.completed !== undefined) {
        if (typeof body.completed !== 'boolean') {
          return sendJSON(res, 400, { error: 'Completed must be boolean' });
        }
        task.completed = body.completed;
      }

      return sendJSON(res, 200, task);

    } catch {
      return sendJSON(res, 400, { error: 'Invalid JSON body' });
    }
  }

  // ROUTE: DELETE /tasks/:id
  if (method === 'DELETE' && path.startsWith('/tasks/')) {
    const id = parseInt(path.split('/')[2]);
    const index = tasks.findIndex(t => t.id === id);

    if (index === -1) {
      return sendJSON(res, 404, { error: 'Task not found' });
    }

    tasks.splice(index, 1);
    return sendJSON(res, 204, {});
  }

  // FALLBACK
  sendJSON(res, 404, { error: 'Route not found' });
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
