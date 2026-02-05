import {defineStore} from "pinia";
import {geminiService} from "../services/gemini.service.ts";
import { ref } from "vue";
import Swal from "sweetalert2";


export const useGeminiStore = defineStore('geminiDataStore', () => {
    const lastFetch = ref<number|null>(null);
    const cacheDuration = 60 * 60 * 1000;
    const mensagem = ref<string>('');

    async function getGeminiMessage(){

        const now = Date.now();
        if(mensagem.value && lastFetch.value && (now - lastFetch.value) < cacheDuration) {
            return;
        }

        try{
            const response = await geminiService.main();
            mensagem.value = response?.text;
            lastFetch.value = now;
        } catch (error) {
            await Swal.fire({
                icon: 'error',
                title: 'Error',
            })
            console.error(error);
        }
    }

    return {
        getGeminiMessage,
        mensagem,
        lastFetch
    }

}, {persist: true})