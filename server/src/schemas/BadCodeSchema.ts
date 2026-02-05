import { Schema } from 'mongoose';
import type { IBadCode } from '../interfaces/IBadCode.js';

export const BadCodeSchema = new Schema<IBadCode>({
    code: { type: String, required: true },
    solution: { type: String, required: false, default: null },
});
