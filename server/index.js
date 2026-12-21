import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT) || 4000;
const clientBuildPath = fileURLToPath(new URL('../client/dist/', import.meta.url));

app.use(express.static(clientBuildPath));
app.get('/{*path}', (_request, response) => {
  response.sendFile(path.join(clientBuildPath, 'index.html'));
});

app.listen(port, () => {
  console.log(`Expense Tracker website listening on http://localhost:${port}`);
});
