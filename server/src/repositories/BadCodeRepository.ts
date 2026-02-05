import { model } from 'mongoose';
import { BadCodeSchema } from '../schemas/BadCodeSchema.js';
import type { IBadCode } from '../interfaces/IBadCode.js';

const BadCode = model<IBadCode>('BadCode', BadCodeSchema);

export const BadCodeRepository = {
    async create(data: Partial<IBadCode>) {
        const badCode = new BadCode(data);
        return await badCode.save();
    },

    async findAll() {
        return await BadCode.find();
    },

    async findById(id: string) {
        return await BadCode.findById(id);
    },

    async update(id: string, data: Partial<IBadCode>) {
        return await BadCode.findByIdAndUpdate(id, data, { new: true });
    },

    async delete(id: string) {
        return await BadCode.findByIdAndDelete(id);
    }
};
