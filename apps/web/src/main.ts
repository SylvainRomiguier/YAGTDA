import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { createVuetify } from 'vuetify';
import * as components from 'vuetify/components';
import * as directives from 'vuetify/directives';
import '@mdi/font/css/materialdesignicons.css';
import 'vuetify/styles';

import App from './App.vue';
import { router } from './router/index.js';

const vuetify = createVuetify({ components, directives });

createApp(App).use(createPinia()).use(vuetify).use(router).mount('#app');
