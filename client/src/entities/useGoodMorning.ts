import {geminiService} from "../services/gemini.service.ts";
import Swal from "sweetalert2";

export const useGoodMorning = {
    async getGoodMorning() {
        try{
            return await geminiService.main();
        } catch (error) {
            await Swal.fire({
                icon: 'error',
                title: 'Error',
            })
            console.error(error);
        }
    }
}