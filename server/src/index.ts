import express from 'express';
import { model, connect } from 'mongoose';
import { BadCodeSchema } from './schemas/BadCodeSchema.js';
import type { IBadCode } from './interfaces/IBadCode.js';
import 'dotenv/config';

const app = express();
app.use(express.json());

const BadCode = model<IBadCode>('BadCode', BadCodeSchema);

connect(process.env.MONGODB_URI!).then(() => {
    console.log('MongoDB conectado');
}).catch((err) => {
    console.error('Erro ao conectar ao MongoDB:', err);
});

app.post('/badcode/new', async (req, res) => {
    const code = new BadCode(req.body);
    await code.save();
    res.json(code);
});

app.listen(3000, () => console.log('Server rodando na porta 3000'));
