import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { vuetify } from './plugins/vuetify.ts';
import { router } from './router';
import "@mdi/font/css/materialdesignicons.min.css";
import pinia from './stores/storeIndex.ts'

const app = createApp(App);

app.use(vuetify);
app.use(router);
app.use(pinia);

app.mount('#app');
