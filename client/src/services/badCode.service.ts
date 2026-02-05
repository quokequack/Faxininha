import { api } from '../utils/axios';
import type { IBadCode } from '../interfaces/IBadCode';

async function create(payload: Omit<IBadCode, 'id'>): Promise<IBadCode> {
    const response = await api.post('/badcode/new', payload);
    return response.data;
}

export const badCodeService = {
    create,
};
