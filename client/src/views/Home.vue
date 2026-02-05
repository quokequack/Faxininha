<script setup lang="ts">
import {useGeminiStore} from "../stores/useGeminiStore.ts";
import { ref, onMounted } from "vue";

const geminiStore = useGeminiStore();
const bomdia: ref<string> = ref('');
const dadosCarregados: ref<boolean> = ref(false);

onMounted(async () => {
  await geminiStore.getGeminiMessage();
  bomdia.value = geminiStore.mensagem;
  console.log(bomdia.value);
  dadosCarregados.value = true;
})




</script>

<template>
  <div class="container" v-if="dadosCarregados">
    <h1> {{ bomdia }}</h1>
  </div>
</template>

<style scoped>

</style>