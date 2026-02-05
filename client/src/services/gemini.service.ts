import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
    apiKey: import.meta.env.VITE_GEMINI_API_KEY,
});

async function main() {
    return await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: "Escreva 'bom dia' em uma língua aleatória, em uma linha só e sem a língua de origem. Ex: Guten Morgen",
    });
}

async function generateBadCode(){
    return await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: ""
    });


}

export const geminiService = {
    main,
    generateBadCode,
}