import {defineConfig,devices} from '@playwright/test';
export default defineConfig({testDir:'./e2e',timeout:60000,workers:1,retries:0,use:{baseURL:process.env.WEB_URL||'http://localhost:3000',trace:'retain-on-failure',screenshot:'only-on-failure'},projects:[{name:'chromium',use:{...devices['Desktop Chrome']}}]});
